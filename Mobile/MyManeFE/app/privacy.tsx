import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { color, font, radius, space, weight } from "./_design";
import { Card, Header, ScreenShell, SectionTitle } from "./_components";

const SECTIONS = [
  { icon: "lock-closed-outline" as const, title: "Data Encryption", desc: "All data transmitted between the app and CRM servers is encrypted using industry-standard TLS 1.3 protocols. Your visit data and client information are stored securely." },
  { icon: "eye-off-outline" as const, title: "Privacy by Design", desc: "The app only collects data necessary for field operations. No location tracking occurs outside active visit hours. Client contact details are never shared with third parties." },
  { icon: "shield-checkmark-outline" as const, title: "Account Security", desc: "Each field executive has a unique login. Session tokens expire after 24 hours. Biometric authentication is planned for a future release." },
  { icon: "document-text-outline" as const, title: "Data Retention", desc: "Visit records are retained for 90 days for active executives and 365 days for management review. You can request data deletion by contacting your ops manager." },
];

export default function PrivacyScreen() {
  return (
    <ScreenShell scroll={false} bottom={null}>
      <Header title="Privacy & Security" back />
      <ScrollView contentContainerStyle={ss.scroll}>
        <Card style={ss.banner}>
          <Ionicons name="shield-checkmark" size={32} color={color.success} />
          <Text style={ss.bannerTitle}>Your data is protected</Text>
          <Text style={ss.bannerDesc}>We follow strict security practices to keep your field data safe.</Text>
        </Card>
        {SECTIONS.map((s, i) => (
          <Card key={i} style={ss.section}>
            <View style={ss.sectionIcon}>
              <Ionicons name={s.icon} size={22} color={color.navy} />
            </View>
            <Text style={ss.sectionTitle}>{s.title}</Text>
            <Text style={ss.sectionDesc}>{s.desc}</Text>
          </Card>
        ))}
      </ScrollView>
    </ScreenShell>
  );
}

const ss = StyleSheet.create({
  scroll: { paddingHorizontal: space.pad, paddingTop: 8 },
  banner: { alignItems: "center", backgroundColor: color.successBg, borderColor: color.successBorder, padding: 24, marginBottom: 18, gap: 8 },
  bannerTitle: { fontSize: font.title, fontWeight: weight.bold, color: color.text },
  bannerDesc: { fontSize: font.lg, color: color.muted, textAlign: "center", lineHeight: 19 },
  section: { padding: 16, marginBottom: 12 },
  sectionIcon: {
    width: 40, height: 40, borderRadius: radius.md, backgroundColor: color.iconWrap,
    justifyContent: "center", alignItems: "center", marginBottom: 10,
  },
  sectionTitle: { fontSize: font.xxl, fontWeight: weight.bold, color: color.text, marginBottom: 6 },
  sectionDesc: { fontSize: font.lg, color: color.muted, lineHeight: 19 },
});
