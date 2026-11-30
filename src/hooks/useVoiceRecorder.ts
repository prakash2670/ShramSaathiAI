import { useCallback, useEffect, useRef, useState } from "react";
import { stopSpeaking } from "../services/tts";

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};
function getConstructor() {
  if (typeof window === "undefined") return undefined;
  const w = window as SpeechWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}
function log(event: string, session: number) {
  if (__DEV__) console.debug(`[voice] ${event}`, { session });
}
type Session = { cancel: () => Promise<void>; stop: () => void };

export function useVoiceRecorder() {
  const active = useRef<Session | null>(null);
  const generation = useRef(0);
  const closing = useRef(Promise.resolve());
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isRecording, setRecording] = useState(false);
  const [error, setError] = useState("");

  const cancelRecording = useCallback(() => {
    generation.current++;
    if (retryTimer.current !== null) clearTimeout(retryTimer.current);
    retryTimer.current = null;
    if (active.current) closing.current = active.current.cancel();
    setRecording(false);
    return closing.current;
  }, []);

  useEffect(() => () => { void cancelRecording(); }, [cancelRecording]);

  const startRecording = useCallback(async (
    language: string,
    onText: (text: string) => void,
    onFailure?: () => void,
  ) => {
    const cleanup = cancelRecording();
    const session = generation.current;
    setError("");
    await cleanup;
    if (session !== generation.current) return;
    await stopSpeaking();
    if (session !== generation.current) return;

    const attempt = (retries: number) => {
      if (session !== generation.current) return;
      const Ctor = getConstructor();
      if (!Ctor) {
        setError("Speech recognition unavailable. Please type below.");
        onFailure?.();
        return;
      }
      const recognition = new Ctor();
      recognition.lang = language + "-IN";
      recognition.continuous = false;
      recognition.interimResults = false;
      let transcript = "";
      let failure = "";
      let cancelled = false;
      let ended = false;
      let stopping = false;
      let watchdog: ReturnType<typeof setTimeout> | undefined;
      let release!: () => void;
      const done = new Promise<void>((resolve) => { release = resolve; });
      const current = () => !ended && !cancelled && session === generation.current;
      const finish = () => {
        if (ended) return;
        ended = true;
        clearTimeout(watchdog);
        recognition.onresult = recognition.onerror = recognition.onend = null;
        if (active.current === handle) active.current = null;
        log("cleanup", session);
        release();
        if (cancelled || session !== generation.current) return;
        setRecording(false);
        if (transcript && (!failure || failure === "no-speech")) {
          onText(transcript);
        } else if ((!failure || failure === "no-speech") && retries < 2) {
          log("restart scheduled", session);
          retryTimer.current = setTimeout(() => {
            retryTimer.current = null;
            log("restart", session);
            attempt(retries + 1);
          }, 350);
        } else {
          setError(!failure || failure === "no-speech"
            ? "No speech detected. Please retry."
            : "Microphone unavailable. Please retry or type below.");
          onFailure?.();
        }
      };
      // A broken browser may omit onend. Retire the instance without retaining
      // callbacks forever; this is a shutdown guard, not a speech timeout.
      const guard = () => {
        if (!watchdog) watchdog = setTimeout(() => {
          if (!stopping) {
            stopping = true;
            // Abort is asynchronous too: keep listening for its terminal event.
            watchdog = setTimeout(finish, 1500);
            try { recognition.abort(); } catch { finish(); }
            return;
          }
          finish();
        }, 1500);
      };
      const handle: Session = {
        cancel: () => {
          cancelled = true;
          guard();
          if (!stopping && !ended) {
            stopping = true;
            try { recognition.abort(); } catch { finish(); }
          }
          return done;
        },
        stop: () => {
          if (!current() || stopping) return;
          stopping = true;
          guard();
          try { recognition.stop(); } catch { finish(); }
        },
      };
      active.current = handle;
      recognition.onresult = (event) => {
        if (!current()) return;
        log("result", session);
        transcript = Array.from(event.results).map((r) => r[0].transcript).join(" ").trim();
        // Non-continuous recognition ends itself. Never stop it twice.
        guard();
      };
      recognition.onerror = (event) => {
        if (!current()) return;
        log("error", session);
        failure = event.error;
        setRecording(false);
        guard(); // Keep onend attached until the browser releases capture.
      };
      recognition.onend = () => { log("end", session); finish(); };
      setRecording(true);
      log("start", session);
      try { recognition.start(); } catch {
        failure = "start-failed";
        void handle.cancel().then(() => {
          if (session !== generation.current) return;
          setRecording(false);
          setError("Unable to start microphone. Please retry or type below.");
          onFailure?.();
        });
      }
    };
    attempt(0);
  }, [cancelRecording]);

  const stopRecording = useCallback(() => { active.current?.stop(); }, []);
  return { startRecording, stopRecording, cancelRecording, isRecording,
    durationMillis: 0, supported: !!getConstructor(), error };
}
