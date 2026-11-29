import { Stack } from "expo-router";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS } from "../constants/workspace";
import { loadLanguage } from "../services/langauge";

import "../i18n/index";

export default function RootLayout() {
  useEffect(() => { void loadLanguage().catch(console.error); }, []);
  return (
    <View style={styles.container}>
      <SafeAreaView edges={["top", "left", "right"]} style={styles.notice}>
        <Text style={styles.noticeTitle}>
          Demo Mode — Display Only. No AI Agent or Reasoning.
        </Text>
        <Text style={styles.noticeDescription}>
          Interface and functionality demonstration only.
        </Text>
      </SafeAreaView>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="index" />

        <Stack.Screen name="onboarding/register" />

        <Stack.Screen name="(tabs)" />

        <Stack.Screen name="profile" />

        <Stack.Screen name="dashboard" />
      </Stack>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  notice: {
    flexShrink: 0,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: COLORS.lightGreen,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  noticeTitle: {
    color: COLORS.primary,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  noticeDescription: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 16,
    textAlign: "center",
  },
});
