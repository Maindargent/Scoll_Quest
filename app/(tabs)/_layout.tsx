import React from "react";
import { Tabs } from "expo-router";

/**
 * Les écrans du groupe (tabs) gardent leur navigateur d'onglets pour la
 * navigation interne, mais leur barre est masquée : la barre visible est
 * BottomNav, posée une seule fois dans le layout racine, sous le Stack.
 * Elle reste ainsi à la même place sur TOUS les écrans (onglets et pages
 * empilées).
 */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={() => null}>
      <Tabs.Screen name="index" options={{ title: "Accueil" }} />
      <Tabs.Screen name="evidence" options={{ title: "Preuves" }} />
      <Tabs.Screen name="profile" options={{ title: "Profil" }} />
      <Tabs.Screen name="studio" options={{ title: "Studio" }} />
      {/* Écrans hors barre d'onglets */}
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="investigation/[id]" options={{ href: null }} />
    </Tabs>
  );
}
