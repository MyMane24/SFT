import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { color, font, radius, shadow, space, weight } from "../_design";
import { Card, Header, PressableScale, ScreenShell, SectionTitle } from "../_components";
import {
  OverallInterest, getOutcomeReport, getVisitWorkflow,
  ALL_VISITS, CLIENT_DETAILS, VISIT_BRIEF_PROPERTIES, subscribe,
  getVisitEvidence,
} from "../_store";

const COLORS = color;

const INTEREST_DETAILS: Record<OverallInterest, { icon: keyof typeof Ionicons.glyphMap; color: string; desc: string }> = {
  High: { icon: "rocket-outline", color: COLORS.success, desc: "Client showed strong interest" },
  Medium: { icon: "trending-up-outline", color: COLORS.blue, desc: "Client showed moderate interest" },
  Low: { icon: "trending-down-outline", color: COLORS.orange, desc: "Client showed low interest" },
  "Not Interested": { icon: "close-circle-outline", color: "#C62828", desc: "Client not interested" },
};

export default function SubmittedReportScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [, forceUpdate] = useState(0);
  React.useEffect(() => subscribe(() => forceUpdate((n) => n + 1)), []);

  const report = getOutcomeReport(id);
  const visitMeta = ALL_VISITS.find((v) => v.id === id);
  const clientInfo = CLIENT_DETAILS[id];
  const properties = VISIT_BRIEF_PROPERTIES[id] || [];
  const wf = getVisitWorkflow(id);
  const arrivalEvidence = getVisitEvidence(id).filter((e) => e.type === "arrival");
  const propertyEvidence = getVisitEvidence(id).filter((e) => e.type === "property");

  if (!report || !visitMeta || !clientInfo) {
    return (
      <ScreenShell>
        <View style={ss.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.muted} />
          <Text style={ss.errorText}>Report not found</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={ss.backLink}>Go back</Text>
          </Pressable>
        </View>
      </ScreenShell>
    );
  }

  const interestDetail = report.overallInterest ? INTEREST_DETAILS[report.overallInterest] : null;

  return (
    <ScreenShell>
      <Header title="Submitted Report" subtitle={visitMeta.id} back />

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* ═══ SYNC BANNER ═══ */}
        <Card style={ss.syncBanner}>
          <Ionicons name="cloud-done-outline" size={18} color={COLORS.success} />
          <View style={ss.syncBannerTextWrap}>
            <Text style={ss.syncBannerTitle}>CRM Synced</Text>
            {wf.syncedAt ? <Text style={ss.syncBannerSub}>Synced at {wf.syncedAt}</Text> : null}
          </View>
          <View style={ss.syncBadge}>
            <Text style={ss.syncBadgeText}>Synced</Text>
          </View>
        </Card>

        {/* ═══ CLIENT INFO ═══ */}
        <Card style={ss.clientCard}>
          <Text style={ss.clientName}>{clientInfo.name}</Text>
          <Text style={ss.clientMeta}>{clientInfo.locality} &middot; {visitMeta.time}</Text>
          <Text style={ss.clientReq}>{clientInfo.requirements}</Text>
          {wf.arrived ? (
            <Text style={ss.arrivedAt}>Arrived at {clientInfo.meetingPoint} — {wf.arrivedAt}</Text>
          ) : null}
        </Card>

        {/* ═══ ARRIVAL PHOTO ═══ */}
        {arrivalEvidence.length > 0 ? (
          <>
            <SectionTitle>Arrival Photo</SectionTitle>
            <Card style={ss.evidenceCard}>
              {arrivalEvidence.map((ev) => (
                <Image key={ev.id} source={{ uri: ev.localUri }} style={ss.evidenceImage} />
              ))}
            </Card>
          </>
        ) : null}

        {/* ═══ INTEREST ═══ */}
        <SectionTitle>Overall interest level</SectionTitle>
        <Card style={ss.interestCard}>
          {interestDetail ? (
            <>
              <View style={[ss.interestIconWrap, { backgroundColor: interestDetail.color + "15" }]}>
                <Ionicons name={interestDetail.icon} size={28} color={interestDetail.color} />
              </View>
              <Text style={[ss.interestValue, { color: interestDetail.color }]}>{report.overallInterest}</Text>
              <Text style={ss.interestDesc}>{interestDetail.desc}</Text>
            </>
          ) : <Text style={ss.interestValue}>Not specified</Text>}
        </Card>

        {/* ═══ TOP CHOICE ═══ */}
        {report.topChoice ? (
          <>
            <SectionTitle>Top choice property</SectionTitle>
            <Card style={ss.topChoiceCard}>
              <Ionicons name="star" size={16} color={COLORS.orange} />
              <Text style={ss.topChoiceText}>{report.topChoice}</Text>
            </Card>
          </>
        ) : null}

        {/* ═══ SPECIFIC REQUIREMENTS ═══ */}
        {report.specificRequirements ? (
          <>
            <SectionTitle>Specific requirements</SectionTitle>
            <Card style={ss.textBlock}>
              <Text style={ss.textBlockContent}>{report.specificRequirements}</Text>
            </Card>
          </>
        ) : null}

        {/* ═══ SUMMARY ═══ */}
        <SectionTitle>Visit summary</SectionTitle>
        <Card style={ss.textBlock}>
          <Text style={ss.textBlockContent}>{report.summary}</Text>
        </Card>

        {/* ═══ PROPERTY PHOTOS ═══ */}
        {propertyEvidence.length > 0 ? (
          <>
            <SectionTitle>Property Photos ({propertyEvidence.length})</SectionTitle>
            <Card style={ss.evidenceCard}>
              <View style={ss.evidenceGrid}>
                {propertyEvidence.map((ev) => (
                  <Image key={ev.id} source={{ uri: ev.localUri }} style={ss.evidenceThumb} />
                ))}
              </View>
            </Card>
          </>
        ) : null}

        {/* ═══ PROPERTIES ═══ */}
        <SectionTitle>Shortlisted Properties ({properties.length})</SectionTitle>
        {properties.map((prop) => (
          <Card key={prop.name} style={ss.propCard}>
            <View style={ss.propLeft}>
              <View style={ss.propNameRow}>
                <Text style={ss.propName}>{prop.name}</Text>
                {prop.priority ? (
                  <View style={ss.recommendedBadge}><Text style={ss.recommendedText}>{prop.priority}</Text></View>
                ) : null}
              </View>
              <Text style={ss.propType}>{prop.type}</Text>
              <Text style={ss.propPrice}>{prop.price}</Text>
              <View style={ss.propLocRow}>
                <Ionicons name="location-outline" size={11} color={COLORS.muted} />
                <Text style={ss.propLoc}>{prop.location}</Text>
              </View>
            </View>
          </Card>
        ))}

        {/* ═══ SUBMISSION INFO ═══ */}
        <Card style={ss.submissionInfo}>
          <View style={ss.submissionRow}>
            <Ionicons name="time-outline" size={14} color={COLORS.muted} />
            <Text style={ss.submissionLabel}>Report submitted</Text>
            <Text style={ss.submissionValue}>{wf.submittedAt || "\u2014"}</Text>
          </View>
          <View style={ss.submissionRow}>
            <Ionicons name="cloud-done-outline" size={14} color={COLORS.muted} />
            <Text style={ss.submissionLabel}>CRM sync</Text>
            <Text style={ss.submissionValue}>{wf.syncedAt || "\u2014"}</Text>
          </View>
          <View style={ss.submissionRow}>
            <Ionicons name="checkmark-circle-outline" size={14} color={COLORS.muted} />
            <Text style={ss.submissionLabel}>Visit status</Text>
            <Text style={[ss.submissionValue, { color: COLORS.success, fontWeight: weight.bold }]}>Completed</Text>
          </View>
        </Card>

        <View style={{ height: 60 }} />
      </ScrollView>
    </ScreenShell>
  );
}

const ss = StyleSheet.create({
  errorContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, padding: 24 },
  errorText: { fontSize: 16, fontWeight: weight.semibold, color: COLORS.muted },
  backLink: { fontSize: font.xl, fontWeight: weight.semibold, color: COLORS.blue, marginTop: 8 },

  syncBanner: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.successBg, borderColor: COLORS.successBorder, padding: space.lg, gap: 10, marginBottom: 12 },
  syncBannerTextWrap: { flex: 1 },
  syncBannerTitle: { fontSize: font.xl, fontWeight: weight.bold, color: COLORS.text },
  syncBannerSub: { fontSize: font.sm, color: COLORS.muted, marginTop: 1 },
  syncBadge: { backgroundColor: COLORS.success, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  syncBadgeText: { fontSize: font.sm, fontWeight: weight.bold, color: COLORS.white },

  clientCard: { padding: space.xl, marginBottom: 4 },
  clientName: { fontSize: 20, fontWeight: weight.bold, color: COLORS.text },
  clientMeta: { fontSize: font.lg, color: COLORS.muted, marginTop: 4 },
  clientReq: { fontSize: font.lg, color: COLORS.text, marginTop: 10, lineHeight: 19 },
  arrivedAt: { fontSize: font.md, color: COLORS.success, marginTop: 8, fontWeight: weight.semibold },

  evidenceCard: { padding: space.lg, marginBottom: 4 },
  evidenceImage: { width: "100%", height: 200, borderRadius: radius.lg, backgroundColor: COLORS.border, marginBottom: 8 },
  evidenceGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  evidenceThumb: { width: 72, height: 72, borderRadius: radius.md, backgroundColor: COLORS.border },

  interestCard: { alignItems: "center", padding: 24, gap: 10 },
  interestIconWrap: { width: 56, height: 56, borderRadius: 28, justifyContent: "center", alignItems: "center" },
  interestValue: { fontSize: 22, fontWeight: weight.extrabold },
  interestDesc: { fontSize: font.lg, color: COLORS.muted, textAlign: "center" },

  topChoiceCard: { flexDirection: "row", alignItems: "center", padding: space.lg, gap: 8 },
  topChoiceText: { fontSize: font.xl, fontWeight: weight.bold, color: COLORS.text },

  textBlock: { padding: space.lg },
  textBlockContent: { fontSize: font.lg, color: COLORS.text, lineHeight: 19 },

  propCard: { padding: space.lg, marginBottom: 10 },
  propLeft: { flex: 1 },
  propNameRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  propName: { fontSize: font.xxl, fontWeight: weight.bold, color: COLORS.text },
  recommendedBadge: { backgroundColor: COLORS.hotBg, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  recommendedText: { fontSize: font.sm, fontWeight: weight.bold, color: COLORS.hotText },
  propType: { fontSize: font.md, color: COLORS.muted, marginBottom: 2 },
  propPrice: { fontSize: font.xxl, fontWeight: weight.extrabold, color: COLORS.navy, marginBottom: 4 },
  propLocRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  propLoc: { fontSize: font.sm, color: COLORS.muted },

  submissionInfo: { padding: space.lg, marginTop: 14, gap: 10 },
  submissionRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  submissionLabel: { fontSize: font.lg, color: COLORS.muted, flex: 1 },
  submissionValue: { fontSize: font.lg, fontWeight: weight.semibold, color: COLORS.text },
});
