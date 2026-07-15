import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { color, font, radius, shadow, space, weight } from "../_design";
import { Card, Header, Pill, PressableScale, ScreenShell, SectionTitle } from "../_components";
import {
  getVisitWorkflow, setReconfirmed, isReconfirmed, getEffectiveStatus,
  startVisit, CLIENT_DETAILS, VISIT_BRIEF_PROPERTIES, ALL_VISITS, subscribe,
} from "../_store";
import type { PropertyBrief } from "../_store";

function PropertyCard({ property }: { property: PropertyBrief }) {
  return (
    <View style={ss.propCard}>
      <View style={ss.propLeft}>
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
          <Ionicons name="location-outline" size={11} color={color.muted} />
          <Text style={ss.propLoc}>{property.location}</Text>
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color={color.muted} />
    </View>
  );
}

export default function VisitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [, forceUpdate] = useState(0);
  React.useEffect(() => subscribe(() => forceUpdate((n) => n + 1)), []);

  const visitMeta = ALL_VISITS.find((v) => v.id === id);
  const clientInfo = CLIENT_DETAILS[id];
  const properties = VISIT_BRIEF_PROPERTIES[id] || [];
  const workflow = getVisitWorkflow(id);

  if (!visitMeta || !clientInfo) {
    return (
      <ScreenShell>
        <View style={ss.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={color.muted} />
          <Text style={ss.errorText}>Visit not found</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={ss.backLink}>Go back</Text>
          </Pressable>
        </View>
      </ScreenShell>
    );
  }

  const effectiveStatus = getEffectiveStatus(id);
  const reconfirmed = isReconfirmed(id);
  const isCompleted = effectiveStatus === "Completed" || workflow.completedAt !== null;
  const isInProgress = effectiveStatus === "In Progress" || (workflow.propertyFeedbacks.length > 0 && !isCompleted);

  let ctaLabel = "Start Visit";
  let ctaIcon: keyof typeof Ionicons.glyphMap = "play-circle-outline";
  let ctaAction = () => { router.push(`/arrival-verification?visitId=${id}`); };

  if (effectiveStatus === "Pending Confirmation" && !reconfirmed) {
    ctaLabel = "Reconfirm Client";
    ctaIcon = "call-outline";
    ctaAction = () => { setReconfirmed(id, true); router.replace(`/visit-detail/${id}`); };
  } else if (isInProgress) {
    ctaLabel = "Continue Visit";
    ctaIcon = "arrow-forward-circle-outline";
    ctaAction = () => {
      const nextIdx = workflow.propertyIndex < properties.length ? workflow.propertyIndex : properties.length - 1;
      router.push(`/active-visit?visitId=${id}&propertyIndex=${nextIdx}`);
    };
  } else if (isCompleted) {
    ctaLabel = "View Submitted Report";
    ctaIcon = "document-text-outline";
    ctaAction = () => router.push(`/submitted-report/${id}`);
  }

  return (
    <ScreenShell
      bottom={
        <View style={ss.stickyCta}>
          <PressableScale
            style={[ss.startBtn, isCompleted && { backgroundColor: color.navy }]}
            onPress={ctaAction}
          >
            <Ionicons name={ctaIcon} size={20} color={color.white} />
            <Text style={ss.startBtnText}>{ctaLabel}</Text>
          </PressableScale>
        </View>
      }
    >
      <Header title="Visit Details" subtitle={visitMeta.id} back right />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ═══ CLIENT CARD ═══ */}
        <Card style={ss.clientCard}>
          <View style={ss.clientTopRow}>
            <Text style={ss.clientName}>{clientInfo.name}</Text>
            <View style={ss.badgeRow}>
              <Pill label={visitMeta.leadPriority} bg={visitMeta.leadPriority === "HOT" ? color.hotBg : color.warmBg} textColor={visitMeta.leadPriority === "HOT" ? color.hotText : color.warmText} />
              <Pill label={isCompleted ? "Completed" : effectiveStatus} bg={isCompleted ? color.completedBg : (effectiveStatus === "Confirmed" ? color.confirmedBg : color.pendingBg)} textColor={isCompleted ? color.completedText : (effectiveStatus === "Confirmed" ? color.confirmedText : color.pendingText)} />
            </View>
          </View>
          <View style={ss.clientDetails}>
            <View style={ss.infoRow}>
              <Ionicons name="call-outline" size={14} color={color.muted} />
              <Text style={ss.infoLabel}>Phone</Text>
              <Text style={ss.infoValue}>{clientInfo.phone}</Text>
            </View>
            <View style={ss.infoRow}>
              <Ionicons name="location-outline" size={14} color={color.muted} />
              <Text style={ss.infoLabel}>Meeting</Text>
              <Text style={ss.infoValue}>{clientInfo.meetingPoint}</Text>
            </View>
            <View style={ss.infoRow}>
              <Ionicons name="navigate-outline" size={14} color={color.muted} />
              <Text style={ss.infoLabel}>Location</Text>
              <Text style={ss.infoValue}>{clientInfo.locality}</Text>
            </View>
            <View style={ss.infoRow}>
              <Ionicons name="time-outline" size={14} color={color.muted} />
              <Text style={ss.infoLabel}>Scheduled</Text>
              <Text style={ss.infoValue}>{visitMeta.time}</Text>
            </View>
            <View style={ss.infoRow}>
              <Ionicons name="checkmark-circle" size={14} color={reconfirmed ? color.success : color.orange} />
              <Text style={ss.infoLabel}>Reconf.</Text>
              <Text style={ss.infoValue}>{reconfirmed ? "Done" : "Due"}</Text>
            </View>
          </View>
        </Card>

        {/* ═══ REQUIREMENTS ═══ */}
        <Card style={ss.reqCard}>
          <View style={ss.reqHeader}>
            <Ionicons name="clipboard-outline" size={16} color={color.navy} />
            <Text style={ss.reqTitle}>Client Requirements</Text>
          </View>
          <Text style={ss.reqLabel}>Remark:</Text>
          <Text style={ss.reqText}>{clientInfo.requirements || "No remarks provided."}</Text>
        </Card>

        {/* ═══ QUICK ACTIONS ═══ */}
        {!isCompleted ? (
          <>
            <SectionTitle>Quick actions</SectionTitle>
            <View style={ss.actionRow}>
              <PressableScale style={ss.actionBtn} onPress={() => Linking.openURL(`tel:${clientInfo.phone.replace(/\s/g, "")}`)}>
                <View style={ss.actionBtnIcon}>
                  <Ionicons name="call-outline" size={20} color={color.navy} />
                </View>
                <Text style={ss.actionBtnLabel}>Call Client</Text>
              </PressableScale>
              <PressableScale style={ss.actionBtn} onPress={() => Linking.openURL(`maps://?q=${encodeURIComponent(clientInfo.locality)}`)}>
                <View style={ss.actionBtnIcon}>
                  <Ionicons name="navigate-outline" size={20} color={color.navy} />
                </View>
                <Text style={ss.actionBtnLabel}>Open Maps</Text>
              </PressableScale>
            </View>
          </>
        ) : null}

        {/* ═══ PROPERTIES ═══ */}
        <SectionTitle>Shortlisted Properties ({properties.length})</SectionTitle>
        {properties.map((prop) => <PropertyCard key={prop.name} property={prop} />)}

        {/* ═══ ARRIVAL INFO ═══ */}
        {workflow.arrived ? (
          <Card style={ss.arrivalCard}>
            <View style={ss.arrivalHeader}>
              <Ionicons name="checkmark-circle" size={16} color={color.success} />
              <Text style={ss.arrivalTitle}>Arrival Verified</Text>
            </View>
            <Text style={ss.arrivalText}>
              Arrived at {clientInfo.meetingPoint} at {workflow.arrivedAt || "—"}
            </Text>
          </Card>
        ) : null}

        {/* ═══ FEEDBACK PROGRESS ═══ */}
        {workflow.propertyFeedbacks.length > 0 ? (
          <Card style={ss.feedbackCard}>
            <Text style={ss.feedbackTitle}>Feedback recorded</Text>
            {workflow.propertyFeedbacks.map((fb) => (
              <View key={fb.propertyName} style={ss.feedbackItem}>
                <Ionicons name="checkmark-circle" size={14} color={color.success} />
                <Text style={ss.feedbackText}>{fb.propertyName}</Text>
                <Text style={ss.feedbackReaction}>{fb.reaction}</Text>
              </View>
            ))}
          </Card>
        ) : null}

        {/* ═══ OUTCOME SUMMARY ═══ */}
        {isCompleted && workflow.outcome ? (
          <Card style={ss.outcomeCard}>
            <View style={ss.outcomeHeader}>
              <Ionicons name="document-text-outline" size={16} color={color.navy} />
              <Text style={ss.outcomeTitle}>Outcome Report</Text>
            </View>
            <Text style={ss.outcomeRow}><Text style={ss.outcomeBold}>Interest: </Text>{workflow.outcome.overallInterest}</Text>
            {workflow.outcome.topChoice ? <Text style={ss.outcomeRow}><Text style={ss.outcomeBold}>Top choice: </Text>{workflow.outcome.topChoice}</Text> : null}
            <Text style={ss.outcomeRow} numberOfLines={2}><Text style={ss.outcomeBold}>Summary: </Text>{workflow.outcome.summary}</Text>
            {workflow.completedAt ? <Text style={ss.outcomeCompleted}>Completed at {workflow.completedAt}</Text> : null}
          </Card>
        ) : null}

        <View style={{ height: 100 }} />
      </ScrollView>
    </ScreenShell>
  );
}

const ss = StyleSheet.create({
  errorContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, padding: 24 },
  errorText: { fontSize: 16, fontWeight: weight.semibold, color: color.muted },
  backLink: { fontSize: font.xl, fontWeight: weight.semibold, color: color.blue, marginTop: 8 },

  clientCard: { padding: space.xl, marginBottom: 4 },
  clientTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 },
  clientName: { fontSize: 20, fontWeight: weight.bold, color: color.text, flex: 1, marginRight: 10 },
  badgeRow: { flexDirection: "row", gap: 6, flexShrink: 0 },
  clientDetails: { gap: 10, paddingTop: 14, borderTopWidth: 1, borderTopColor: color.border },

  infoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoLabel: { fontSize: font.lg, color: color.muted, width: 72 },
  infoValue: { fontSize: font.lg, fontWeight: weight.semibold, color: color.text, flex: 1 },

  reqCard: { padding: space.lg, marginTop: 8 },
  reqHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  reqTitle: { fontSize: font.lg, fontWeight: weight.bold, color: color.navy },
  reqLabel: { fontSize: font.md, fontWeight: weight.semibold, color: color.muted, marginBottom: 4 },
  reqText: { fontSize: font.lg, color: color.text, lineHeight: 19 },

  actionRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: color.white, borderRadius: radius.xl, borderWidth: 1, borderColor: color.border,
    paddingVertical: 14, gap: 8,
  },
  actionBtnIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: color.iconWrap, justifyContent: "center", alignItems: "center" },
  actionBtnLabel: { fontSize: font.lg, fontWeight: weight.bold, color: color.navy },

  propCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: color.white,
    borderRadius: radius.xl, borderWidth: 1, borderColor: color.border,
    padding: space.lg, marginBottom: 10,
    ...shadow.card,
  },
  propLeft: { flex: 1 },
  propNameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  propName: { fontSize: font.xxl, fontWeight: weight.bold, color: color.text },
  recommendedBadge: { backgroundColor: color.hotBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  recommendedText: { fontSize: font.sm, fontWeight: weight.bold, color: color.hotText },
  propType: { fontSize: font.md, color: color.muted, marginBottom: 2 },
  propPrice: { fontSize: font.xxl, fontWeight: weight.extrabold, color: color.navy, marginBottom: 4 },
  propLocRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  propLoc: { fontSize: font.sm, color: color.muted },

  arrivalCard: { backgroundColor: "#F0F9F0", borderColor: "#C8E6C9", padding: space.lg, marginTop: 8 },
  arrivalHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 6 },
  arrivalTitle: { fontSize: font.lg, fontWeight: weight.bold, color: color.text },
  arrivalText: { fontSize: font.md, color: color.text, lineHeight: 18 },

  feedbackCard: { padding: space.lg, marginTop: 4 },
  feedbackTitle: { fontSize: font.lg, fontWeight: weight.bold, color: color.text, marginBottom: 8 },
  feedbackItem: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  feedbackText: { fontSize: font.md, color: color.text, flex: 1 },
  feedbackReaction: { fontSize: font.sm, fontWeight: weight.semibold, color: color.muted },

  outcomeCard: { backgroundColor: color.successBg, borderColor: color.successBorder, padding: space.lg, marginTop: 4 },
  outcomeHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  outcomeTitle: { fontSize: font.lg, fontWeight: weight.bold, color: color.navy },
  outcomeRow: { fontSize: font.md, color: color.text, marginBottom: 4, lineHeight: 18 },
  outcomeBold: { fontWeight: weight.bold },
  outcomeCompleted: { fontSize: font.sm, color: color.muted, marginTop: 6 },

  stickyCta: { paddingHorizontal: space.pad, paddingTop: 10, paddingBottom: 28, backgroundColor: color.bg, borderTopWidth: 1, borderTopColor: color.border },
  startBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: color.orange, borderRadius: radius.xl, paddingVertical: 16, gap: 8,
    ...shadow.orange,
  },
  startBtnText: { fontSize: 16, fontWeight: weight.extrabold, color: color.white },
});
