import React from "react";
import { Tabs } from "expo-router";
import { ColorValue, Text } from "react-native";
import { colors } from "../../src/theme";

function TabIcon({
  label,
  focused,
  color,
}: {
  label: string;
  focused: boolean;
  color: ColorValue;
}) {
  return (
    <Text style={{ fontSize: 20, lineHeight: 24, color, opacity: focused ? 1 : 0.75 }}>
      {label}
    </Text>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.bg,
          borderTopColor: colors.border,
          height: 62,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarShowLabel: true,
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Accueil",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon label="⌂" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="evidence"
        options={{
          title: "Preuves",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon label="⚑" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon label="◉" focused={focused} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="studio"
        options={{
          title: "Studio",
          tabBarIcon: ({ focused, color }) => (
            <TabIcon label="✎" focused={focused} color={color} />
          ),
        }}
      />
      {/* Écrans hors barre d'onglets : la barre reste visible pendant la lecture */}
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="investigation/[id]" options={{ href: null }} />
    </Tabs>
  );
}
