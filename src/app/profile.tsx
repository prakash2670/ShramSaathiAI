import { useEffect, useState } from "react";

import { useRouter } from "expo-router";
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

import {
    ArrowLeft,
    Check,
    CircleHelp,
    Languages,
    Mic,
    UserRound,
} from "lucide-react-native";

import { getCurrentWorker, listProfiles, switchProfile, updateLanguage } from "../services/auth";
import { stopSpeaking } from "../services/tts";
import { saveLanguage } from "../services/langauge";

import type { Worker } from "../types/worker";

import { COLORS, getWorkspaceText } from "../constants/workspace";

const OPTIONS = [
  {
    code: "en",
    label: "English",
    name: "English",
  },
  {
    code: "hi",
    label: "हिन्दी",
    name: "Hindi",
  },
  {
    code: "te",
    label: "తెలుగు",
    name: "Telugu",
  },
] as const;

export default function ProfileScreen() {
  const router = useRouter();

  const { i18n } = useTranslation();

  const t = getWorkspaceText(i18n.language);

  const [worker, setWorker] = useState<Worker | null>(null);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState(false);

  async function load() {
    setLoading(true);
    setError(false);

    try {
      const result = await getCurrentWorker();

      if (!result) {
        router.replace("/");
        return;
      }

      setWorker(result);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(load);
  // Load the profile when this screen is mounted.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function changeLanguage(option: (typeof OPTIONS)[number]) {
    if (!worker || saving) {
      return;
    }

    setSaving(true);

    try {
      updateLanguage(worker.id, option.name);

      await saveLanguage(option.code);

      setWorker({
        ...worker,
        preferred_language: option.name,
      });
    } catch (error) {
      console.error(
        "Language update failed:",
        error instanceof Error ? error.message : "Unknown error",
      );

      Alert.alert(t.error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.back}
          onPress={() => router.back()}
          accessibilityLabel={t.back}
          accessibilityRole="button"
        >
          <ArrowLeft size={24} color={COLORS.primary} />
        </TouchableOpacity>

        <Text style={styles.title}>{t.profile}</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} />
        ) : error ? (
          <TouchableOpacity style={styles.card} onPress={load}>
            <Text style={styles.label}>{t.error}</Text>

            <Text style={styles.section}>{t.retry}</Text>
          </TouchableOpacity>
        ) : (
          <>
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <UserRound size={42} color="#FFFFFF" />
              </View>

              <Text style={styles.name}>{worker?.full_name}</Text>

              <Text style={styles.label}>{t.phone}</Text>

              <Text style={styles.label}>{worker?.phone || t.notProvided}</Text>
            </View>

            <View style={styles.card}>
              <View style={styles.row}>
                <Languages size={24} color={COLORS.primary} />

                <Text style={styles.section}>{t.language}</Text>
              </View>

              {OPTIONS.map((option) => {
                const selected = i18n.language.split("-")[0] === option.code;

                return (
                  <TouchableOpacity
                    key={option.code}
                    disabled={saving}
                    onPress={() => {
                      void changeLanguage(option);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected,
                      disabled: saving,
                    }}
                    style={[styles.option, selected && styles.selected]}
                  >
                    <Text style={styles.optionText}>{option.label}</Text>

                    {selected && <Check size={23} color={COLORS.primary} />}
                  </TouchableOpacity>
                );
              })}

              {saving && <ActivityIndicator color={COLORS.primary} />}
            </View>

            <View style={styles.card}>
              <View style={styles.row}>
                <CircleHelp size={24} color={COLORS.primary} />

                <Text style={styles.section}>{t.help}</Text>
              </View>

              <Text style={styles.label}>{t.helpText}</Text>

              <TouchableOpacity
                style={styles.button}
                onPress={() => router.replace("/(tabs)/assistant")}
              >
                <Mic size={22} color="#FFFFFF" />

                <Text style={styles.buttonText}>{t.speak}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.section}>Local demo profiles</Text>
              {listProfiles().map(profile => <TouchableOpacity key={profile.id} style={styles.option} onPress={() => { void stopSpeaking(); switchProfile(profile.id); router.replace('/'); }}><Text>{profile.full_name}{profile.id === worker?.id ? ' ✓' : ''}</Text></TouchableOpacity>)}
              <TouchableOpacity style={styles.button} onPress={() => { void stopSpeaking(); switchProfile(null); router.replace('/onboarding/register'); }}><Text style={styles.buttonText}>New fictional profile</Text></TouchableOpacity>
              <TouchableOpacity style={styles.button} onPress={() => { void stopSpeaking(); switchProfile(null); router.replace('/'); }}><Text style={styles.buttonText}>Logout</Text></TouchableOpacity>
            </View><Text style={styles.version}>ShramSaathi · Rule-based demo</Text>

            <Text style={styles.version}>{t.version} 1.0.0</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },

  back: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.lightGreen,
    justifyContent: "center",
    alignItems: "center",
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.text,
  },

  content: {
    padding: 20,
    gap: 18,
    paddingBottom: 40,
  },

  profileCard: {
    alignItems: "center",
    backgroundColor: COLORS.white,
    padding: 24,
    borderRadius: 24,
    gap: 12,
  },

  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  name: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.text,
    textAlign: "center",
  },

  label: {
    color: COLORS.muted,
    fontSize: 15,
    lineHeight: 23,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    gap: 14,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  section: {
    fontSize: 19,
    fontWeight: "700",
    color: COLORS.text,
    flexShrink: 1,
  },

  option: {
    minHeight: 54,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  selected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.lightGreen,
  },

  optionText: {
    fontSize: 18,
    fontWeight: "600",
    color: COLORS.text,
  },

  button: {
    backgroundColor: COLORS.primary,
    padding: 15,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },

  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "700",
    flexShrink: 1,
  },

  version: {
    textAlign: "center",
    color: COLORS.muted,
    fontSize: 13,
  },
});
