import React from "react";
import { Pressable, Text, View } from "react-native";
import { Stack, useNavigation, usePathname, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StoreProvider } from "../src/data/store";
import { HomeLogoButton, HOME_LOGO_SIZE } from "../src/components/HomeLogoButton";
import { BackToEvidenceButton } from "../src/components/BackToEvidenceButton";
import { BottomNav } from "../src/components/BottomNav";
import { colors } from "../src/theme";

/**
 * En-tête des écrans de la pile : le logo d'accueil, toujours en haut à
 * gauche, à la même taille et au même bord gauche, et le retour vers l'écran
 * précédent quand il y en a un.
 * (Poser headerLeft remplace le bouton retour natif : on le redessine.)
 */
function HeaderLeftHome() {
  const router = useRouter();
  const navigation = useNavigation();
  const canGoBack = navigation.canGoBack();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {/* Case de largeur fixe : le logo ne bouge jamais, même sans bouton Retour */}
      <View style={{ width: HOME_LOGO_SIZE, alignItems: "flex-start" }}>
        <HomeLogoButton />
      </View>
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

/** Côté droit des écrans de la pile : retour direct aux Preuves. */
function HeaderRightEvidence() {
  const pathname = usePathname();
  /* Le profil porte déjà son propre bouton « Éditer » à droite */
  if (pathname.startsWith("/profile")) return null;
  return <BackToEvidenceButton />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        {/* La barre de navigation est posée UNE fois ici, sous la pile :
            elle reste au même endroit sur tous les écrans, onglets compris. */}
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <View style={{ flex: 1 }}>
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.bg },
                headerTintColor: colors.text,
                headerTitleStyle: { fontWeight: "700" },
                /* Logo d'accueil en haut à gauche de tous les écrans de la pile */
                headerLeft: () => <HeaderLeftHome />,
                headerRight: () => <HeaderRightEvidence />,
                contentStyle: { backgroundColor: colors.bg },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="post/[id]" options={{ title: "Publication" }} />
              <Stack.Screen name="profile/[handle]" options={{ title: "" }} />
              <Stack.Screen name="profile/[handle]/follow" options={{ title: "" }} />
              <Stack.Screen name="studio/post/[id]" options={{ title: "Éditer un post" }} />
              <Stack.Screen name="studio/comment/[id]" options={{ title: "Commentaire" }} />
              <Stack.Screen name="studio/account/[id]" options={{ title: "Compte" }} />
              <Stack.Screen
                name="studio/investigation/[id]"
                options={{ title: "Éditer une enquête" }}
              />
            </Stack>
          </View>
          <BottomNav />
        </View>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
