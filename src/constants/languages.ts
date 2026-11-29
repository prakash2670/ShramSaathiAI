export const LANGUAGES = [
  {
    code: "en",
    locale: "en-IN",
    name: "English",
    nativeName: "English",
    symbol: "A",
    greeting: "Welcome to ShramSaathi",
  },
  {
    code: "hi",
    locale: "hi-IN",
    name: "Hindi",
    nativeName: "हिन्दी",
    symbol: "अ",
    greeting: "श्रम साथी में आपका स्वागत है",
  },
  {
    code: "te",
    locale: "te-IN",
    name: "Telugu",
    nativeName: "తెలుగు",
    symbol: "అ",
    greeting: "శ్రమసాథికి స్వాగతం",
  },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export function getLanguage(code: LanguageCode) {
  return LANGUAGES.find((language) => language.code === code) ?? LANGUAGES[0];
}
