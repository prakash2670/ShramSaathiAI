import { useCallback, useEffect, useRef, useState } from "react";
import { stopSpeaking } from "../services/tts";

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;

  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;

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

export function useVoiceRecorder() {
  const ref = useRef<Recognition | null>(null);
  const generation = useRef(0);

  const [isRecording, setRecording] = useState(false);
  const [error, setError] = useState("");

  const supported = !!getConstructor();

  const cancelRecording = useCallback(() => {
    generation.current++;

    const recognition = ref.current;
    ref.current = null;

    if (recognition) {
      recognition.onend = null;
      recognition.onresult = null;
      recognition.onerror = null;

      try {
        recognition.abort();
      } catch {}
    }

    setRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      cancelRecording();
    };
  }, [cancelRecording]);

  const startRecording = useCallback(
    async (
      language: string,
      onText: (text: string) => void,
      onFailure?: () => void,
    ) => {
      if (ref.current) return;

      const session = ++generation.current;

      await stopSpeaking();

      if (session !== generation.current) return;

      const Ctor = getConstructor();

      if (!Ctor) {
        setError("Speech recognition unavailable. Please type below.");
        onFailure?.();
        return;
      }

      const recognition = new Ctor();
      ref.current = recognition;

      recognition.lang = language + "-IN";
      recognition.continuous = false;
      recognition.interimResults = false;

      let transcript = "";
      let failed = false;

      recognition.onresult = (event) => {
        if (session !== generation.current) return;

        transcript = Array.from(event.results)
          .map((r) => r[0].transcript)
          .join(" ")
          .trim();

        // Automatically stop after receiving final speech.
        if (transcript) {
          try {
            recognition.stop();
          } catch {}
        }
      };

      recognition.onerror = (event) => {
        if (session !== generation.current) return;

        failed = true;

        setError(
          "Microphone: " + event.error + ". Please type below or retry.",
        );

        cancelRecording();
        onFailure?.();
      };

      recognition.onend = () => {
        if (session !== generation.current) return;

        ref.current = null;
        setRecording(false);

        if (!failed && transcript) {
          onText(transcript);
        } else if (!failed) {
          setError("No speech detected. Please retry.");
          onFailure?.();
        }
      };

      setError("");
      setRecording(true);

      try {
        recognition.start();
      } catch {
        cancelRecording();
        setError("Unable to start microphone. Please type below.");
        onFailure?.();
      }
    },
    [cancelRecording],
  );

  const stopRecording = useCallback(() => {
    try {
      ref.current?.stop();
    } catch {}
  }, []);

  return {
    startRecording,
    stopRecording,
    cancelRecording,
    isRecording,
    durationMillis: 0,
    supported,
    error,
  };
}
