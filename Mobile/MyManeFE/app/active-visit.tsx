import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Image, InputAccessoryView, Keyboard, KeyboardAvoidingView, Linking,
  Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, View,
} from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { PressableScale } from "./_components";
import {
  ClientReaction, ReadyToProceed, getVisitWorkflow, savePropertyFeedback,
  setPropertyIndex, addWalkthroughActivity, addFeedbackActivity, getEffectiveStatus,
  VISIT_PROPERTIES, CLIENT_DETAILS, addVisitEvidence, removeVisitEvidence, getPropertyEvidence,
} from "./_store";
import type { PropertyInfo, VisitEvidence } from "./_store";

const COLORS = color;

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

function EvidenceThumbnail({ item, onRemove }: { item: VisitEvidence; onRemove: () => void }) {
  return (
    <View style={ss.evidenceThumb}>
      <Image source={{ uri: item.localUri }} style={ss.evidenceThumbImage} />
      <PressableScale style={ss.evidenceRemoveBtn} onPress={onRemove}>
        <Ionicons name="close-circle" size={20} color={COLORS.error} />
      </PressableScale>
    </View>
  );
}

export default function ActiveVisitScreen() {
  const params = useLocalSearchParams<{ visitId: string; propertyIndex?: string }>();
  const visitId = params.visitId;
  const propertyIdx = parseInt(params.propertyIndex || "0", 10);
  const scrollRef = useRef<ScrollView>(null);
  const fieldY = useRef<Record<string, number>>({});

  const properties = VISIT_PROPERTIES[visitId] || [];
  const property = properties[propertyIdx];
  const total = properties.length;
  const isLast = propertyIdx >= total - 1;
  const client = CLIENT_DETAILS[visitId];

  const workflow = getVisitWorkflow(visitId);
  const existing = workflow.propertyFeedbacks.find((p) => p.propertyName === property?.name);
  const propertyEvidence = getPropertyEvidence(visitId, property?.name);

  const [walkthroughDone, setWalkthroughDone] = useState(!!existing);
  const [reaction, setReaction] = useState<ClientReaction | null>(existing?.reaction || null);
  const [positiveFeedback, setPositiveFeedback] = useState(existing?.positiveFeedback || "");
  const [objections, setObjections] = useState(existing?.objections || "");
  const [readyToProceed, setReadyToProceed] = useState<ReadyToProceed | null>(existing?.readyToProceed || null);
  const [notes, setNotes] = useState("");

  if (!property) {
    router.replace(`/outcome-report?visitId=${visitId}`);
    return null;
  }

  const handleCapturePropertyPhoto = async () => {
    const { status } = await ImagePicker.getCameraPermissionsAsync();
    if (status !== "granted") {
      const result = await ImagePicker.requestCameraPermissionsAsync();
      if (!result.granted) {
        Alert.alert("Permission Required", "Camera access is needed to capture property photos.");
        return;
      }
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        allowsEditing: true,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        addVisitEvidence({
          visitId,
          propertyId: property.name,
          type: "property",
          localUri: result.assets[0].uri,
          capturedAt: new Date().toISOString(),
          syncStatus: "pending",
        });
      }
    } catch {
      Alert.alert("Camera Error", "Unable to open camera.");
    }
  };

  const handleRemoveEvidence = (evidenceId: string) => {
    Alert.alert("Remove Photo", "Remove this property photo?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeVisitEvidence(evidenceId) },
    ]);
  };

  const handleCompleteWalkthrough = () => {
    setWalkthroughDone(true);
    addWalkthroughActivity(visitId, property.name);
  };

  const handleSaveAndNext = () => {
    Keyboard.dismiss();
    if (!reaction) { Alert.alert("Required", "Please select the client's reaction to this property."); return; }
    if (!readyToProceed) { Alert.alert("Required", "Please indicate if the client is ready to proceed."); return; }

    savePropertyFeedback(visitId, {
      propertyName: property.name, reaction, positiveFeedback, objections, readyToProceed,
    });
    addFeedbackActivity(visitId, property.name);

    if (isLast) {
      router.replace(`/outcome-report?visitId=${visitId}`);
    } else {
      setPropertyIndex(visitId, propertyIdx + 1);
      router.replace(`/active-visit?visitId=${visitId}&propertyIndex=${propertyIdx + 1}`);
    }
  };

  const scrollToField = (name: string) => {
    setTimeout(() => {
      const y = fieldY.current[name];
      if (y !== undefined && scrollRef.current) {
        scrollRef.current.scrollTo({ y: Math.max(0, y - 160), animated: true });
      }
    }, 300);
  };

  const progressPercent = ((propertyIdx + 1) / total) * 100;

  return (
    <SafeAreaView style={ss.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <View style={ss.header}>
        <PressableScale style={ss.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
        </PressableScale>
        <View style={ss.headerCenter}>
          <Text style={ss.headerTitle}>Active Visit</Text>
          <Text style={ss.headerSub}>{client?.name}</Text>
        </View>
        <View style={ss.backBtn} />
      </View>

      <KeyboardAvoidingView style={ss.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={ss.root}>
          <ScrollView
            ref={scrollRef}
            style={ss.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          >
            <Pressable onPress={Keyboard.dismiss}>
              {/* ═══ PROGRESS ═══ */}
              <View style={ss.progressSection}>
                <View style={ss.progressTopRow}>
                  <Text style={ss.progressLabel}>Property {propertyIdx + 1} of {total}</Text>
                  <Text style={ss.progressPct}>{Math.round(progressPercent)}%</Text>
                </View>
                <View style={ss.progressBarBg}>
                  <View style={[ss.progressBarFill, { width: `${progressPercent}%` as any }]} />
                </View>
              </View>

              {/* ═══ PROPERTY CARD ═══ */}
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
                <View style={ss.propMeta}>
                  {property.size ? (
                    <View style={ss.propMetaItem}>
                      <Ionicons name="resize-outline" size={13} color="#94A3B8" />
                      <Text style={ss.propMetaText}>{property.size}</Text>
                    </View>
                  ) : null}
                  {property.floor ? (
                    <View style={ss.propMetaItem}>
                      <Ionicons name="layers-outline" size={13} color="#94A3B8" />
                      <Text style={ss.propMetaText}>{property.floor} Floor</Text>
                    </View>
                  ) : null}
                </View>
                <View style={ss.propLocRow}>
                  <Ionicons name="location-outline" size={13} color="#94A3B8" />
                  <Text style={ss.propLoc}>{property.location}</Text>
                </View>
              </View>

              {/* ═══ MAPS ═══ */}
              <View style={ss.actionRow}>
                <PressableScale style={ss.actionBtn} onPress={() => Linking.openURL(`maps://0://q=${encodeURIComponent(property.location)}`)}>
                  <View style={ss.actionBtnIcon}>
                    <Ionicons name="navigate-outline" size={18} color={COLORS.navy} />
                  </View>
                  <Text style={ss.actionBtnLabel}>Open Maps</Text>
                </PressableScale>
              </View>

              {!walkthroughDone ? (
                /* ═══ WALKTHROUGH ═══ */
                <View style={ss.phaseCard}>
                  <Ionicons name="walk-outline" size={32} color={COLORS.orange} />
                  <Text style={ss.phaseTitle}>Property Walkthrough</Text>
                  <Text style={ss.phaseSub}>Guide the client through {property.name} and show the {property.type.toLowerCase()}.</Text>
                  <PressableScale style={ss.walkthroughBtn} onPress={handleCompleteWalkthrough}>
                    <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} />
                    <Text style={ss.walkthroughBtnText}>Complete Walkthrough</Text>
                  </PressableScale>
                </View>
              ) : (
                /* ═══ FEEDBACK ═══ */
                <>
                  <View style={ss.feedbackHeader}>
                    <Ionicons name="chatbubbles-outline" size={18} color={COLORS.navy} />
                    <Text style={ss.feedbackTitle}>Client Feedback</Text>
                  </View>

                  {/* ═══ PROPERTY PHOTOS ═══ */}
                  <View style={ss.evidenceSection}>
                    <Text style={ss.fieldLabel}>Property Photos</Text>
                    <View style={ss.evidenceRow}>
                      {propertyEvidence.map((ev) => (
                        <EvidenceThumbnail key={ev.id} item={ev} onRemove={() => handleRemoveEvidence(ev.id)} />
                      ))}
                      <PressableScale style={ss.addPhotoBtn} onPress={handleCapturePropertyPhoto}>
                        <Ionicons name="camera-outline" size={22} color={COLORS.muted} />
                      </PressableScale>
                    </View>
                  </View>

                  <Text style={ss.fieldLabel}>Client reaction</Text>
                  <View style={ss.optionRow}>
                    {REACTION_OPTIONS.map((opt) => {
                      const active = reaction === opt.label;
                      return (
                        <Pressable key={opt.label} style={({ pressed }) => [ss.optionBtn, active && { backgroundColor: opt.color + "15", borderColor: opt.color }, pressed && { opacity: 0.85 }]} onPress={() => setReaction(opt.label)}>
                          <Ionicons name={opt.icon} size={20} color={active ? opt.color : COLORS.muted} />
                          <Text style={[ss.optionLabel, active && { color: opt.color, fontWeight: weight.bold }]}>{opt.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text style={ss.fieldLabel}>What did the client like?</Text>
                  <View onLayout={(e) => { fieldY.current.positiveFeedback = e.nativeEvent.layout.y; }}>
                    <TextInput style={ss.textArea} placeholder="Positive feedback, features they appreciated..." placeholderTextColor={COLORS.muted} value={positiveFeedback} onChangeText={setPositiveFeedback} multiline numberOfLines={2} textAlignVertical="top" inputAccessoryViewID="activeDoneAccessory" onFocus={() => scrollToField("positiveFeedback")} />
                  </View>

                  <Text style={ss.fieldLabel}>Objections / concerns</Text>
                  <View onLayout={(e) => { fieldY.current.objections = e.nativeEvent.layout.y; }}>
                    <TextInput style={ss.textArea} placeholder="Any concerns, pricing issues, or dealbreakers..." placeholderTextColor={COLORS.muted} value={objections} onChangeText={setObjections} multiline numberOfLines={2} textAlignVertical="top" inputAccessoryViewID="activeDoneAccessory" onFocus={() => scrollToField("objections")} />
                  </View>

                  <Text style={ss.fieldLabel}>Ready to proceed</Text>
                  <View style={ss.optionRow}>
                    {READY_OPTIONS.map((opt) => {
                      const active = readyToProceed === opt.label;
                      return (
                        <Pressable key={opt.label} style={({ pressed }) => [ss.optionBtn, active && { backgroundColor: opt.color + "15", borderColor: opt.color }, pressed && { opacity: 0.85 }]} onPress={() => setReadyToProceed(opt.label)}>
                          <Text style={[ss.optionLabel, active && { color: opt.color, fontWeight: weight.bold }]}>{opt.label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text style={ss.fieldLabel}>Notes</Text>
                  <View onLayout={(e) => { fieldY.current.notes = e.nativeEvent.layout.y; }}>
                    <TextInput style={ss.textArea} placeholder="Additional notes or observations..." placeholderTextColor={COLORS.muted} value={notes} onChangeText={setNotes} multiline numberOfLines={2} textAlignVertical="top" inputAccessoryViewID="activeDoneAccessory" onFocus={() => scrollToField("notes")} />
                  </View>
                </>
              )}

              <View style={{ height: 120 }} />
            </Pressable>
          </ScrollView>

          {/* ═══ STICKY CTA ═══ */}
          {walkthroughDone ? (
            <View style={ss.stickyCta}>
              <PressableScale style={ss.nextBtn} onPress={handleSaveAndNext}>
                <Text style={ss.nextBtnText}>{isLast ? "Finish & Submit Report" : "Save & Next Property"}</Text>
                <Ionicons name={isLast ? "checkmark-circle-outline" : "arrow-forward"} size={20} color={COLORS.white} />
              </PressableScale>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      {Platform.OS === "ios" && (
        <InputAccessoryView nativeID="activeDoneAccessory">
          <View style={ss.accessory}>
            <Pressable onPress={Keyboard.dismiss} style={({ pressed }) => [ss.accessoryBtn, pressed && { opacity: 0.7 }]}>
              <Text style={ss.accessoryText}>Done</Text>
            </Pressable>
          </View>
        </InputAccessoryView>
      )}
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  root: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.pad, paddingTop: 12, paddingBottom: 14 },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, justifyContent: "center", alignItems: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: font.title, fontWeight: weight.bold, color: COLORS.text },
  headerSub: { fontSize: font.sm, color: COLORS.muted, marginTop: 1 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: space.pad, paddingTop: 4 },

  progressSection: { marginBottom: 16, paddingHorizontal: space.pad },
  progressTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  progressLabel: { fontSize: font.lg, fontWeight: weight.semibold, color: COLORS.text },
  progressPct: { fontSize: font.md, fontWeight: weight.bold, color: COLORS.blue },
  progressBarBg: { height: 6, backgroundColor: "#E4E9F1", borderRadius: 3, overflow: "hidden" },
  progressBarFill: { height: 6, backgroundColor: COLORS.blue, borderRadius: 3 },

  propertyCard: {
    backgroundColor: COLORS.navy, borderRadius: radius.xxl, padding: space.xl, marginBottom: 14, marginHorizontal: space.pad,
    ...shadow.navy,
  },
  propNameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  propName: { fontSize: 18, fontWeight: weight.bold, color: COLORS.white },
  recommendedBadge: { backgroundColor: "#FF6B0B30", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  recommendedText: { fontSize: font.sm, fontWeight: weight.bold, color: COLORS.orange },
  propType: { fontSize: font.lg, color: "#94A3B8", marginBottom: 2 },
  propPrice: { fontSize: 20, fontWeight: weight.extrabold, color: COLORS.white, marginBottom: 8 },
  propMeta: { flexDirection: "row", gap: 16, marginBottom: 8 },
  propMetaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  propMetaText: { fontSize: font.md, color: "#94A3B8" },
  propLocRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  propLoc: { fontSize: font.md, color: "#94A3B8" },

  actionRow: { flexDirection: "row", gap: 10, marginBottom: 16, paddingHorizontal: space.pad },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.white, borderRadius: radius.xl, borderWidth: 1, borderColor: COLORS.border,
    paddingVertical: 12, gap: 8,
  },
  actionBtnIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.iconWrap, justifyContent: "center", alignItems: "center" },
  actionBtnLabel: { fontSize: font.lg, fontWeight: weight.bold, color: COLORS.navy },

  evidenceSection: { paddingHorizontal: space.pad, marginBottom: 4 },
  evidenceRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  evidenceThumb: { width: 64, height: 64, borderRadius: radius.md, overflow: "hidden", position: "relative" },
  evidenceThumbImage: { width: 64, height: 64 },
  evidenceRemoveBtn: { position: "absolute", top: -5, right: -5 },
  addPhotoBtn: { width: 64, height: 64, borderRadius: radius.md, borderWidth: 1.5, borderColor: COLORS.border, borderStyle: "dashed", justifyContent: "center", alignItems: "center", backgroundColor: COLORS.white },

  phaseCard: {
    alignItems: "center", backgroundColor: COLORS.white, borderRadius: radius.xxl,
    borderWidth: 1, borderColor: COLORS.border, padding: 24, gap: 8, marginHorizontal: space.pad,
  },
  phaseTitle: { fontSize: font.title, fontWeight: weight.bold, color: COLORS.text },
  phaseSub: { fontSize: font.lg, color: COLORS.muted, textAlign: "center", lineHeight: 19, marginBottom: 4 },
  walkthroughBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.orange, borderRadius: radius.xl, paddingVertical: 14,
    paddingHorizontal: 24, gap: 8, marginTop: 8, width: "100%",
    ...shadow.orange,
  },
  walkthroughBtnText: { fontSize: font.xl, fontWeight: weight.extrabold, color: COLORS.white },

  feedbackHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6, marginTop: 4, paddingHorizontal: space.pad },
  feedbackTitle: { fontSize: font.xxl, fontWeight: weight.bold, color: COLORS.text },

  fieldLabel: { fontSize: font.lg, fontWeight: weight.bold, color: COLORS.text, marginBottom: 8, marginTop: 14, paddingHorizontal: space.pad },
  optionRow: { flexDirection: "row", gap: 8, paddingHorizontal: space.pad },
  optionBtn: {
    flex: 1, alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.white, borderRadius: radius.lg, borderWidth: 1,
    borderColor: COLORS.border, paddingVertical: 12, gap: 4,
  },
  optionLabel: { fontSize: font.sm, fontWeight: weight.semibold, color: COLORS.text },
  textArea: {
    backgroundColor: COLORS.white, borderRadius: radius.lg, borderWidth: 1,
    borderColor: COLORS.border, padding: space.lg, fontSize: font.xl, color: COLORS.text,
    minHeight: 72, marginHorizontal: space.pad,
  },

  stickyCta: { paddingHorizontal: space.pad, paddingTop: 10, paddingBottom: 28, backgroundColor: COLORS.bg, borderTopWidth: 1, borderTopColor: COLORS.border },
  nextBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.orange, borderRadius: radius.xl, paddingVertical: 16, gap: 8,
    ...shadow.orange,
  },
  nextBtnText: { fontSize: 16, fontWeight: weight.extrabold, color: COLORS.white },

  accessory: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", backgroundColor: COLORS.bg, borderTopWidth: 1, borderTopColor: COLORS.border, paddingVertical: 6, paddingHorizontal: 12 },
  accessoryBtn: { paddingHorizontal: 16, paddingVertical: 6 },
  accessoryText: { fontSize: font.xxl, fontWeight: weight.bold, color: COLORS.blue },
});
