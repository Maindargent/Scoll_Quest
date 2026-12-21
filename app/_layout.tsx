import React from "react";
import { Pressable, Text, View } from "react-native";
import { Stack, useNavigation, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StoreProvider } from "../src/data/store";
import { HomeLogoButton } from "../src/components/HomeLogoButton";
import { colors } from "../src/theme";

/**
 * En-tête des écrans de la pile : le logo d'accueil, toujours en haut à
 * gauche, et le retour vers l'écran précédent quand il y en a un.
 * (Poser headerLeft remplace le bouton retour natif : on le redessine.)
 */
function HeaderLeftHome() {
  const router = useRouter();
  const navigation = useNavigation();
  const canGoBack = navigation.canGoBack();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <HomeLogoButton size={24} />
      {canGoBack ? (
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          accessibilityLabel="Retour"
          style={{ paddingHorizontal: 4, paddingVertical: 2 }}
        >
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: "600" }}>
            ‹ Retour
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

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
            /* Logo d'accueil en haut à gauche de tous les écrans de la pile */
            headerLeft: () => <HeaderLeftHome />,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="post/[id]" options={{ title: "Publication" }} />
          <Stack.Screen name="profile/[handle]" options={{ title: "" }} />
          <Stack.Screen name="studio/post/[id]" options={{ title: "Éditer un post" }} />
          <Stack.Screen name="studio/account/[id]" options={{ title: "Compte" }} />
          <Stack.Screen
            name="studio/investigation/[id]"
            options={{ title: "Éditer une enquête" }}
          />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
