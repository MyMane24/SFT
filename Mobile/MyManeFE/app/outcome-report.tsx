import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert, InputAccessoryView, Keyboard, Platform, Pressable,
  SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
} from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { Header, PressableScale } from "./_components";
import {
  OverallInterest, isReportSubmitted, getEffectiveStatus, setOutcome, VISIT_BRIEF_PROPERTIES,
  syncOutcomeToBackend,
} from "./_store";

const COLORS = color;

const INTEREST_OPTIONS: { label: OverallInterest; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { label: "High", icon: "rocket-outline", color: COLORS.success },
  { label: "Medium", icon: "trending-up-outline", color: COLORS.blue },
  { label: "Low", icon: "trending-down-outline", color: COLORS.orange },
  { label: "Not Interested", icon: "close-circle-outline", color: "#C62828" },
];

export default function OutcomeReportScreen() {
  const { visitId } = useLocalSearchParams<{ visitId: string }>();
  const [overallInterest, setOverallInterest] = useState<OverallInterest | null>(null);
  const [topChoice, setTopChoice] = useState("");
  const [specificRequirements, setSpecificRequirements] = useState("");
  const [summary, setSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const topChoices = (VISIT_BRIEF_PROPERTIES[visitId] || []).map((p) => p.name);

  React.useEffect(() => {
    console.log(`[MyMane Mobile Log] OutcomeReportScreen mount: visitId=${visitId}, reportSubmitted=${isReportSubmitted(visitId)}, effectiveStatus=${getEffectiveStatus(visitId)}, submitting=${submitting}`);
    if (visitId && !submitting && isReportSubmitted(visitId)) {
      console.log(`[MyMane Mobile Log] OutcomeReportScreen redirecting to submitted-report for visitId=${visitId}`);
      router.replace(`/submitted-report/${visitId}`);
    }
  }, [visitId, submitting]);

  const handleSubmit = async () => {
    console.log(`[MyMane Mobile Log] handleSubmit start: visitId=${visitId}, reportSubmitted=${isReportSubmitted(visitId)}, effectiveStatus=${getEffectiveStatus(visitId)}`);
    if (submitting) return;
    if (isReportSubmitted(visitId)) {
      router.replace(`/submitted-report/${visitId}`);
      return;
    }
    Keyboard.dismiss();
    if (!overallInterest) { Alert.alert("Required", "Please rate the client's overall interest level."); return; }
    if (!summary.trim()) { Alert.alert("Required", "Please provide a brief summary of the visit outcome."); return; }
    setSubmitting(true);
    setOutcome(visitId, { overallInterest, topChoice, specificRequirements, summary: summary.trim() });
    try {
      await syncOutcomeToBackend(visitId);
      router.replace(`/submitted-report/${visitId}`);
    } catch (e: any) {
      Alert.alert("Sync Warning", `Report saved locally but could not reach CRM: ${e.message || "network error"}. Data will sync when connection restores.`);
      router.replace(`/submitted-report/${visitId}`);
    }
  };

  return (
    <SafeAreaView style={ss.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
      <View style={ss.root}>
        <View style={ss.header}>
          <PressableScale style={ss.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
          </PressableScale>
          <View style={ss.headerCenter}>
            <Text style={ss.headerTitle}>Outcome Report</Text>
            <Text style={ss.headerSub}>{visitId}</Text>
          </View>
          <View style={ss.backBtn} />
        </View>

        <ScrollView style={ss.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === "ios" ? "interactive" : undefined}>
          <Pressable onPress={Keyboard.dismiss} style={ss.scrollContent}>
            <Text style={ss.sectionTitle}>Overall interest level</Text>
            <View style={ss.interestGrid}>
              {INTEREST_OPTIONS.map((opt) => {
                const active = overallInterest === opt.label;
                return (
                  <Pressable key={opt.label} style={({ pressed }) => [ss.interestCard, active && { backgroundColor: opt.color + "12", borderColor: opt.color }, pressed && { opacity: 0.85 }]} onPress={() => setOverallInterest(opt.label)}>
                    <Ionicons name={opt.icon} size={22} color={active ? opt.color : COLORS.muted} />
                    <Text style={[ss.interestLabel, active && { color: opt.color, fontWeight: weight.bold }]}>{opt.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={ss.sectionTitle}>Top choice property</Text>
            <View style={ss.chipRow}>
              {topChoices.map((name) => {
                const active = topChoice === name;
                return (
                  <Pressable key={name} style={({ pressed }) => [ss.chip, active && ss.chipActive, pressed && { opacity: 0.85 }]} onPress={() => setTopChoice(active ? "" : name)}>
                    <Text style={[ss.chipText, active && ss.chipTextActive]}>{name}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={ss.sectionTitle}>Specific requirements</Text>
            <TextInput style={ss.textArea} placeholder="Any specific requirements the client mentioned (e.g. floor preference, parking, etc.)" placeholderTextColor={COLORS.muted} value={specificRequirements} onChangeText={setSpecificRequirements} multiline numberOfLines={3} textAlignVertical="top" inputAccessoryViewID="doneAccessory" />

            <Text style={ss.sectionTitle}>Visit summary <Text style={ss.required}>*</Text></Text>
            <TextInput style={ss.textArea} placeholder="Summarize the visit outcome, key discussions, and next steps..." placeholderTextColor={COLORS.muted} value={summary} onChangeText={setSummary} multiline numberOfLines={4} textAlignVertical="top" inputAccessoryViewID="doneAccessory" />

            <View style={{ height: 120 }} />
          </Pressable>
        </ScrollView>

        {Platform.OS === "ios" && (
          <InputAccessoryView nativeID="doneAccessory">
            <View style={ss.accessory}>
              <Pressable onPress={Keyboard.dismiss} style={({ pressed }) => [ss.accessoryBtn, pressed && { opacity: 0.7 }]}>
                <Text style={ss.accessoryText}>Done</Text>
              </Pressable>
            </View>
          </InputAccessoryView>
        )}

        <View style={ss.stickyCta}>
          <Pressable style={({ pressed }) => [ss.submitBtn, submitting && ss.submitBtnDisabled, pressed && !submitting && { opacity: 0.9, transform: [{ scale: 0.98 }] }]} onPress={handleSubmit} disabled={submitting}>
            <Ionicons name="cloud-upload-outline" size={20} color={COLORS.white} />
            <Text style={ss.submitBtnText}>{submitting ? "Submitting..." : "Submit & Sync to CRM"}</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.pad, paddingTop: 12, paddingBottom: 14 },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, justifyContent: "center", alignItems: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: font.title, fontWeight: weight.bold, color: COLORS.text },
  headerSub: { fontSize: font.sm, color: COLORS.muted, marginTop: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: space.pad, paddingTop: 4 },
  sectionTitle: { fontSize: font.xl, fontWeight: weight.bold, color: COLORS.text, marginBottom: 10, marginTop: 18 },
  required: { color: "#C62828" },

  interestGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  interestCard: {
    width: "48%", alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.white, borderRadius: radius.xl, borderWidth: 1,
    borderColor: COLORS.border, paddingVertical: 18, gap: 8, marginBottom: 2,
    ...shadow.card,
  },
  interestLabel: { fontSize: font.md, fontWeight: weight.semibold, color: COLORS.text },

  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.md, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { fontSize: font.md, fontWeight: weight.semibold, color: COLORS.text },
  chipTextActive: { color: COLORS.white },

  textArea: {
    backgroundColor: COLORS.white, borderRadius: radius.lg, borderWidth: 1,
    borderColor: COLORS.border, padding: space.lg, fontSize: font.xl, color: COLORS.text, minHeight: 80,
  },

  accessory: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", backgroundColor: COLORS.bg, borderTopWidth: 1, borderTopColor: COLORS.border, paddingVertical: 6, paddingHorizontal: 12 },
  accessoryBtn: { paddingHorizontal: 16, paddingVertical: 6 },
  accessoryText: { fontSize: font.xxl, fontWeight: weight.bold, color: COLORS.blue },

  stickyCta: { paddingHorizontal: space.pad, paddingTop: 10, paddingBottom: 28, backgroundColor: COLORS.bg, borderTopWidth: 1, borderTopColor: COLORS.border },
  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.navy, borderRadius: radius.xl, paddingVertical: 16, gap: 8,
    ...shadow.navy,
  },
  submitBtnText: { fontSize: 16, fontWeight: weight.extrabold, color: COLORS.white },
  submitBtnDisabled: { opacity: 0.6 },
});
