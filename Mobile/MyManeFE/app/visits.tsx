import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { BottomNav, EmptyState, PressableScale, ScreenShell } from "./_components";
import {
  type VisitStatus, type LeadPriority, type VisitTab, type Visit,
  getAllVisits, getEffectiveStatus, getComputedTab, subscribe,
  isLoading, getApiError, loadApiVisits, getUniqueFieldAssociates,
} from "./_store";
import { getToken } from "./_api";
import { Skeleton } from "./_components";

const TABS: { key: VisitTab; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "today", label: "Today", icon: "sunny-outline" },
  { key: "upcoming", label: "Upcoming", icon: "calendar-outline" },
  { key: "completed", label: "Completed", icon: "checkmark-done-outline" },
];

function getStatusMeta(s: VisitStatus) {
  switch (s) {
    case "Confirmed": return { icon: "checkmark-circle" as const, bg: "#D1FAE5", text: "#059669", label: "Confirmed" };
    case "Pending Confirmation": return { icon: "alert-circle" as const, bg: "#FEF3C7", text: "#D97706", label: "Pending" };
    case "In Progress": return { icon: "play-circle" as const, bg: "#E8F0FE", text: color.blue, label: "In Progress" };
    case "Completed": return { icon: "checkmark-done-circle" as const, bg: "#D1FAE5", text: "#059669", label: "Completed" };
    case "Cancelled": return { icon: "close-circle" as const, bg: "#FEEBEE", text: "#C62828", label: "Cancelled" };
  }
}

function VisitCard({ visit, onPress }: { visit: Visit; onPress: () => void }) {
  const isHot = visit.leadPriority === "HOT";
  const effStatus = getEffectiveStatus(visit.id);
  const sm = getStatusMeta(effStatus as VisitStatus);

  return (
    <PressableScale style={s.visitCard} onPress={onPress}>
      <View style={[s.cardTopBar, { backgroundColor: isHot ? color.orange : color.blue }]} />
      <View style={s.cardBody}>
        <View style={s.cardRow1}>
          <View style={s.clientRow}>
            <View style={s.clientAvatar}>
              <Text style={s.clientAvatarText}>{visit.client.charAt(0)}</Text>
            </View>
            <View style={s.clientInfo}>
              <Text style={s.clientName}>{visit.client}</Text>
              <Text style={s.locality}>{visit.locality}</Text>
            </View>
          </View>
          <View style={[s.statusTag, { backgroundColor: sm.bg }]}>
            <Ionicons name={sm.icon} size={10} color={sm.text} />
            <Text style={[s.statusTagText, { color: sm.text }]}>{sm.label}</Text>
          </View>
        </View>
        <View style={s.cardRow2}>
          <View style={s.metaItem}>
            <Ionicons name="time-outline" size={12} color={color.slate} />
            <Text style={s.metaText}>{visit.time}</Text>
          </View>
          <View style={s.metaDot} />
          <View style={s.metaItem}>
            <Ionicons name="home-outline" size={12} color={color.slate} />
            <Text style={s.metaText}>{visit.properties} shortlisted</Text>
          </View>
          {isHot ? (
            <>
              <View style={s.metaDot} />
              <View style={s.hotPill}>
                <Text style={s.hotPillText}>HOT</Text>
              </View>
            </>
          ) : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#CBD5E1" style={{ marginLeft: 4 }} />
    </PressableScale>
  );
}

function FASectionHeader({ name }: { name: string }) {
  return (
    <View style={s.faSectionHeader}>
      <Ionicons name="person-outline" size={14} color={color.navy} />
      <Text style={s.faSectionText}>{name}</Text>
    </View>
  );
}

export default function VisitsScreen() {
  const [tab, setTab] = useState<VisitTab>("today");
  const [query, setQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState<LeadPriority | "">("");
  const [filterStatus, setFilterStatus] = useState<VisitStatus | "">("");
  const [filterFA, setFilterFA] = useState<string>("");
  const [faSearch, setFaSearch] = useState("");
  const [, forceUpdate] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => subscribe(() => forceUpdate((n) => n + 1)), []);

  useEffect(() => {
    const err = getApiError();
    if (err && (err.includes("401") || err.includes("Session expired"))) {
      router.replace("/");
    }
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

  const all = getAllVisits();

  const filtered = useMemo(() => {
    let result = tab === "completed"
      ? all.filter((v) => getEffectiveStatus(v.id) === "Completed")
      : all.filter((v) => getComputedTab(v) === tab && getEffectiveStatus(v.id) !== "Completed");

    const q = query.trim().toLowerCase();
    if (q) {
      result = result.filter((v) =>
        v.client.toLowerCase().includes(q) ||
        v.locality.toLowerCase().includes(q) ||
        v.id.toLowerCase().includes(q) ||
        (v.clientId || "").toLowerCase().includes(q)
      );
    }
    if (filterPriority) {
      result = result.filter((v) => v.leadPriority === filterPriority);
    }
    if (filterStatus) {
      result = result.filter((v) => getEffectiveStatus(v.id) === filterStatus);
    }
    if (filterFA) {
      result = result.filter((v) => v.fieldAssociateName === filterFA);
    }
    return result;
  }, [all, tab, query, filterPriority, filterStatus, filterFA]);

  const groupedByFA = useMemo(() => {
    if (tab !== "upcoming") return null;
    const groups = new Map<string, Visit[]>();
    for (const v of filtered) {
      const key = v.fieldAssociateName || "Unassigned";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(v);
    }
    return Array.from(groups.entries())
      .sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered, tab]);

  const fas = useMemo(() => getUniqueFieldAssociates(), [all]);

  const filteredFAs = useMemo(() => {
    const q = faSearch.trim().toLowerCase();
    if (!q) return fas;
    return fas.filter((fa) => fa.name.toLowerCase().includes(q));
  }, [fas, faSearch]);

  const completedToday = all.filter((v) => getComputedTab(v) === "today" && getEffectiveStatus(v.id) === "Completed").length;
  const totalToday = all.filter((v) => getComputedTab(v) === "today").length;

  const [showFilters, setShowFilters] = useState(false);
  const hasActiveFilter = filterPriority !== "" || filterStatus !== "" || filterFA !== "";

  if (isLoading()) {
    return (
      <ScreenShell bottom={<BottomNav active="visits" />}>
        <View style={s.headerRow}>
          <View>
            <View style={{ width: 100, height: 24, backgroundColor: "#E8ECF3", borderRadius: 8, marginBottom: 4 }} />
            <View style={{ width: 160, height: 14, backgroundColor: "#E8ECF3", borderRadius: 8 }} />
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
          <Skeleton height={36} />
          <Skeleton height={36} />
          <Skeleton height={36} />
        </View>
        <View style={{ paddingHorizontal: 0 }}>
          <Skeleton height={80} style={{ marginBottom: 10 }} />
          <Skeleton height={80} style={{ marginBottom: 10 }} />
          <Skeleton height={80} style={{ marginBottom: 10 }} />
        </View>
      </ScreenShell>
    );
  }

  const apiError = getApiError();
  if (apiError) {
    return (
      <ScreenShell bottom={<BottomNav active="visits" />}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 24 }}>
          <Ionicons name="cloud-offline-outline" size={48} color={color.muted} />
          <Text style={{ fontSize: 16, fontWeight: weight.bold, color: color.text, marginTop: 12 }}>Could not load visits</Text>
          <Text style={{ fontSize: 13, color: color.muted, marginTop: 4, textAlign: "center" }}>{apiError}</Text>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell bottom={<BottomNav active="visits" />}>
      {/* ═══ HEADER ═══ */}
      <View style={s.headerRow}>
        <View>
          <Text style={s.title}>Visits</Text>
          <Text style={s.subtitle}>Your assigned field visits</Text>
        </View>
        <PressableScale style={s.filterToggle} onPress={() => setShowFilters((p) => !p)}>
          <Ionicons name="options-outline" size={20} color={hasActiveFilter ? color.orange : color.navy} />
        </PressableScale>
      </View>

      {/* ═══ TABS ═══ */}
      <View style={s.tabRow}>
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <Pressable key={t.key} style={[s.tab, active && s.tabActive]} onPress={() => setTab(t.key)}>
              <Ionicons name={t.icon} size={15} color={active ? color.orange : color.slate} />
              <Text style={[s.tabText, active && s.tabTextActive]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {/* ═══ CRM SUMMARY ═══ */}
        {tab === "today" ? (
          <View style={s.summaryRow}>
            <View style={s.summaryItem}>
              <Text style={s.summaryValue}>{totalToday}</Text>
              <Text style={s.summaryLabel}>Assigned</Text>
            </View>
            <View style={s.summaryDivider} />
            <View style={s.summaryItem}>
              <Text style={[s.summaryValue, { color: "#059669" }]}>{completedToday}</Text>
              <Text style={s.summaryLabel}>Completed</Text>
            </View>
            <View style={s.summaryDivider} />
            <View style={s.summaryItem}>
              <Text style={[s.summaryValue, { color: color.orange }]}>{totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0}%</Text>
              <Text style={s.summaryLabel}>Rate</Text>
            </View>
          </View>
        ) : null}

        {/* ═══ SEARCH ═══ */}
        <View style={s.searchBox}>
          <Ionicons name="search-outline" size={18} color={color.slate} />
          <TextInput
            style={s.searchInput}
            placeholder="Search by name, locality, or ID"
            placeholderTextColor={color.slate}
            value={query}
            onChangeText={setQuery}
          />
          {query ? (
            <Pressable onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color={color.slate} />
            </Pressable>
          ) : null}
        </View>

        {/* ═══ FILTERS ═══ */}
        {showFilters ? (
          <View style={s.filterPanel}>
            {/* ═══ PRIORITY ═══ */}
            <View style={s.filterChipRow}>
              {(["HOT", "WARM"] as LeadPriority[]).map((p) => (
                <Pressable key={p} style={[s.filterChip, filterPriority === p && s.filterChipActive]} onPress={() => setFilterPriority(filterPriority === p ? "" : p)}>
                  <Text style={[s.filterChipText, filterPriority === p && s.filterChipTextActive]}>{p}</Text>
                </Pressable>
              ))}
            </View>
            {/* ═══ STATUS ═══ */}
            <View style={s.filterChipRow}>
              {(["Confirmed", "Pending Confirmation", "In Progress", "Completed"] as VisitStatus[]).map((statusVal) => (
                <Pressable key={statusVal} style={[s.filterChip, filterStatus === statusVal && s.filterChipActive]} onPress={() => setFilterStatus(filterStatus === statusVal ? "" : statusVal)}>
                  <Text style={[s.filterChipText, filterStatus === statusVal && s.filterChipTextActive]}>{statusVal}</Text>
                </Pressable>
              ))}
            </View>
            {/* ═══ FA FILTER ═══ */}
            <View style={s.faFilterSection}>
              <View style={s.faFilterHeader}>
                <Ionicons name="people-outline" size={14} color={color.navy} />
                <Text style={s.faFilterLabel}>Field Associate</Text>
                {filterFA ? (
                  <Pressable onPress={() => { setFilterFA(""); setFaSearch(""); }}>
                    <Text style={s.faFilterClear}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>
              <TextInput
                style={s.faSearchInput}
                placeholder="Search field associates..."
                placeholderTextColor={color.slate}
                value={faSearch}
                onChangeText={setFaSearch}
              />
              <ScrollView style={s.faList} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                {filteredFAs.length > 0 ? (
                  filteredFAs.map((fa) => {
                    const selected = filterFA === fa.name;
                    return (
                      <Pressable
                        key={fa.name}
                        style={[s.faItem, selected && s.faItemActive]}
                        onPress={() => setFilterFA(selected ? "" : fa.name)}
                      >
                        <Ionicons name="person-outline" size={14} color={selected ? color.white : color.slate} />
                        <Text style={[s.faItemText, selected && s.faItemTextActive]}>{fa.name}</Text>
                        <Text style={[s.faItemCount, selected && s.faItemCountActive]}>({fa.count})</Text>
                      </Pressable>
                    );
                  })
                ) : (
                  <Text style={s.faEmpty}>No FAs match your search</Text>
                )}
              </ScrollView>
            </View>
          </View>
        ) : null}

        {/* ═══ LIST ═══ */}
        {tab === "upcoming" && groupedByFA ? (
          groupedByFA.length > 0 ? (
            groupedByFA.map(([faName, visits]) => (
              <View key={faName}>
                <FASectionHeader name={faName} />
                {visits.map((v) => (
                  <VisitCard key={v.id} visit={v} onPress={() => router.push(`/visit-detail/${v.id}`)} />
                ))}
              </View>
            ))
          ) : (
            <EmptyState icon="calendar-outline" title="No visits found" subtitle="Try adjusting your search or filters" />
          )
        ) : (
          filtered.length > 0 ? (
            filtered.map((v) => (
              <VisitCard key={v.id} visit={v} onPress={() => router.push(`/visit-detail/${v.id}`)} />
            ))
          ) : (
            <EmptyState icon="calendar-outline" title="No visits found" subtitle="Try adjusting your search or filters" />
          )
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </ScreenShell>
  );
}

const s = StyleSheet.create({
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingTop: 8, marginBottom: 14 },
  title: { fontSize: font.heading, fontWeight: weight.bold, color: color.text },
  subtitle: { fontSize: font.lg, color: color.muted, marginTop: 2 },
  filterToggle: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: color.white, borderWidth: 1, borderColor: color.border, justifyContent: "center", alignItems: "center" },

  tabRow: {
    flexDirection: "row", backgroundColor: color.white, borderRadius: radius.lg,
    padding: 4, marginBottom: 14, borderWidth: 1, borderColor: color.border,
  },
  tab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 8, borderRadius: radius.md, gap: 5 },
  tabActive: { backgroundColor: color.orange + "10" },
  tabText: { fontSize: font.md, fontWeight: weight.semibold, color: color.slate },
  tabTextActive: { color: color.orange, fontWeight: weight.bold },

  summaryRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: color.white, borderRadius: radius.xl, borderWidth: 1, borderColor: color.border,
    paddingVertical: 14, marginBottom: 12, ...shadow.card,
  },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryValue: { fontSize: 20, fontWeight: weight.extrabold, color: color.navy },
  summaryLabel: { fontSize: font.sm, color: color.muted, marginTop: 2 },
  summaryDivider: { width: 1, height: 24, backgroundColor: color.border },

  searchBox: {
    flexDirection: "row", alignItems: "center", backgroundColor: color.white,
    borderRadius: radius.lg, borderWidth: 1, borderColor: color.border,
    paddingHorizontal: 14, height: 42, marginBottom: 10, gap: 8,
  },
  searchInput: { flex: 1, fontSize: font.xl, color: color.text, paddingVertical: 0 },

  filterPanel: { backgroundColor: color.white, borderRadius: radius.xl, borderWidth: 1, borderColor: color.border, padding: 12, marginBottom: 12, gap: 8 },
  filterChipRow: { flexDirection: "row", gap: 6 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: "#F3F4F6" },
  filterChipActive: { backgroundColor: color.navy },
  filterChipText: { fontSize: font.sm, fontWeight: weight.semibold, color: color.muted },
  filterChipTextActive: { color: color.white },

  faFilterSection: { marginTop: 4, gap: 6 },
  faFilterHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  faFilterLabel: { fontSize: font.sm, fontWeight: weight.bold, color: color.navy, flex: 1 },
  faFilterClear: { fontSize: font.sm, fontWeight: weight.semibold, color: color.orange },
  faSearchInput: {
    backgroundColor: "#F3F4F6", borderRadius: radius.sm, paddingHorizontal: 10, height: 34,
    fontSize: font.md, color: color.text,
  },
  faList: { maxHeight: 160, gap: 2 },
  faItem: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8, paddingHorizontal: 8, borderRadius: radius.sm },
  faItemActive: { backgroundColor: color.navy },
  faItemText: { fontSize: font.md, color: color.text, flex: 1 },
  faItemTextActive: { color: color.white },
  faItemCount: { fontSize: font.sm, color: color.muted },
  faItemCountActive: { color: color.white, opacity: 0.8 },
  faEmpty: { fontSize: font.sm, color: color.muted, textAlign: "center", paddingVertical: 8 },

  visitCard: {
    flexDirection: "row", alignItems: "center", backgroundColor: color.white,
    borderRadius: radius.xl, borderWidth: 1, borderColor: color.border,
    marginBottom: 10, ...shadow.card, overflow: "hidden",
  },
  cardTopBar: { width: 4, alignSelf: "stretch" },
  cardBody: { flex: 1, padding: space.lg, paddingLeft: space.lg - 4 },
  cardRow1: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  clientRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  clientAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: color.navy, justifyContent: "center", alignItems: "center" },
  clientAvatarText: { fontSize: 12, fontWeight: weight.bold, color: color.white },
  clientInfo: { flex: 1 },
  clientName: { fontSize: font.xxl, fontWeight: weight.bold, color: color.text },
  locality: { fontSize: font.sm, color: color.muted, marginTop: 1 },
  statusTag: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 20, flexShrink: 0 },
  statusTagText: { fontSize: 9, fontWeight: weight.bold },
  cardRow2: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 3 },
  metaText: { fontSize: font.sm, color: color.slate },
  metaDot: { width: 3, height: 3, borderRadius: 1.5, backgroundColor: "#CBD5E1", marginHorizontal: 4 },
  hotPill: { flexDirection: "row", alignItems: "center", gap: 2, backgroundColor: color.orange + "12", paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6 },
  hotPillText: { fontSize: 8, fontWeight: weight.bold, color: color.orange },

  faSectionHeader: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingVertical: 8, paddingHorizontal: 4, marginTop: 4, marginBottom: 2,
  },
  faSectionText: { fontSize: font.md, fontWeight: weight.bold, color: color.navy },
});
