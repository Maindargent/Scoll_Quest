import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StoreProvider } from "../src/data/store";
import { colors } from "../src/theme";

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: "700" },
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="post/[id]" options={{ title: "Publication" }} />
          <Stack.Screen name="profile/[handle]" options={{ title: "" }} />
          <Stack.Screen name="studio/post/[id]" options={{ title: "Éditer un post" }} />
          <Stack.Screen name="studio/account/[id]" options={{ title: "Compte" }} />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
