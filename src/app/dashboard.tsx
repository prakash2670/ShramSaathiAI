import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";

import { useFocusEffect, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

import { Bot, Mic, Send, Square, Volume2 } from "lucide-react-native";

import ApprovalCard from "../components/approvalCard";

import {
  detectDecision,
  examples,
  sendMessageToAgent,
  startNewConversation,
  words,
} from "../services/agent";

import { submitApproval } from "../services/approval";
import { getCurrentWorker } from "../services/auth";

import { speakResponse, stopSpeaking } from "../services/tts";

import { useVoiceRecorder } from "../hooks/useVoiceRecorder";

import type { LanguageCode } from "../constants/languages";
import type { Worker } from "../types/worker";

import type {
  AgentResult,
  ApprovalDecision,
  ApprovalRequest,
} from "../types/approval";

import { COLORS } from "../constants/workspace";

type Message = {
  role: string;
  text: string;
};

export default function DashboardScreen() {
  const router = useRouter();

  const { i18n } = useTranslation();

  const language = (
    ["en", "hi", "te"].includes(i18n.language) ? i18n.language : "en"
  ) as LanguageCode;

  // Application state

  const [worker, setWorker] = useState<Worker | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);

  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  const [approval, setApproval] = useState<ApprovalRequest | null>(null);

  const [error, setError] = useState("");

  // Voice conversation state

  const [handsFree, setHandsFree] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // References

  const lock = useRef(false);

  const currentWorker = useRef<string | null>(null);

  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const handsFreeRef = useRef(false);
  const focusedRef = useRef(false);

  const approvalRef = useRef<ApprovalRequest | null>(null);

  const sendRef = useRef<(text: string) => Promise<void>>(async () => {});

  const routerRef = useRef(router);
  const languageRef = useRef(language);

  const lifecycleRef = useRef(0);
  const voiceSessionRef = useRef(0);

  const restartTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const voice = useVoiceRecorder();

  const { startRecording, cancelRecording } = voice;

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  // Clear scheduled microphone restart

  const clearRestartTimer = useCallback(() => {
    if (restartTimer.current !== null) {
      clearTimeout(restartTimer.current);
      restartTimer.current = null;
    }
  }, []);

  // Stop the entire hands-free conversation

  const stopHandsFree = useCallback(() => {
    voiceSessionRef.current++;

    handsFreeRef.current = false;
    setHandsFree(false);

    clearRestartTimer();

    cancelRecording();

    void stopSpeaking();

    setSpeaking(false);
  }, [cancelRecording, clearRestartTimer]);

  // Automatically activate microphone

  const listenAgain = useCallback(() => {
    clearRestartTimer();

    if (!handsFreeRef.current || !focusedRef.current || lock.current) {
      return;
    }

    const voiceSession = voiceSessionRef.current;

    restartTimer.current = setTimeout(() => {
      restartTimer.current = null;

      if (
        !handsFreeRef.current ||
        !focusedRef.current ||
        lock.current ||
        voiceSession !== voiceSessionRef.current
      ) {
        return;
      }

      void startRecording(
        languageRef.current,

        (text) => {
          if (
            !handsFreeRef.current ||
            !focusedRef.current ||
            voiceSession !== voiceSessionRef.current
          ) {
            return;
          }

          void sendRef.current(text);
        },

        () => {
          // Do not continuously retry microphone errors.
          if (voiceSession === voiceSessionRef.current) {
            stopHandsFree();
          }
        },
      );
    }, 350);
  }, [clearRestartTimer, startRecording, stopHandsFree]);

  // Start or stop hands-free conversation

  function toggleHandsFree() {
    if (handsFreeRef.current) {
      stopHandsFree();
      return;
    }

    if (!worker || lock.current || !voice.supported || !focusedRef.current) {
      return;
    }

    voiceSessionRef.current++;

    handsFreeRef.current = true;

    setHandsFree(true);
    setError("");

    listenAgain();
  }

  // Restore worker when Assistant screen becomes active

  useFocusEffect(
    useCallback(() => {
      let live = true;

      focusedRef.current = true;

      void getCurrentWorker()
        .then((w) => {
          if (!live) return;

          if (!w) {
            routerRef.current.replace("/");
            return;
          }

          if (currentWorker.current !== w.id) {
            lifecycleRef.current++;

            setMessages([]);
            setApproval(null);

            approvalRef.current = null;
            currentWorker.current = w.id;
          }

          setWorker(w);
        })
        .catch((e) => {
          if (live) {
            setError(e instanceof Error ? e.message : String(e));
          }
        });

      return () => {
        live = false;

        focusedRef.current = false;
        lifecycleRef.current++;

        stopHandsFree();
      };
    }, [stopHandsFree]),
  );

  // Display and speak assistant response

  async function show(result: AgentResult) {
    if (!focusedRef.current) return;

    const nextApproval = result.approvals[0] ?? null;

    approvalRef.current = nextApproval;

    setApproval(nextApproval);

    setMessages((old) => [
      ...old,
      {
        role: "assistant",
        text: result.text,
      },
    ]);

    let details = "";

    if (nextApproval) {
      try {
        const fields = JSON.parse(nextApproval.arguments);

        details = Object.entries(fields)
          .filter(
            ([key, value]) =>
              key !== "worker_id" &&
              key !== "job_id" &&
              key !== "id" &&
              value !== undefined &&
              value !== null,
          )
          .map(([key, value]) => {
            const label = key.replace(/_/g, " ");

            const formatted = Array.isArray(value)
              ? value.join(", ")
              : String(value);

            return `${label}: ${formatted}`;
          })
          .join(". ");
      } catch {
        details = "";
      }
    }

    const spokenText = [result.text, details].filter(Boolean).join(". ");

    setSpeaking(true);

    try {
      // Wait until the assistant finishes speaking.
      await speakResponse(spokenText, language);
    } finally {
      setSpeaking(false);
    }
  }

  // Approve or reject a pending operation

  async function decide(a: ApprovalRequest, decision: ApprovalDecision) {
    if (!worker || lock.current || !focusedRef.current) {
      return;
    }

    if (approvalRef.current?.id !== a.id) {
      setError(
        words(
          language,
          "This approval is no longer active.",
          "यह अनुरोध अब सक्रिय नहीं है।",
          "ఈ అభ్యర్థన ఇప్పుడు అందుబాటులో లేదు.",
        ),
      );

      return;
    }

    const lifecycle = lifecycleRef.current;
    const voiceSession = voiceSessionRef.current;

    lock.current = true;

    clearRestartTimer();
    cancelRecording();

    setBusy(true);
    setError("");
    setInput("");

    try {
      await stopSpeaking();

      if (!focusedRef.current || lifecycle !== lifecycleRef.current) {
        return;
      }

      const response = await submitApproval(a, decision, worker.id);

      if (!focusedRef.current || lifecycle !== lifecycleRef.current) {
        return;
      }

      // If the user stopped voice mode while processing,
      // update the screen without restarting speech.

      if (voiceSession !== voiceSessionRef.current) {
        const nextApproval = response.approvals[0] ?? null;

        approvalRef.current = nextApproval;
        setApproval(nextApproval);

        setMessages((old) => [
          ...old,
          {
            role: "assistant",
            text: response.text,
          },
        ]);
      } else {
        await show(response);
      }
    } catch (e) {
      stopHandsFree();

      setError(e instanceof Error ? e.message : String(e));
    } finally {
      lock.current = false;
      setBusy(false);

      // Restart microphone only when hands-free is active.
      listenAgain();
    }
  }

  // Process typed or spoken commands

  async function send(text: string) {
    const message = text.trim();

    if (!worker || lock.current || !message || !focusedRef.current) {
      return;
    }

    const lifecycle = lifecycleRef.current;
    const voiceSession = voiceSessionRef.current;

    clearRestartTimer();
    cancelRecording();

    setInput("");
    setError("");

    // Handle pending approval first

    const currentApproval = approvalRef.current;

    if (currentApproval) {
      const decision = detectDecision(message);

      setMessages((old) => [
        ...old,
        {
          role: "user",
          text: message,
        },
      ]);

      if (decision) {
        await decide(currentApproval, decision);
        return;
      }

      lock.current = true;
      setBusy(true);

      try {
        const reply = words(
          language,
          "Please approve or reject the pending request.",
          "कृपया अनुरोध मंजूर या रद्द करें।",
          "దయచేసి అభ్యర్థనను ఆమోదించండి లేదా రద్దు చేయండి.",
        );

        setMessages((old) => [
          ...old,
          {
            role: "assistant",
            text: reply,
          },
        ]);

        setSpeaking(true);

        await speakResponse(reply, language);
      } catch (e) {
        stopHandsFree();

        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setSpeaking(false);

        lock.current = false;
        setBusy(false);

        listenAgain();
      }

      return;
    }

    // Normal assistant conversation

    lock.current = true;

    setBusy(true);

    setMessages((old) => [
      ...old,
      {
        role: "user",
        text: message,
      },
    ]);

    try {
      await stopSpeaking();

      if (!focusedRef.current || lifecycle !== lifecycleRef.current) {
        return;
      }

      const response = await sendMessageToAgent(message, language, worker);

      if (!focusedRef.current || lifecycle !== lifecycleRef.current) {
        return;
      }

      if (voiceSession !== voiceSessionRef.current) {
        const nextApproval = response.approvals[0] ?? null;

        approvalRef.current = nextApproval;
        setApproval(nextApproval);

        setMessages((old) => [
          ...old,
          {
            role: "assistant",
            text: response.text,
          },
        ]);
      } else {
        // Display and speak the response completely.
        await show(response);
      }
    } catch (e) {
      stopHandsFree();

      setError(e instanceof Error ? e.message : String(e));
    } finally {
      lock.current = false;
      setBusy(false);

      // Start listening again after TTS completes.
      listenAgain();
    }
  }

  // Always process transcripts using current screen state.

  useEffect(() => {
    sendRef.current = send;
  });

  // Read a previous message aloud

  async function readMessage(text: string) {
    stopHandsFree();

    setSpeaking(true);

    try {
      await speakResponse(text, language);
    } finally {
      setSpeaking(false);
    }
  }

  // Reset local assistant conversation

  async function resetConversation() {
    if (lock.current) return;

    stopHandsFree();

    lifecycleRef.current++;

    lock.current = true;
    setBusy(true);

    try {
      if (worker) {
        await startNewConversation(worker.id);
      }

      approvalRef.current = null;

      setApproval(null);
      setMessages([]);
      setInput("");
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  // Navigate safely

  function openProfile() {
    stopHandsFree();
    router.push("/profile");
  }

  function openHome() {
    stopHandsFree();
    router.replace("/(tabs)/home");
  }

  // Microphone status text

  const microphoneStatus = voice.error
    ? voice.error
    : voice.isRecording
      ? words(
          language,
          "Listening… Speak now.",
          "सुन रहे हैं… अब बोलें।",
          "వింటున్నాము… ఇప్పుడు మాట్లాడండి.",
        )
      : speaking
        ? words(language, "Speaking…", "बोल रहे हैं…", "మాట్లాడుతున్నాము…")
        : busy
          ? words(
              language,
              "Processing…",
              "प्रक्रिया जारी है…",
              "ప్రాసెస్ చేస్తున్నాము…",
            )
          : handsFree
            ? words(
                language,
                "Hands-free mode active",
                "हैंड्स-फ्री मोड चालू है",
                "హ్యాండ్స్-ఫ్రీ మోడ్ సక్రియంగా ఉంది",
              )
            : voice.supported
              ? words(
                  language,
                  "Tap microphone to start conversation",
                  "बात शुरू करने के लिए माइक दबाएँ",
                  "సంభాషణ ప్రారంభించడానికి మైక్ నొక్కండి",
                )
              : words(
                  language,
                  "Voice unavailable. Type below.",
                  "आवाज उपलब्ध नहीं। नीचे लिखें।",
                  "వాయిస్ అందుబాటులో లేదు. టైప్ చేయండి.",
                );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}

        <View style={styles.header}>
          <Bot size={30} color={COLORS.primary} />

          <View style={{ flex: 1 }}>
            <Text style={styles.title}>ShramSaathi</Text>

            <Text style={styles.muted}>
              {words(
                language,
                "Rule-based demo · Synthetic records",
                "नियम-आधारित डेमो · काल्पनिक रिकॉर्ड",
                "నియమాల డెమో · కల్పిత రికార్డులు",
              )}
            </Text>

            {handsFree && (
              <Text style={styles.handsFreeLabel}>
                {words(
                  language,
                  "● Hands-free active",
                  "● हैंड्स-फ्री चालू",
                  "● హ్యాండ్స్-ఫ్రీ సక్రియం",
                )}
              </Text>
            )}
          </View>

          <TouchableOpacity onPress={openProfile}>
            <Text style={styles.link}>{language.toUpperCase()} · Profile</Text>
          </TouchableOpacity>
        </View>

        {/* Conversation */}

        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            scroll.current?.scrollToEnd({
              animated: true,
            })
          }
        >
          <Text style={styles.muted}>{worker?.full_name}</Text>

          <Text style={styles.body}>{examples(language)}</Text>

          {/* Quick commands */}

          <View style={styles.row}>
            {["add job", "today schedule", "financial summary"].map(
              (command, i) => (
                <TouchableOpacity
                  key={command}
                  style={styles.chip}
                  disabled={busy || speaking || voice.isRecording}
                  onPress={() => void send(command)}
                >
                  <Text style={styles.link}>
                    {
                      [
                        words(language, "Add job", "नया काम", "కొత్త పని"),

                        words(language, "Today", "आज", "ఈరోజు"),

                        words(language, "Summary", "हिसाब", "లెక్క"),
                      ][i]
                    }
                  </Text>
                </TouchableOpacity>
              ),
            )}
          </View>

          {/* Conversation messages */}

          {messages.map((message, index) => (
            <View
              key={index}
              style={[
                styles.bubble,
                message.role === "user" && styles.userBubble,
              ]}
            >
              <Text selectable style={styles.body}>
                {message.text}
              </Text>

              {message.role === "assistant" && (
                <TouchableOpacity
                  accessibilityLabel="Read response aloud"
                  disabled={busy || speaking || voice.isRecording}
                  onPress={() => void readMessage(message.text)}
                >
                  <Volume2 size={22} color={COLORS.primary} />
                </TouchableOpacity>
              )}
            </View>
          ))}

          {/* Approval card */}

          {approval && (
            <ApprovalCard
              approval={approval}
              canApprove
              busy={busy || voice.isRecording}
              onDecision={(a, d) => void decide(a, d)}
            />
          )}

          {/* Errors */}

          {!!error && (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          )}

          {/* Processing indicator */}

          {busy && !speaking && <ActivityIndicator color={COLORS.primary} />}
        </ScrollView>

        {/* Bottom conversation controls */}

        <View style={styles.footer}>
          {/* Voice status */}

          <Text
            style={[
              styles.muted,
              voice.isRecording && styles.listeningText,
              !!voice.error && styles.error,
            ]}
          >
            {microphoneStatus}
          </Text>

          {/* Text input and microphone */}

          <View style={styles.row}>
            <TextInput
              accessibilityLabel="Command"
              placeholder={words(
                language,
                "Type your command",
                "आदेश लिखें",
                "ఆదేశం టైప్ చేయండి",
              )}
              style={styles.input}
              value={input}
              onChangeText={setInput}
              editable={!busy && !speaking && !voice.isRecording}
              onSubmitEditing={() => void send(input)}
            />

            <TouchableOpacity
              accessibilityLabel="Send command"
              style={[
                styles.button,
                (busy || speaking || voice.isRecording || !input.trim()) &&
                  styles.disabledButton,
              ]}
              disabled={busy || speaking || voice.isRecording || !input.trim()}
              onPress={() => void send(input)}
            >
              <Send color="white" size={22} />
            </TouchableOpacity>

            {/* Hands-free microphone button */}

            <TouchableOpacity
              accessibilityLabel={
                handsFree
                  ? "Stop hands-free conversation"
                  : "Start hands-free conversation"
              }
              style={[
                styles.button,

                handsFree && styles.activeMicrophone,

                !voice.supported && styles.disabledButton,
              ]}
              disabled={
                !voice.supported ||
                (!handsFree && (busy || speaking)) ||
                !worker
              }
              onPress={toggleHandsFree}
            >
              {handsFree ? (
                <Square color="white" size={22} />
              ) : (
                <Mic color="white" size={22} />
              )}
            </TouchableOpacity>
          </View>

          {/* Secondary controls */}

          <View style={styles.row}>
            <TouchableOpacity onPress={stopHandsFree}>
              <Text style={styles.link}>
                {words(language, "Stop voice", "आवाज रोकें", "వాయిస్ ఆపండి")}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={busy}
              onPress={() => void resetConversation()}
            >
              <Text style={styles.link}>
                {words(
                  language,
                  "Reset / Cancel request",
                  "रीसेट / रद्द",
                  "రీసెట్ / రద్దు",
                )}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={openHome}>
              <Text style={styles.link}>
                {words(language, "Home", "होम", "హోమ్")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Styles

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  title: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.primary,
  },

  muted: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
  },

  body: {
    fontSize: 16,
    color: COLORS.text,
    lineHeight: 24,
  },

  content: {
    padding: 20,
    gap: 16,
  },

  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
  },

  chip: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.lightGreen,
  },

  link: {
    color: COLORS.primary,
    fontWeight: "600",
    fontSize: 14,
  },

  bubble: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 18,
    gap: 10,
  },

  userBubble: {
    backgroundColor: COLORS.lightGreen,
  },

  footer: {
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },

  input: {
    flex: 1,
    minWidth: 140,
    minHeight: 50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 12,
    backgroundColor: "white",
    fontSize: 16,
  },

  button: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
  },

  activeMicrophone: {
    backgroundColor: "#B42318",
  },

  disabledButton: {
    opacity: 0.4,
  },

  handsFreeLabel: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 4,
  },

  listeningText: {
    color: COLORS.primary,
    fontWeight: "700",
  },

  error: {
    color: "#B42318",
    fontSize: 15,
  },
});
