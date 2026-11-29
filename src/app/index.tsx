import { useRouter } from "expo-router";
import { speakResponse, stopSpeaking } from "../services/tts";

import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Mic,
  Volume2,
} from "lucide-react-native";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

// Local imports
import {
  LANGUAGES,
  getLanguage,
  type LanguageCode,
} from "../constants/languages";

import { loadLanguage, saveLanguage } from "../services/langauge";

import i18n from "../i18n/index";
import {
  getCurrentWorker,
  listProfiles,
  switchProfile,
} from "../services/auth";

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const [selected, setSelected] = useState<LanguageCode>("en");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Restore previously selected language
  const routerRef = useRef(router);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  // Restore previously selected language
  useEffect(() => {
    let cancelled = false;

    async function initializeApp() {
      try {
        const savedLanguage = await loadLanguage();

        if (cancelled) return;

        if (savedLanguage) {
          setSelected(savedLanguage);
        }

        const worker = await getCurrentWorker();

        if (cancelled) return;

        if (worker) {
          const languageMap: Record<string, LanguageCode> = {
            English: "en",
            Hindi: "hi",
            Telugu: "te",
          };

          const workerLanguage =
            languageMap[worker.preferred_language ?? ""] ??
            savedLanguage ??
            "en";

          // Avoid unnecessary language changes
          if (i18n.language !== workerLanguage) {
            await saveLanguage(workerLanguage);
          }

          if (cancelled) return;

          routerRef.current.replace("/(tabs)/home");
          return;
        }
      } catch (error) {
        if (!cancelled) {
          console.error("App initialization failed:", error);
          Alert.alert(i18n.t("tryAgain"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initializeApp();

    return () => {
      cancelled = true;
      void stopSpeaking();
    };
  }, []);

  // Change application language
  async function selectLanguage(code: LanguageCode) {
    setSelected(code);
    await i18n.changeLanguage(code);
  }

  // Play language preview
  async function previewLanguage(code: LanguageCode) {
    try {
      const language = getLanguage(code);

      await selectLanguage(code);
      await stopSpeaking();

      void speakResponse(language.greeting, code);
    } catch {
      Alert.alert(t("tryAgain"));
    }
  }

  // Save language and navigate to registration
  async function handleContinue() {
    try {
      setSaving(true);

      await stopSpeaking();
      await saveLanguage(selected);

      router.push("/onboarding/register");
    } catch {
      Alert.alert(t("tryAgain"));
    } finally {
      setSaving(false);
    }
  }

  // Initial loading screen
  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#14603C" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ padding: 12, color: "#14603C" }}>
          Rule-based demo · Fictional profiles only
        </Text>
        {!loading &&
          listProfiles().map((profile) => (
            <TouchableOpacity
              key={profile.id}
              onPress={async () => {
                switchProfile(profile.id);
                await saveLanguage(
                  profile.preferred_language === "Hindi"
                    ? "hi"
                    : profile.preferred_language === "Telugu"
                      ? "te"
                      : "en",
                );
                router.replace("/(tabs)/home");
              }}
            >
              <Text style={{ padding: 14, color: "#14603C" }}>
                Restore: {profile.full_name}
              </Text>
            </TouchableOpacity>
          ))}

        {/* Application branding */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Mic color="#FFFFFF" size={38} />
          </View>

          <Text style={styles.title}>ShramSaathi</Text>

          <Text style={styles.subtitle}>{t("tagline")}</Text>
        </View>

        {/* Language selection heading */}
        <Text style={styles.heading}>{t("chooseLanguage")}</Text>

        <Text style={styles.description}>{t("languageDescription")}</Text>

        {/* Available languages */}
        <View style={styles.languageList}>
          {LANGUAGES.map((language) => {
            const active = selected === language.code;

            return (
              <View
                key={language.code}
                style={[styles.languageCard, active && styles.activeCard]}
              >
                <TouchableOpacity
                  style={styles.languageOption}
                  accessibilityRole="radio"
                  accessibilityState={{
                    checked: active,
                  }}
                  disabled={saving}
                  onPress={() => selectLanguage(language.code)}
                >
                  <View style={styles.symbolBox}>
                    <Text style={styles.symbol}>{language.symbol}</Text>
                  </View>

                  <View style={styles.languageInfo}>
                    <Text style={styles.nativeName}>{language.nativeName}</Text>

                    <Text style={styles.languageName}>{language.name}</Text>
                  </View>

                  {active ? (
                    <CheckCircle2 color="#14603C" size={23} />
                  ) : (
                    <Circle color="#A3B2A7" size={23} />
                  )}
                </TouchableOpacity>

                {/* Audio preview */}
                <TouchableOpacity
                  style={styles.audioButton}
                  accessibilityRole="button"
                  accessibilityLabel={`${t("playPreview")} ${language.nativeName}`}
                  disabled={saving}
                  onPress={() => previewLanguage(language.code)}
                >
                  <Volume2 color="#14603C" size={24} />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        {/* Continue button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.continueButton, saving && styles.disabledButton]}
            onPress={handleContinue}
            disabled={saving}
            accessibilityRole="button"
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.continueText}>{t("continue")}</Text>

                <ArrowRight color="#FFFFFF" size={22} />
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8EF",
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },

  loading: {
    flex: 1,
    backgroundColor: "#F7F8EF",
    alignItems: "center",
    justifyContent: "center",
  },

  header: {
    alignItems: "center",
    marginTop: 24,
    marginBottom: 36,
  },

  logo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#14603C",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#14603C",
  },

  subtitle: {
    fontSize: 13,
    color: "#53675A",
    marginTop: 8,
    textAlign: "center",
  },

  heading: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#203B2C",
  },

  description: {
    fontSize: 15,
    color: "#53675A",
    marginTop: 8,
  },

  languageList: {
    marginTop: 24,
    gap: 14,
  },

  languageCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#D6E0D4",
    borderRadius: 16,
  },

  activeCard: {
    backgroundColor: "#E1EDE1",
    borderColor: "#14603C",
  },

  languageOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56,
  },

  symbolBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#DDEBDD",
    alignItems: "center",
    justifyContent: "center",
  },

  symbol: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#14603C",
  },

  languageInfo: {
    flex: 1,
  },

  nativeName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#203B2C",
  },

  languageName: {
    fontSize: 13,
    color: "#53675A",
    marginTop: 4,
  },

  audioButton: {
    padding: 12,
    marginLeft: 4,
  },

  footer: {
    marginTop: "auto",
    paddingTop: 32,
    paddingBottom: 16,
  },

  continueButton: {
    backgroundColor: "#14603C",
    borderRadius: 16,
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },

  disabledButton: {
    opacity: 0.6,
  },

  continueText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
});
