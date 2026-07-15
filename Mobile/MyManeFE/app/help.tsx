import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { color, font, radius, space, weight } from "./_design";
import { Card, Header, PressableScale, ScreenShell, SectionTitle } from "./_components";

const FAQS = [
  { q: "How do I start a visit?", a: 'Go to Visit Details and tap "Start Visit". Complete the walkthrough for each property and record client feedback.' },
  { q: "What if the client doesn't show up?", a: 'Mark the visit as "No Show" in the feedback section or contact your ops manager for guidance.' },
  { q: "How is the outcome report used?", a: "The outcome report syncs with the CRM and helps the sales team follow up with interested clients." },
  { q: "Can I work offline?", a: "Offline mode is coming soon. For now, ensure you have an active internet connection during visits." },
];

export default function HelpScreen() {
  return (
    <ScreenShell scroll={false} bottom={null}>
      <Header title="Help & Support" back />
      <ScrollView contentContainerStyle={ss.scroll}>
        <Card style={ss.supportCard}>
          <Ionicons name="mail-outline" size={20} color={color.navy} />
          <Text style={ss.supportText}>support@mymane.com</Text>
          <PressableScale style={ss.copyBtn} onPress={() => Linking.openURL("mailto:support@mymane.com")}>
            <Text style={ss.copyBtnText}>Contact</Text>
          </PressableScale>
        </Card>
        <SectionTitle>Frequently Asked Questions</SectionTitle>
        {FAQS.map((faq, i) => (
          <Card key={i} style={ss.faqCard}>
            <Text style={ss.faqQ}>{faq.q}</Text>
            <Text style={ss.faqA}>{faq.a}</Text>
          </Card>
        ))}
      </ScrollView>
    </ScreenShell>
  );
}

const ss = StyleSheet.create({
  scroll: { paddingHorizontal: space.pad, paddingTop: 8 },
  supportCard: { flexDirection: "row", alignItems: "center", padding: 16, marginBottom: 18, gap: 10 },
  supportText: { flex: 1, fontSize: font.xl, fontWeight: weight.semibold, color: color.text },
  copyBtn: { backgroundColor: color.navy, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 7 },
  copyBtnText: { fontSize: font.md, fontWeight: weight.bold, color: color.white },
  faqCard: { padding: space.lg, marginBottom: 10 },
  faqQ: { fontSize: font.lg, fontWeight: weight.bold, color: color.text, marginBottom: 6 },
  faqA: { fontSize: font.md, color: color.muted, lineHeight: 18 },
});
