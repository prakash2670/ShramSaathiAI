import AsyncStorage from "@react-native-async-storage/async-storage";

import i18n from "../i18n/index";

import { LANGUAGES, type LanguageCode } from "../constants/languages";

const LANGUAGE_KEY = "shram_saathi_language";

export async function saveLanguage(language: LanguageCode): Promise<void> {
  await AsyncStorage.setItem(LANGUAGE_KEY, language);

  await i18n.changeLanguage(language);
}

export async function loadLanguage(): Promise<LanguageCode | null> {
  const language = await AsyncStorage.getItem(LANGUAGE_KEY);

  const validLanguage = LANGUAGES.find((item) => item.code === language);

  if (!validLanguage) {
    return null;
  }

  await i18n.changeLanguage(validLanguage.code);

  return validLanguage.code;
}
