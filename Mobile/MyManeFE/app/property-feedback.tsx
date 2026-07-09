import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  ClientReaction,
  ReadyToProceed,
  getVisitWorkflow,
  savePropertyFeedback,
  setPropertyIndex,
} from "./_store";

const COLORS = {
  background: "#F7F9FC",
  navy: "#102A56",
  blue: "#1E5FBF",
  orange: "#FF6B0B",
  white: "#FFFFFF",
  muted: "#687994",
  border: "#E4E9F1",
  success: "#16A34A",
  text: "#1A1A2E",
};

/* ───────── DUMMY PROPERTIES DATA ───────── */

interface PropertyInfo {
  name: string;
  type: string;
  price: string;
  location: string;
  priority?: string;
}

const VISIT_PROPERTIES: Record<string, PropertyInfo[]> = {
  "VIS-2026-1042": [
    { name: "Skyline Heights", type: "2 BHK Apartment", price: "₹68 Lakh", location: "Tilakwadi, Belagavi", priority: "Recommended" },
    { name: "Orchid Residency", type: "3 BHK Apartment", price: "₹92 Lakh", location: "Hindwadi, Belagavi" },
    { name: "Greenview Homes", type: "2 BHK Apartment", price: "₹74 Lakh", location: "Shahapur, Belagavi" },
  ],
  "VIS-2026-1043": [
    { name: "Lakeview Apartments", type: "2 BHK Apartment", price: "₹59 Lakh", location: "Sadashiv Nagar, Belagavi", priority: "Recommended" },
    { name: "Palm Grove Residency", type: "2 BHK Apartment", price: "₹63 Lakh", location: "Hindwadi, Belagavi" },
  ],
  "VIS-2026-1044": [
    { name: "Greenview Homes", type: "1 BHK Apartment", price: "₹42 Lakh", location: "Shahapur, Belagavi", priority: "Recommended" },
  ],
};

const REACTION_OPTIONS: { label: ClientReaction; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { label: "Interested", icon: "happy-outline", color: COLORS.success },
  { label: "Maybe", icon: "hand-left-outline", color: COLORS.orange },
  { label: "Not Interested", icon: "sad-outline", color: "#C62828" },
];

const READY_OPTIONS: { label: ReadyToProceed; color: string }[] = [
  { label: "Yes", color: COLORS.success },
  { label: "Undecided", color: COLORS.orange },
  { label: "No", color: "#C62828" },
];

/* ───────── SCREEN ───────── */

export default function PropertyFeedbackScreen() {
  const params = useLocalSearchParams<{ visitId: string; propertyIndex: string }>();
  const visitId = params.visitId;
  const propertyIdx = parseInt(params.propertyIndex || "0", 10);

  const properties = VISIT_PROPERTIES[visitId] || [];
  const property = properties[propertyIdx];
  const total = properties.length;
  const isLast = propertyIdx >= total - 1;

  const workflow = getVisitWorkflow(visitId);
  const existing = workflow.propertyFeedbacks.find((p) => p.propertyName === property?.name);

  const [reaction, setReaction] = useState<ClientReaction | null>(existing?.reaction || null);
  const [positiveFeedback, setPositiveFeedback] = useState(existing?.positiveFeedback || "");
  const [objections, setObjections] = useState(existing?.objections || "");
  const [readyToProceed, setReadyToProceed] = useState<ReadyToProceed | null>(existing?.readyToProceed || null);

  if (!property) {
    /* No more properties — go to outcome */
    router.replace(`/outcome-report?visitId=${visitId}`);
    return null;
  }

  const handleSaveAndNext = () => {
    if (!reaction) {
      Alert.alert("Required", "Please select the client's reaction to this property.");
      return;
    }
    if (!readyToProceed) {
      Alert.alert("Required", "Please indicate if the client is ready to proceed.");
      return;
    }

    savePropertyFeedback(visitId, {
      propertyName: property.name,
      reaction,
      positiveFeedback,
      objections,
      readyToProceed,
    });

    if (isLast) {
      router.replace(`/outcome-report?visitId=${visitId}`);
    } else {
      setPropertyIndex(visitId, propertyIdx + 1);
      router.replace(`/property-feedback?visitId=${visitId}&propertyIndex=${propertyIdx + 1}`);
    }
  };

  return (
    <SafeAreaView style={ss.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={ss.root}>
        {/* ═══ HEADER ═══ */}
        <View style={ss.header}>
          <Pressable
            style={({ pressed }) => [ss.backBtn, pressed && { opacity: 0.8 }]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
          </Pressable>
          <View style={ss.headerCenter}>
            <Text style={ss.headerTitle}>Property Feedback</Text>
            <Text style={ss.headerSub}>
              {propertyIdx + 1} of {total}
            </Text>
          </View>
          <View style={ss.backBtn} />
        </View>

        <ScrollView
          style={ss.scroll}
          contentContainerStyle={ss.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ═══ PROPERTY DETAILS ═══ */}
          <View style={ss.propertyCard}>
            <View style={ss.propNameRow}>
              <Text style={ss.propName}>{property.name}</Text>
              {property.priority ? (
                <View style={ss.recommendedBadge}>
                  <Text style={ss.recommendedText}>{property.priority}</Text>
                </View>
              ) : null}
            </View>
            <Text style={ss.propType}>{property.type}</Text>
            <Text style={ss.propPrice}>{property.price}</Text>
            <View style={ss.propLocRow}>
              <Ionicons name="location-outline" size={12} color={COLORS.muted} />
              <Text style={ss.propLoc}>{property.location}</Text>
            </View>
          </View>

          {/* ═══ CLIENT REACTION ═══ */}
          <Text style={ss.fieldLabel}>Client reaction</Text>
          <View style={ss.optionRow}>
            {REACTION_OPTIONS.map((opt) => {
              const active = reaction === opt.label;
              return (
                <Pressable
                  key={opt.label}
                  style={({ pressed }) => [
                    ss.optionBtn,
                    active && { backgroundColor: opt.color + "15", borderColor: opt.color },
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={() => setReaction(opt.label)}
                >
                  <Ionicons name={opt.icon} size={22} color={active ? opt.color : COLORS.muted} />
                  <Text style={[ss.optionLabel, active && { color: opt.color, fontWeight: "700" }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* ═══ POSITIVE FEEDBACK ═══ */}
          <Text style={ss.fieldLabel}>Positive feedback</Text>
          <TextInput
            style={ss.textArea}
            placeholder="What did the client like about this property?"
            placeholderTextColor={COLORS.muted}
            value={positiveFeedback}
            onChangeText={setPositiveFeedback}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          {/* ═══ OBJECTIONS ═══ */}
          <Text style={ss.fieldLabel}>Objections / concerns</Text>
          <TextInput
            style={ss.textArea}
            placeholder="Any concerns or objections raised?"
            placeholderTextColor={COLORS.muted}
            value={objections}
            onChangeText={setObjections}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          {/* ═══ READY TO PROCEED ═══ */}
          <Text style={ss.fieldLabel}>Ready to proceed</Text>
          <View style={ss.optionRow}>
            {READY_OPTIONS.map((opt) => {
              const active = readyToProceed === opt.label;
              return (
                <Pressable
                  key={opt.label}
                  style={({ pressed }) => [
                    ss.optionBtn,
                    active && { backgroundColor: opt.color + "15", borderColor: opt.color },
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={() => setReadyToProceed(opt.label)}
                >
                  <Text style={[ss.optionLabel, active && { color: opt.color, fontWeight: "700" }]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>

        {/* ═══ STICKY CTA ═══ */}
        <View style={ss.stickyCta}>
          <Pressable
            style={({ pressed }) => [
              ss.nextBtn,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
            onPress={handleSaveAndNext}
          >
            <Text style={ss.nextBtnText}>
              {isLast ? "Finish Visit" : "Next Property"}
            </Text>
            <Ionicons
              name={isLast ? "checkmark-circle-outline" : "arrow-forward"}
              size={20}
              color={COLORS.white}
            />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

/* ───────── STYLES ───────── */

const ss = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  root: { flex: 1 },

  /* HEADER */

  header: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 20,
    paddingTop: 12, paddingBottom: 14,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: COLORS.white,
    borderWidth: 1, borderColor: COLORS.border,
    justifyContent: "center", alignItems: "center",
  },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.text },
  headerSub: { fontSize: 11, color: COLORS.muted, marginTop: 1 },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 4 },

  /* PROPERTY CARD */

  propertyCard: {
    backgroundColor: COLORS.navy, borderRadius: 16, padding: 18, marginBottom: 18,

    shadowColor: "#102A56",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 3,
  },
  propNameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  propName: { fontSize: 18, fontWeight: "700", color: COLORS.white },
  recommendedBadge: {
    backgroundColor: "#FF6B0B30", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2,
  },
  recommendedText: { fontSize: 9, fontWeight: "700", color: COLORS.orange },
  propType: { fontSize: 13, color: "#94A3B8", marginBottom: 2 },
  propPrice: { fontSize: 18, fontWeight: "800", color: COLORS.white, marginBottom: 6 },
  propLocRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  propLoc: { fontSize: 12, color: "#94A3B8" },

  /* FIELDS */

  fieldLabel: {
    fontSize: 13, fontWeight: "700", color: COLORS.text, marginBottom: 8, marginTop: 14,
  },

  /* OPTION BUTTONS */

  optionRow: {
    flexDirection: "row", gap: 8,
  },
  optionBtn: {
    flex: 1, alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1,
    borderColor: COLORS.border, paddingVertical: 14, gap: 6,
  },
  optionLabel: { fontSize: 11, fontWeight: "600", color: COLORS.text },

  /* TEXT AREA */

  textArea: {
    backgroundColor: COLORS.white, borderRadius: 12, borderWidth: 1,
    borderColor: COLORS.border, padding: 14, fontSize: 14, color: COLORS.text,
    minHeight: 80,
  },

  /* STICKY CTA */

  stickyCta: {
    paddingHorizontal: 20, paddingTop: 10, paddingBottom: 28,
    backgroundColor: COLORS.background, borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  nextBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.orange, borderRadius: 14, paddingVertical: 16, gap: 8,

    shadowColor: COLORS.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  nextBtnText: { fontSize: 16, fontWeight: "800", color: COLORS.white },
});
