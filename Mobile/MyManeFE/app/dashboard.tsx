import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert, Image, RefreshControl, ScrollView, StyleSheet, Text, View,
} from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { BottomNav, PressableScale, ScreenShell, Skeleton } from "./_components";
import {
  getAllVisits, getTodayStats, getEffectiveStatus, isReconfirmed,
  subscribe, getNextVisit, setReconfirmed, getPendingReconfirmations, getComputedTab,
  isLoading, getApiError, isInitialized, loadApiVisits,
} from "./_store";
import { getToken, getUser } from "./_api";
import type { Visit as SharedVisit } from "./_store";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function StatCard({ icon: IconName, value, label, accent }: { icon: string; value: string; label: string; accent: string }) {
  return (
    <View style={[s.statCard, { borderTopColor: accent, borderTopWidth: 3 }]}>
      <View style={[s.statIconWrap, { backgroundColor: accent + "12" }]}>
        <Ionicons name={IconName as any} size={18} color={accent} />
      </View>
      <Text style={s.statValue}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

function VisitCard({ visit, onPress }: { visit: SharedVisit; onPress: () => void }) {
  const effStatus = getEffectiveStatus(visit.id);
  const isPending = effStatus === "Pending Confirmation";
  const isConfirmed = effStatus === "Confirmed" || isReconfirmed(visit.id);
  const isInProgress = effStatus === "In Progress";
  const isCompleted = effStatus === "Completed";

  let statusIcon: keyof typeof Ionicons.glyphMap = "time-outline";
  let statusBg = "#F1F5F9";
  let statusColor = "#64748B";
  let statusLabel: string = effStatus;
  if (isPending) { statusIcon = "alert-circle"; statusBg = "#FEF3C7"; statusColor = "#D97706"; statusLabel = "Pending"; }
  if (isConfirmed) { statusIcon = "checkmark-circle"; statusBg = "#D1FAE5"; statusColor = "#059669"; statusLabel = "Confirmed"; }
  if (isInProgress) { statusIcon = "play-circle"; statusBg = "#E8F0FE"; statusColor = color.blue; statusLabel = "In Progress"; }
  if (isCompleted) { statusIcon = "checkmark-done-circle"; statusBg = "#D1FAE5"; statusColor = "#059669"; statusLabel = "Done"; }

  return (
    <PressableScale style={s.visitCard} onPress={onPress}>
      <View style={s.visitLeftAccent} />
      <View style={s.visitTimeCol}>
        <Text style={s.visitTime}>{visit.time}</Text>
      </View>
      <View style={s.visitBody}>
        <View style={s.visitTop}>
          <Text style={s.visitClient} numberOfLines={1}>{visit.client}</Text>
          <View style={[s.visitTag, { backgroundColor: statusBg }]}>
            <Ionicons name={statusIcon} size={9} color={statusColor} />
            <Text style={[s.visitTagLabel, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        </View>
        <Text style={s.visitLoc} numberOfLines={1}>{visit.locality}</Text>
        <View style={s.visitFooter}>
          <Ionicons name="home-outline" size={10} color={color.slate} />
          <Text style={s.visitProps}>{visit.properties} {visit.properties > 1 ? "properties" : "property"}</Text>
          {visit.leadPriority === "HOT" ? (
            <View style={s.hotBadge}>
              <Text style={s.hotBadgeText}>PRIORITY</Text>
            </View>
          ) : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={14} color="#CBD5E1" style={{ marginLeft: 4 }} />
    </PressableScale>
  );
}

export default function DashboardScreen() {
  const [, forceUpdate] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [userName, setUserName] = useState("Field Associate");
  const [userInitials, setUserInitials] = useState("FA");
  useEffect(() => subscribe(() => forceUpdate((n) => n + 1)), []);

  useEffect(() => {
    (async () => {
      const user = await getUser();
      if (user?.fullName) {
        setUserName(user.fullName.split(" ")[0]);
        const parts = user.fullName.split(" ");
        setUserInitials(parts.length > 1 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : parts[0].slice(0, 2).toUpperCase());
      }
    })();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const token = await getToken();
      if (token) await loadApiVisits(token);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const stats = getTodayStats();
  const todayVisits = getAllVisits().filter((v) => getComputedTab(v) === "today" && getEffectiveStatus(v.id) !== "Completed");
  const nextVisit = getNextVisit();
  const [pendingIds, setPendingIds] = useState<string[]>(() => getPendingReconfirmations());
  const [confirmedSet, setConfirmedSet] = useState<Set<string>>(new Set());
  useEffect(() => subscribe(() => {
    setPendingIds(getPendingReconfirmations());
  }), []);

  useEffect(() => {
    const check = () => {
      const err = getApiError();
      if (err && (err.includes("401") || err.includes("Session expired"))) {
        router.replace("/");
      }
    };
    check();
    if (!isInitialized()) {
      return subscribe(() => {
        forceUpdate((n) => n + 1);
        check();
      });
    }
    return subscribe(check);
  }, []);

  if (isLoading() && !isInitialized()) {
    return (
      <ScreenShell bottom={<BottomNav active="home" />}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <View style={s.topBarOuter}>
            <View style={s.topRow}>
              <View style={{ width: 120, height: 38 }} />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Skeleton width={36} height={36} style={{ borderRadius: 10 }} />
                <Skeleton width={36} height={36} style={{ borderRadius: 18 }} />
              </View>
            </View>
          </View>
          <View style={{ paddingHorizontal: space.pad }}>
            <Skeleton width={200} height={28} style={{ marginTop: 22, marginBottom: 4 }} />
            <Skeleton width={150} height={16} style={{ marginBottom: 22 }} />
            <Skeleton height={130} style={{ borderRadius: 22, marginBottom: 20 }} />
            <Skeleton height={80} style={{ marginBottom: 20 }} />
            <Skeleton width="50%" height={20} style={{ marginBottom: 12 }} />
            <Skeleton height={80} style={{ marginBottom: 10 }} />
            <Skeleton height={80} style={{ marginBottom: 10 }} />
          </View>
        </ScrollView>
      </ScreenShell>
    );
  }

  const apiError = getApiError();
  if (apiError && !isInitialized()) {
    return (
      <ScreenShell bottom={<BottomNav active="home" />}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
          <Ionicons name="cloud-offline-outline" size={48} color={color.muted} />
          <Text style={{ fontSize: 16, fontWeight: weight.bold, color: color.text, marginTop: 12 }}>Connection error</Text>
          <Text style={{ fontSize: 13, color: color.muted, marginTop: 4, textAlign: "center" }}>{apiError}</Text>
        </View>
      </ScreenShell>
    );
  }

  const displayCards = [
    ...pendingIds.map((id) => ({ id, done: confirmedSet.has(id) })),
    ...Array.from(confirmedSet).filter((id) => !pendingIds.includes(id)).map((id) => ({ id, done: true })),
  ];

  const handleConfirm = (id: string) => {
    setReconfirmed(id, true);
    setConfirmedSet((prev) => new Set(prev).add(id));
    setTimeout(() => {
      setConfirmedSet((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 2000);
  };

  const unreadNotifs = pendingIds.length;

  return (
    <ScreenShell bottom={<BottomNav active="home" />}>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* ═══ TOP BAR (navy) ═══ */}
        <View style={s.topBarOuter}>
          <View style={s.topRow}>
            <Image source={require("../assets/images/mymane-logo.png")} style={s.logo} resizeMode="contain" />
            <View style={s.topRight}>
              <PressableScale style={s.notifBtn} onPress={() => Alert.alert("Notifications", unreadNotifs > 0 ? `${unreadNotifs} pending reconfirmation${unreadNotifs > 1 ? "s" : ""}` : "No new notifications.")}>
                <Ionicons name="notifications-outline" size={20} color={color.white} />
                {unreadNotifs > 0 ? (
                  <View style={s.notifBadge}>
                    <Text style={s.notifBadgeText}>{unreadNotifs}</Text>
                  </View>
                ) : null}
              </PressableScale>
              <View style={s.avatar}>
                <Text style={s.avatarText}>{userInitials}</Text>
              </View>
            </View>
          </View>
        </View>
        <Text style={s.greeting}>{getGreeting()}, {userName}</Text>
        <Text style={s.role}>Field Associate</Text>

        {/* ═══ NEXT VISIT ═══ */}
        {nextVisit ? (
          <PressableScale style={s.nextVisitCard} onPress={() => router.push(`/visit-detail/${nextVisit.id}`)}>
            <View style={s.nextVisitRow}>
              <View style={s.nextVisitLeft}>
                <View style={s.nextVisitLabelRow}>
                  <View style={s.nextVisitLabelDot} />
                  <Text style={s.nextVisitLabel}>NEXT UP</Text>
                </View>
                <Text style={s.nextVisitClient}>{nextVisit.client}</Text>
                <View style={s.nextVisitMeta}>
                  <Ionicons name="time-outline" size={11} color="rgba(255,255,255,0.5)" />
                  <Text style={s.nextVisitMetaText}>{nextVisit.time}</Text>
                  <View style={s.metaDivider} />
                  <Ionicons name="location-outline" size={11} color="rgba(255,255,255,0.5)" />
                  <Text style={s.nextVisitMetaText}>{nextVisit.locality}</Text>
                </View>
              </View>
              <View style={s.nextVisitArrow}>
                <Ionicons name="arrow-forward-circle" size={26} color={color.orange} />
              </View>
            </View>
          </PressableScale>
        ) : null}

        {/* ═══ STATS ROW ═══ */}
        <View style={s.statsRow}>
          <StatCard icon="calendar-number" value={String(stats.todayVisits)} label="Today" accent={color.blue} />
          <StatCard icon="pulse" value={String(stats.active)} label="Active" accent={color.orange} />
          <StatCard icon="checkmark-done" value={String(stats.totalCompleted)} label="Completed" accent="#059669" />
        </View>

        {/* ═══ ACTION: RECONFIRM ═══ */}
        {displayCards.length > 0 ? (
          <>
            <Text style={s.sectionTitle}>Action Required</Text>
            {displayCards.slice(0, 2).map(({ id, done }) => {
              const v = getAllVisits().find((x) => x.id === id);
              if (!v) return null;
              return (
                <View key={id} style={[s.confirmCard, done && s.confirmCardDone]}>
                  <View style={s.confirmLeft}>
                    <View style={[s.confirmIconWrap, done && s.confirmIconWrapDone]}>
                      <Ionicons name={done ? "checkmark-circle" : "alert-circle"} size={18} color={done ? "#059669" : "#D97706"} />
                    </View>
                    <View style={s.confirmInfo}>
                      <Text style={[s.confirmTitle, done && s.confirmTitleDone]}>{done ? "Confirmed" : "Reconfirmation needed"}</Text>
                      <Text style={s.confirmSub}>{v.client} · {v.locality}</Text>
                    </View>
                  </View>
                  {!done ? (
                    <PressableScale style={s.confirmBtn} onPress={() => handleConfirm(id)}>
                      <Text style={s.confirmBtnText}>Confirm</Text>
                    </PressableScale>
                  ) : (
                    <View style={s.confirmDoneBadge}>
                      <Ionicons name="checkmark" size={14} color="#059669" />
                    </View>
                  )}
                </View>
              );
            })}
          </>
        ) : null}

        {/* ═══ TODAY'S VISITS ═══ */}
        <Text style={s.sectionTitle}>Today's Visits</Text>
        {todayVisits.length > 0 ? (
          todayVisits.map((v) => (
            <VisitCard key={v.id} visit={v} onPress={() => router.push(`/visit-detail/${v.id}`)} />
          ))
        ) : (
          <View style={s.emptyToday}>
            <Ionicons name="calendar-outline" size={32} color="#CBD5E1" />
            <Text style={s.emptyTodayTitle}>All clear for today</Text>
            <Text style={s.emptyTodaySub}>No pending visits scheduled</Text>
          </View>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>
    </ScreenShell>
  );
}

const s = StyleSheet.create({
  /* ═══ TOP BAR (navy) ═══ */
  topBarOuter: {
    backgroundColor: color.navy,
    marginHorizontal: -space.pad,
    paddingHorizontal: space.pad,
    paddingTop: 6,
    paddingBottom: 10,
  },
  topRow: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  logo: { width: 120, height: 38 },
  topRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  notifBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center", alignItems: "center",
  },
  notifBadge: {
    position: "absolute", top: -5, right: -5,
    minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: color.orange, justifyContent: "center", alignItems: "center",
    paddingHorizontal: 3,
  },
  notifBadgeText: { fontSize: 8, fontWeight: weight.bold, color: color.white },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.2)", justifyContent: "center", alignItems: "center" },
  avatarText: { fontSize: 13, fontWeight: weight.bold, color: color.white },

  greeting: {
    fontSize: 28, fontWeight: weight.bold, color: color.text,
    marginTop: 22, lineHeight: 34,
  },
  role: { fontSize: 15, color: color.muted, marginTop: 3, marginBottom: 22 },

  /* ═══ NEXT VISIT ═══ */
  nextVisitCard: {
    backgroundColor: color.navy, borderRadius: 22, padding: 22, marginBottom: 20,
    ...shadow.navy,
  },
  nextVisitRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  nextVisitLeft: { flex: 1 },
  nextVisitLabelRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  nextVisitLabelDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.orange },
  nextVisitLabel: { fontSize: 10, fontWeight: weight.bold, color: "rgba(255,255,255,0.5)", letterSpacing: 1.5 },
  nextVisitClient: { fontSize: 20, fontWeight: weight.bold, color: color.white, marginBottom: 10 },
  nextVisitMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  nextVisitMetaText: { fontSize: 13, color: "rgba(255,255,255,0.6)" },
  metaDivider: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: "rgba(255,255,255,0.3)", marginHorizontal: 6 },
  nextVisitArrow: { marginLeft: 8 },

  /* ═══ STATS ═══ */
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 20 },
  statCard: {
    flex: 1, alignItems: "center", backgroundColor: color.white,
    borderRadius: 16, borderWidth: 1, borderColor: color.border,
    paddingVertical: 12, gap: 4, ...shadow.card,
  },
  statIconWrap: { width: 30, height: 30, borderRadius: 15, justifyContent: "center", alignItems: "center" },
  statValue: { fontSize: 20, fontWeight: weight.extrabold, color: color.text },
  statLabel: { fontSize: 11, color: color.muted },

  /* ═══ SECTION TITLE ═══ */
  sectionTitle: { fontSize: 20, fontWeight: weight.bold, color: color.text, marginBottom: 12, marginTop: 6 },

  /* ═══ ACTION REQUIRED ═══ */
  confirmCard: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    backgroundColor: color.white, borderRadius: 16, borderWidth: 1,
    borderColor: "#FDE68A", padding: 16, marginBottom: 10, ...shadow.card,
  },
  confirmCardDone: { borderColor: "#D1FAE5", opacity: 0.75 },
  confirmLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1, minWidth: 0 },
  confirmIconWrap: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#FFFBEB", justifyContent: "center", alignItems: "center" },
  confirmIconWrapDone: { backgroundColor: "#F0F9F0" },
  confirmInfo: { flex: 1, minWidth: 0 },
  confirmTitle: { fontSize: 13, fontWeight: weight.bold, color: "#92400E" },
  confirmTitleDone: { color: "#059669" },
  confirmSub: { fontSize: 11, color: "#A16207", marginTop: 1 },
  confirmBtn: {
    backgroundColor: color.orange, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 8, ...shadow.btn,
  },
  confirmBtnText: { fontSize: 12, fontWeight: weight.bold, color: color.white },
  confirmDoneBadge: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: "#F0F9F0", justifyContent: "center", alignItems: "center",
  },

  /* ═══ VISIT CARD ═══ */
  visitCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: color.white,
    borderRadius: 16, borderWidth: 1, borderColor: color.border,
    padding: 14, marginBottom: 10, ...shadow.card, overflow: "hidden",
  },
  visitLeftAccent: {
    position: "absolute", left: 0, top: 0, bottom: 0, width: 3,
    backgroundColor: color.orange + "60", borderTopLeftRadius: 16, borderBottomLeftRadius: 16,
  },
  visitTimeCol: { alignItems: "center", marginRight: 10, width: 36 },
  visitTime: { fontSize: 11, fontWeight: weight.bold, color: color.text, marginTop: 2 },
  visitBody: { flex: 1, minWidth: 0 },
  visitTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 2 },
  visitClient: { fontSize: 15, fontWeight: weight.bold, color: color.text, flexShrink: 1, marginRight: 8 },
  visitTag: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 20 },
  visitTagLabel: { fontSize: 8, fontWeight: weight.bold },
  visitLoc: { fontSize: 12, color: color.muted, marginBottom: 4 },
  visitFooter: { flexDirection: "row", alignItems: "center", gap: 4 },
  visitProps: { fontSize: 11, color: color.slate },
  hotBadge: { backgroundColor: color.orange + "12", paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6 },
  hotBadgeText: { fontSize: 8, fontWeight: weight.bold, color: color.orange, letterSpacing: 0.5 },

  /* ═══ EMPTY STATE ═══ */
  emptyToday: { alignItems: "center", paddingVertical: 40, gap: 4 },
  emptyTodayTitle: { fontSize: 15, fontWeight: weight.bold, color: "#94A3B8" },
  emptyTodaySub: { fontSize: 12, color: "#CBD5E1" },
});
