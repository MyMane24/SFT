import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { BottomNav, Card, PressableScale, ScreenShell } from "./_components";
import {
  getProfileStats, subscribe, getPendingReconfirmations,
  getPendingReports, getUnsynchronizedEvidenceCount,
  isArrived, ALL_VISITS, getEffectiveStatus, getComputedTab,
  clearUserActivities,
} from "./_store";
import { logout as apiLogout, getUser } from "./_api";

const MENU_ITEMS: { icon: keyof typeof Ionicons.glyphMap; label: string; action: () => void }[] = [
  { icon: "settings-outline", label: "Settings", action: () => router.push("/settings") },
  { icon: "help-circle-outline", label: "Help & Support", action: () => router.push("/help") },
  { icon: "shield-checkmark-outline", label: "Privacy & Security", action: () => router.push("/privacy") },
];

function CompactRow({ icon, label, value, iconColor }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string | React.ReactNode; iconColor?: string }) {
  return (
    <View style={ss.compactRow}>
      <View style={[ss.compactIcon, { backgroundColor: (iconColor || color.navy) + "12" }]}>
        <Ionicons name={icon} size={16} color={iconColor || color.navy} />
      </View>
      <Text style={ss.compactLabel}>{label}</Text>
      {typeof value === "string" ? <Text style={ss.compactValue}>{value}</Text> : value}
    </View>
  );
}

export default function ProfileScreen() {
  const [, forceUpdate] = useState(0);
  const [profile, setProfile] = useState({ name: "Field Associate", employeeId: "—", email: "—" });
  useEffect(() => subscribe(() => forceUpdate((n) => n + 1)), []);

  useEffect(() => {
    (async () => {
      const user = await getUser();
      if (user) {
        setProfile({
          name: user.fullName,
          employeeId: `USR-${user.userId}`,
          email: "—",
        });
      }
    })();
  }, []);

  const stats = getProfileStats();
  const pendingReconfs = getPendingReconfirmations();
  const pendingReports = getPendingReports();
  const unsyncedCount = getUnsynchronizedEvidenceCount();

  const todayVisits = ALL_VISITS.filter((v) => getComputedTab(v) === "today");
  const arrivedToday = todayVisits.filter((v) => isArrived(v.id)).length;

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout", style: "destructive", onPress: async () => {
          await clearUserActivities();
          await apiLogout();
          router.replace("/");
        },
      },
    ]);
  };

  return (
    <ScreenShell bottom={<BottomNav active="profile" />}>
      <View style={ss.headerRow}>
        <Text style={ss.title}>Profile</Text>
        <Text style={ss.subtitle}>Field operations hub</Text>
      </View>

      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {/* ═══ EMPLOYEE IDENTITY ═══ */}
        <View style={ss.identityCard}>
          <View style={ss.identityTop}>
            <View style={ss.avatar}>
              <Text style={ss.avatarText}>{profile.name.split(" ").length > 1 ? (profile.name.split(" ")[0][0] + profile.name.split(" ").slice(-1)[0][0]).toUpperCase() : profile.name.slice(0, 2).toUpperCase()}</Text>
            </View>
            <View style={ss.identityInfo}>
              <Text style={ss.identityName}>{profile.name}</Text>
              <Text style={ss.identityId}>{profile.employeeId}</Text>
              <Text style={ss.identityTerritory}>Field Associate</Text>
            </View>
          </View>
        </View>

        {/* ═══ TODAY'S SHIFT ═══ */}
        <View style={ss.sectionHeader}>
          <Ionicons name="sunny-outline" size={16} color={color.navy} />
          <Text style={ss.sectionTitle}>Today's Shift</Text>
        </View>
        <Card style={ss.sectionCard}>
          <CompactRow
            icon="checkmark-circle-outline"
            label="Check-in status"
            value={arrivedToday > 0 ? `Checked in (${arrivedToday} visits)` : "Not checked in"}
            iconColor={arrivedToday > 0 ? color.success : color.muted}
          />
          <View style={ss.divider} />
          <CompactRow icon="trending-up-outline" label="Visit progress" value={`${stats.todayCompleted}/${stats.todayAssigned} completed`} />
          <View style={ss.divider} />
          <CompactRow icon="checkmark-done-outline" label="Assigned" value={String(stats.todayAssigned)} />
          <CompactRow icon="checkmark-circle" label="Completed" value={String(stats.todayCompleted)} iconColor={color.success} />
        </Card>

        {/* ═══ ACTION REQUIRED ═══ */}
        {(stats.pendingReports > 0 || pendingReconfs.length > 0 || unsyncedCount > 0) ? (
          <>
            <View style={ss.sectionHeader}>
              <Ionicons name="alert-circle-outline" size={16} color={color.orange} />
              <Text style={ss.sectionTitle}>Action Required</Text>
            </View>
            <Card style={ss.sectionCard}>
              {stats.pendingReports > 0 ? (
                <CompactRow icon="document-text-outline" label="Pending reports" value={String(stats.pendingReports)} iconColor={color.orange} />
              ) : null}
              {stats.pendingReports > 0 && (pendingReconfs.length > 0 || unsyncedCount > 0) ? <View style={ss.divider} /> : null}
              {pendingReconfs.length > 0 ? (
                <CompactRow icon="call-outline" label="Overdue reconfirmations" value={String(pendingReconfs.length)} iconColor={color.orange} />
              ) : null}
              {pendingReconfs.length > 0 && unsyncedCount > 0 ? <View style={ss.divider} /> : null}
              {unsyncedCount > 0 ? (
                <CompactRow icon="cloud-upload-outline" label="Unsynced evidence" value={String(unsyncedCount)} iconColor={color.orange} />
              ) : null}
            </Card>
          </>
        ) : null}

        {/* ═══ PERFORMANCE ═══ */}
        <View style={ss.sectionHeader}>
          <Ionicons name="stats-chart-outline" size={16} color={color.navy} />
          <Text style={ss.sectionTitle}>Performance</Text>
        </View>
        <Card style={ss.sectionCard}>
          <CompactRow icon="checkmark-done-outline" label="Today completed" value={stats.visitProgress} />
          <View style={ss.divider} />
          <CompactRow icon="trending-up-outline" label="Interested properties" value={
            stats.totalFeedbackProperties > 0
              ? `${stats.interestedProperties} interested of ${stats.totalFeedbackProperties} shown`
              : "No feedback recorded"
          } />
          <View style={ss.divider} />
          <CompactRow icon="clipboard-outline" label="Total completed" value={String(stats.todayCompleted)} />
        </Card>

        {/* ═══ SYNC STATUS ═══ */}
        <View style={ss.sectionHeader}>
          <Ionicons name="cloud-outline" size={16} color={color.navy} />
          <Text style={ss.sectionTitle}>Sync & Device</Text>
        </View>
        <Card style={ss.sectionCard}>
          <CompactRow icon="cloud-done-outline" label="CRM sync" value={unsyncedCount > 0 ? `${unsyncedCount} items pending` : "All synced"} iconColor={unsyncedCount > 0 ? color.orange : color.success} />
          <View style={ss.divider} />
          <CompactRow icon="camera-outline" label="Camera" value="Available" iconColor={color.success} />
          <View style={ss.divider} />
          <CompactRow icon="locate-outline" label="GPS" value="Available" iconColor={color.success} />
        </Card>

        {/* ═══ MANAGER CONTACT ═══ */}
        <View style={ss.sectionHeader}>
          <Ionicons name="people-outline" size={16} color={color.navy} />
          <Text style={ss.sectionTitle}>Manager</Text>
        </View>
        <Card style={ss.sectionCard}>
          <CompactRow icon="person-outline" label="Name" value="Ops Head" />
          <View style={ss.divider} />
          <CompactRow icon="call-outline" label="Contact" value="Contact admin" />
        </Card>

        {/* ═══ MENU ═══ */}
        <View style={ss.sectionHeader}>
          <Ionicons name="menu-outline" size={16} color={color.navy} />
          <Text style={ss.sectionTitle}>Settings</Text>
        </View>
        <Card style={ss.menuCard}>
          {MENU_ITEMS.map((item, i) => (
            <React.Fragment key={item.label}>
              <PressableScale style={ss.menuRow} onPress={item.action}>
                <View style={ss.menuIconWrap}>
                  <Ionicons name={item.icon} size={18} color={color.navy} />
                </View>
                <Text style={ss.menuLabel}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={16} color={color.slate} />
              </PressableScale>
              {i < MENU_ITEMS.length - 1 ? <View style={ss.divider} /> : null}
            </React.Fragment>
          ))}
        </Card>

        {/* ═══ LOGOUT ═══ */}
        <PressableScale style={ss.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={color.error} />
          <Text style={ss.logoutText}>Logout</Text>
        </PressableScale>

        <View style={{ height: 24 }} />
      </ScrollView>
    </ScreenShell>
  );
}

const ss = StyleSheet.create({
  headerRow: { paddingTop: 8, marginBottom: 16 },
  title: { fontSize: font.heading, fontWeight: weight.bold, color: color.text },
  subtitle: { fontSize: font.lg, color: color.muted, marginTop: 2 },

  identityCard: {
    backgroundColor: color.white, borderRadius: radius.xl, borderWidth: 1, borderColor: color.border,
    padding: space.xl, marginBottom: 14,
    ...shadow.card,
  },
  identityTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: color.navy, justifyContent: "center", alignItems: "center" },
  avatarText: { fontSize: 16, fontWeight: weight.bold, color: color.white },
  identityInfo: { flex: 1 },
  identityName: { fontSize: 16, fontWeight: weight.bold, color: color.text },
  identityId: { fontSize: font.sm, color: color.muted, marginTop: 2 },
  identityTerritory: { fontSize: font.sm, color: color.muted },

  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10, marginTop: 6 },
  sectionTitle: { fontSize: font.lg, fontWeight: weight.bold, color: color.text },

  sectionCard: { padding: space.lg, marginBottom: 4 },
  compactRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 },
  compactIcon: { width: 28, height: 28, borderRadius: 14, justifyContent: "center", alignItems: "center" },
  compactLabel: { fontSize: font.lg, color: color.text, flex: 1 },
  compactValue: { fontSize: font.lg, fontWeight: weight.semibold, color: color.text },

  divider: { height: 1, backgroundColor: color.border, marginVertical: 2 },

  menuCard: { padding: 0, overflow: "hidden", marginBottom: 4 },
  menuRow: {
    flexDirection: "row", alignItems: "center", paddingVertical: 14,
    paddingHorizontal: space.xl, gap: 12,
  },
  menuIconWrap: { width: 28, height: 28, borderRadius: 14, backgroundColor: color.iconWrap, justifyContent: "center", alignItems: "center" },
  menuLabel: { fontSize: font.lg, fontWeight: weight.semibold, color: color.text, flex: 1 },

  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 14, marginTop: 12, backgroundColor: color.white,
    borderRadius: radius.xl, borderWidth: 1, borderColor: "#FEEBEE",
  },
  logoutText: { fontSize: font.lg, fontWeight: weight.bold, color: color.error },
});
