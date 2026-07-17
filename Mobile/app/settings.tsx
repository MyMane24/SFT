import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { color, font, radius, space, weight } from "./_design";
import { Header, PressableScale, ScreenShell } from "./_components";

const SETTINGS_ROWS = [
  { icon: "notifications-outline" as const, label: "Notifications", desc: "Push alerts for visit updates" },
  { icon: "globe-outline" as const, label: "Language", desc: "English (India)" },
  { icon: "moon-outline" as const, label: "Dark Mode", desc: "Coming soon" },
  { icon: "refresh-outline" as const, label: "Sync Frequency", desc: "Real-time" },
  { icon: "cloud-outline" as const, label: "Offline Data", desc: "Last synced today" },
];

export default function SettingsScreen() {
  return (
    <ScreenShell scroll={false} bottom={null}>
      <Header title="Settings" back />
      <ScrollView contentContainerStyle={ss.scroll}>
        {SETTINGS_ROWS.map((item, i) => (
          <PressableScale key={i} style={ss.row} onPress={() => Alert.alert(item.label, `"${item.desc}" setting coming soon.`)}>
            <View style={ss.rowIcon}>
              <Ionicons name={item.icon} size={20} color={color.navy} />
            </View>
            <View style={ss.rowContent}>
              <Text style={ss.rowLabel}>{item.label}</Text>
              <Text style={ss.rowDesc}>{item.desc}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={color.muted} />
          </PressableScale>
        ))}
      </ScrollView>
    </ScreenShell>
  );
}

const ss = StyleSheet.create({
  scroll: { paddingHorizontal: space.pad, paddingTop: 8 },
  row: {
    flexDirection: "row", alignItems: "center", backgroundColor: color.white,
    borderRadius: radius.xl, borderWidth: 1, borderColor: color.border, padding: space.lg, marginBottom: 10,
  },
  rowIcon: {
    width: 36, height: 36, borderRadius: radius.md, backgroundColor: color.iconWrap,
    justifyContent: "center", alignItems: "center", marginRight: 12,
  },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: font.xl, fontWeight: weight.bold, color: color.text },
  rowDesc: { fontSize: font.sm, color: color.muted, marginTop: 1 },
});
