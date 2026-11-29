import type { LanguageCode } from "../constants/languages";

let finish: (() => void) | undefined;

export async function stopSpeaking() {
  const complete = finish;
  finish = undefined;

  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }

  complete?.();
}

export async function speakResponse(
  text: string,
  language: LanguageCode,
): Promise<void> {
  await stopSpeaking();

  if (
    typeof window === "undefined" ||
    !window.speechSynthesis ||
    !text.trim()
  ) {
    return;
  }

  return new Promise<void>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ""));

    utterance.lang = language + "-IN";
    utterance.rate = 0.9;

    let completed = false;

    const complete = () => {
      if (completed) return;
      completed = true;

      if (finish === complete) {
        finish = undefined;
      }

      resolve();
    };

    finish = complete;

    utterance.onend = complete;
    utterance.onerror = complete;

    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      complete();
    }
  });
}
