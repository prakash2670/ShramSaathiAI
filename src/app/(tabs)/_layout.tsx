import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";

import {
    Briefcase,
    CalendarDays,
    House,
    Mic,
    Wallet,
} from "lucide-react-native";

import { View } from "react-native";

import { COLORS, getWorkspaceText } from "../../constants/workspace";

export default function TabLayout() {
  const { i18n } = useTranslation();

  const text = getWorkspaceText(i18n.language);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: "#829287",
        tabBarHideOnKeyboard: true,

        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          paddingTop: 8,
        },

        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: text.home,
          tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
        }}
      />

      <Tabs.Screen
        name="today"
        options={{
          title: text.today,
          tabBarIcon: ({ color, size }) => (
            <CalendarDays color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="assistant"
        options={{
          title: text.assistant,
          tabBarIcon: ({ focused }) => (
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                marginTop: -10,
                backgroundColor: COLORS.primary,
                alignItems: "center",
                justifyContent: "center",
                opacity: focused ? 1 : 0.85,
              }}
            >
              <Mic color="#FFFFFF" size={23} />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="work"
        options={{
          title: text.work,
          tabBarIcon: ({ color, size }) => (
            <Briefcase color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="hisab"
        options={{
          title: text.hisab,
          tabBarIcon: ({ color, size }) => <Wallet color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
