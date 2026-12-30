import React from "react";
import { Tabs } from "expo-router";
import { Activity, BarChart3, Compass, Home, User } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getDictionary } from "@flexicredit/localization";
import { useMobileStore } from "../../src/context/MobileStoreContext";

export default function TabsLayout() {
  const { language, resolvedPalette } = useMobileStore();
  const dict = getDictionary(language);
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(8, insets.bottom);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: resolvedPalette.primary,
        tabBarInactiveTintColor: resolvedPalette.mutedText,
        tabBarStyle: {
          backgroundColor: resolvedPalette.surface,
          borderTopColor: resolvedPalette.border,
          height: 56 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: dict.nav.home,
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          title: dict.nav.activity,
          tabBarIcon: ({ color, size }) => <Activity size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: dict.nav.plan,
          tabBarIcon: ({ color, size }) => <Compass size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: dict.nav.insights,
          tabBarIcon: ({ color, size }) => <BarChart3 size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: dict.nav.profile,
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
