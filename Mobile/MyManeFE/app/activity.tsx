import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { BottomNav, Card, EmptyState, PressableScale, ScreenShell } from "./_components";
import { type Activity, getActivities, subscribe, getEffectiveStatus, refreshActivities } from "./_store";

type ActivityFilter = "today" | "week";

const FILTERS: { key: ActivityFilter; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "today", label: "Today", icon: "today-outline" },
  { key: "week", label: "This Week", icon: "calendar-outline" },
];

const EVENT_META: Record<Activity["type"], { icon: keyof typeof Ionicons.glyphMap; color: string; label: string }> = {
  reconfirmed: { icon: "call", color: color.orange, label: "Reconfirmed" },
  visit_started: { icon: "play-circle", color: color.blue, label: "Visit Started" },
  arrival_verified: { icon: "checkmark-circle", color: "#059669", label: "Arrival Verified" },
  walkthrough: { icon: "home", color: color.navy, label: "Walkthrough" },
  feedback_saved: { icon: "chatbubble-ellipses", color: "#7C4DFF", label: "Feedback" },
  outcome_submitted: { icon: "document-text", color: "#0288D1", label: "Report Submitted" },
  visit_completed: { icon: "checkmark-done-circle", color: "#059669", label: "Completed" },
  crm_synced: { icon: "cloud-done", color: "#059669", label: "CRM Synced" },
};

function ActivityTimeline({ items }: { items: Activity[] }) {
  return (
    <View style={s.timeline}>
      {items.map((item, idx) => {
        const m = EVENT_META[item.type];
        const isLast = idx === items.length - 1;
        return (
          <View key={item.id} style={s.timelineRow}>
            <View style={s.timelineCol}>
              <View style={[s.dot, { backgroundColor: m.color + "20" }]}>
                <Ionicons name={m.icon} size={9} color={m.color} />
              </View>
              {!isLast ? <View style={s.line} /> : null}
            </View>
            <Pressable
              style={({ pressed }) => [s.eventContent, pressed && { opacity: 0.8 }]}
              onPress={() => router.push(`/visit-detail/${item.visitId}`)}
            >
              <View style={s.eventTop}>
                <Text style={s.eventType}>{m.label}</Text>
                <Text style={s.eventTime}>{item.timestamp}</Text>
              </View>
              <Text style={s.eventDesc} numberOfLines={1}>{item.description}</Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

export default function ActivityScreen() {
  const [activeFilter, setActiveFilter] = useState<ActivityFilter>("today");
  const [, forceUpdate] = useState(0);
  useEffect(() => {
    refreshActivities();
    return subscribe(() => forceUpdate((n) => n + 1));
  }, []);

  const filtered = getActivities(activeFilter);

  const groups: { visitId: string; client: string; items: Activity[] }[] = [];
  const seen = new Set<string>();
  for (const act of filtered) {
    if (!seen.has(act.visitId)) {
      seen.add(act.visitId);
      groups.push({ visitId: act.visitId, client: act.client, items: filtered.filter((a) => a.visitId === act.visitId) });
    }
  }

  return (
    <ScreenShell bottom={<BottomNav active="activity" />}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Activity</Text>
        <Text style={s.subtitle}>Field work audit trail</Text>

        <View style={s.filterRow}>
          {FILTERS.map((f) => {
            const active = activeFilter === f.key;
            return (
              <Pressable key={f.key} style={[s.filterTab, active && s.filterTabActive]} onPress={() => setActiveFilter(f.key)}>
                <Ionicons name={f.icon} size={14} color={active ? color.orange : color.slate} />
                <Text style={[s.filterTabText, active && s.filterTabTextActive]}>{f.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {groups.length > 0 ? (
          groups.map((g) => {
            const status = getEffectiveStatus(g.visitId);
            const statusColor = status === "Completed" ? "#059669" : status === "In Progress" ? color.blue : status === "Confirmed" ? "#059669" : color.orange;
            return (
              <Card key={g.visitId} style={s.groupCard}>
                <PressableScale style={s.groupHeader} onPress={() => router.push(`/visit-detail/${g.visitId}`)}>
                  <View style={[s.statusDot, { backgroundColor: statusColor + "18" }]}>
                    <View style={[s.statusDotInner, { backgroundColor: statusColor }]} />
                  </View>
                  <View style={s.groupContent}>
                    <Text style={s.groupClient}>{g.client}</Text>
                    <View style={s.groupMeta}>
                      <Text style={s.groupSummary}>{g.items.length} event{g.items.length !== 1 ? "s" : ""}</Text>
                      <View style={s.bullet} />
                      <Text style={[s.groupStatus, { color: statusColor }]}>{status}</Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
                </PressableScale>
                <ActivityTimeline items={g.items} />
              </Card>
            );
          })
        ) : (
          <EmptyState icon="pulse-outline" title="No activity yet" subtitle="Field work will appear here" />
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </ScreenShell>
  );
}

const s = StyleSheet.create({
  title: { fontSize: font.heading, fontWeight: weight.bold, color: color.text, paddingTop: 8, marginBottom: 2 },
  subtitle: { fontSize: font.lg, color: color.muted, marginBottom: 16 },

  filterRow: {
    flexDirection: "row", backgroundColor: color.white, borderRadius: radius.lg,
    padding: 4, marginBottom: 18, borderWidth: 1, borderColor: color.border,
    gap: 4,
  },
  filterTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 8, borderRadius: radius.md, gap: 5 },
  filterTabActive: { backgroundColor: color.orange + "10" },
  filterTabText: { fontSize: font.md, fontWeight: weight.semibold, color: color.slate },
  filterTabTextActive: { color: color.orange, fontWeight: weight.bold },

  groupCard: { marginBottom: 12, overflow: "hidden" },
  groupHeader: {
    flexDirection: "row", alignItems: "center", padding: 14, gap: 10,
  },
  statusDot: {
    width: 28, height: 28, borderRadius: 14,
    justifyContent: "center", alignItems: "center",
  },
  statusDotInner: { width: 10, height: 10, borderRadius: 5 },
  groupContent: { flex: 1 },
  groupClient: { fontSize: font.xxl, fontWeight: weight.bold, color: color.text },
  groupMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  groupSummary: { fontSize: font.sm, color: color.muted },
  bullet: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: "#CBD5E1", marginHorizontal: 4 },
  groupStatus: { fontSize: font.sm, fontWeight: weight.bold },

  timeline: { borderTopWidth: 1, borderTopColor: color.border, paddingVertical: 4 },
  timelineRow: { flexDirection: "row", alignItems: "flex-start", minHeight: 36 },
  timelineCol: { width: 28, alignItems: "center", paddingTop: 10 },
  dot: { width: 20, height: 20, borderRadius: 10, justifyContent: "center", alignItems: "center" },
  line: { width: 2, flex: 1, backgroundColor: color.border, minHeight: 20 },
  eventContent: { flex: 1, paddingVertical: 8, paddingRight: 14, minHeight: 36 },
  eventTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  eventType: { fontSize: font.sm, fontWeight: weight.bold, color: color.text },
  eventTime: { fontSize: font.xs, color: color.muted },
  eventDesc: { fontSize: font.sm, color: color.muted, marginTop: 1 },
});
