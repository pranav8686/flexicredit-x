import React from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { MobileStoreProvider, useMobileStore } from "../src/context/MobileStoreContext";

function RootShell() {
  const { resolvedPalette } = useMobileStore();
  return (
    <>
      <StatusBar
        style={resolvedPalette.mode === "dark" ? "light" : "dark"}
        backgroundColor={resolvedPalette.bg}
      />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <MobileStoreProvider>
          <RootShell />
        </MobileStoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
