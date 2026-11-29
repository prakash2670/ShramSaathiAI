import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import {
    ArrowLeft,
    ArrowRight,
    Languages,

    ShieldCheck,
    UserRound,
    UserRoundPlus,
} from "lucide-react-native";

import {
    ActivityIndicator,
    Alert,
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

import { registerWorker } from "../../services/auth";

import { getLanguage, LANGUAGES } from "../../constants/languages";

export default function RegisterScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();

  const [fullName, setFullName] = useState("");
  const phone = "";
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const languageCode =
    LANGUAGES.find((item) => item.code === i18n.language)?.code ?? "en";

  const language = getLanguage(languageCode);

  async function handleRegister() {
    const name = fullName.trim();
    const mobile = phone.trim();

    // Validate name
    if (!name) {
      setError(t("nameRequired"));
      return;
    }

    // Phone number is optional
    if (mobile && !/^\d{10}$/.test(mobile)) {
      Alert.alert(t("invalidPhone"));
      return;
    }

    try {
      setLoading(true);

      // Create a local synthetic profile
      const worker = await registerWorker({
        fullName: name,
        phone: mobile ? `+91${mobile}` : undefined,
        language: languageCode,
      });

      console.log("Worker registered:", worker.id);

      // Navigate to dashboard
      router.replace("/(tabs)/home");
    } catch (error) {
      console.error("Registration failed:", error);

      setError(error instanceof Error ? error.message : t("registrationFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back button */}

          <TouchableOpacity
            style={styles.backButton}
            disabled={loading}
            onPress={() => router.replace("/")}
            accessibilityLabel={t("changeLanguage")}
          >
            <ArrowLeft size={25} color="#14603C" />
          </TouchableOpacity>

          {/* Header */}

          <View style={styles.header}>
            <View style={styles.logo}>
              <UserRoundPlus size={40} color="#FFFFFF" />
            </View>

            <Text style={styles.title}>{t("welcome")}</Text>

            <Text style={styles.subtitle}>Rule-based demo. Enter a fictional name only. All records stay in this browser.</Text>
          </View>

          <Text style={{color:"#B42318"}}>{error}</Text>
          {/* Full name */}

          <Text style={styles.label}>{t("enterName")} *</Text>

          <View style={styles.inputContainer}>
            <UserRound size={22} color="#14603C" />

            <TextInput
              style={styles.input}
              placeholder={t("enterName")}
              placeholderTextColor="#87948B"
              value={fullName}
              onChangeText={setFullName}
              editable={!loading}
              autoCapitalize="words"
              maxLength={100}
            />
          </View>

          {/* Preferred language */}

          <Text style={styles.label}>{t("preferredLanguage")}</Text>

          <TouchableOpacity
            style={styles.languageCard}
            disabled={loading}
            onPress={() => router.replace("/")}
          >
            <Languages color="#14603C" size={24} />

            <View style={{ flex: 1 }}>
              <Text style={styles.languageName}>{language.nativeName}</Text>

              <Text style={styles.languageSubtitle}>{language.name}</Text>
            </View>

            <Text style={styles.changeText}>{t("changeLanguage")}</Text>
          </TouchableOpacity>

          {/* Register button */}

          <TouchableOpacity
            style={[styles.registerButton, loading && styles.disabledButton]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator color="#FFFFFF" />

                <Text style={styles.buttonText}>{t("creatingAccount")}</Text>
              </>
            ) : (
              <>
                <Text style={styles.buttonText}>{t("createAccount")}</Text>

                <ArrowRight color="#FFFFFF" size={22} />
              </>
            )}
          </TouchableOpacity>

          {/* Privacy information */}

          <View style={styles.privacyContainer}>
            <ShieldCheck color="#14603C" size={20} />

            <Text style={styles.privacyText}>{t("privacyNote")}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    padding: 24,
  },

  backButton: {
    padding: 8,
    alignSelf: "flex-start",
  },

  header: {
    alignItems: "center",
    marginTop: 16,
    marginBottom: 36,
  },

  logo: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: "#14603C",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },

  title: {
    fontSize: 27,
    fontWeight: "bold",
    textAlign: "center",
    color: "#14603C",
  },

  subtitle: {
    fontSize: 15,
    color: "#53675A",
    textAlign: "center",
    marginTop: 10,
  },

  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#203B2C",
    marginBottom: 10,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 60,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#D6E0D4",
    borderRadius: 14,
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 24,
  },

  input: {
    flex: 1,
    fontSize: 17,
    color: "#203B2C",
    paddingVertical: 14,
  },

  countryCode: {
    fontSize: 17,
    color: "#203B2C",
    fontWeight: "600",
  },

  languageCard: {
    backgroundColor: "#E1EDE1",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  languageName: {
    fontSize: 17,
    fontWeight: "600",
    color: "#14603C",
  },

  languageSubtitle: {
    fontSize: 13,
    color: "#53675A",
    marginTop: 4,
  },

  changeText: {
    color: "#14603C",
    fontSize: 12,
    fontWeight: "600",
    flexShrink: 1,
    maxWidth: 100,
  },

  registerButton: {
    marginTop: 36,
    backgroundColor: "#14603C",
    minHeight: 60,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 14,
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
  },

  privacyContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 24,
  },

  privacyText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: "#53675A",
  },
});
