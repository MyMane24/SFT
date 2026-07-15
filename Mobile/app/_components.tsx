import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Image,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";

/* ───────── PRESSABLE SCALE ───────── */

export function PressableScale({
  style,
  onPress,
  disabled,
  children,
}: {
  style?: any;
  onPress?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
        style,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      {children}
    </Pressable>
  );
}

/* ───────── CARD ───────── */

export function Card({
  style,
  children,
}: {
  style?: any;
  children: React.ReactNode;
}) {
  return <View style={[s.card, style]}>{children}</View>;
}

/* ───────── PILL / BADGE ───────── */

export function Pill({
  label,
  bg,
  textColor,
}: {
  label: string;
  bg: string;
  textColor: string;
}) {
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <Text style={[s.pillText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

export function Badge({ label, color: c }: { label: string; color: string }) {
  return (
    <View style={[s.badge, { backgroundColor: c + "18" }]}>
      <Text style={[s.badgeText, { color: c }]}>{label}</Text>
    </View>
  );
}

/* ───────── SECTION TITLE ───────── */

export function SectionTitle({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  return <Text style={[s.sectionTitle, style]}>{children}</Text>;
}

/* ───────── INFO ROW ───────── */

export function InfoRow({
  icon,
  label,
  value,
  color: c,
  iconSize = 15,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color?: string;
  iconSize?: number;
}) {
  return (
    <View style={s.infoRow}>
      <Ionicons name={icon} size={iconSize} color={c || color.muted} />
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={[s.infoValue, c ? { color: c } : undefined]}>{value}</Text>
    </View>
  );
}

/* ───────── SCREEN SHELL ───────── */

export function ScreenShell({
  children,
  scroll = true,
  bottom,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  bottom?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={color.bg} />
      <View style={s.root}>
        {scroll ? (
          <View style={s.flex}>
            <View style={s.scrollContent}>{children}</View>
          </View>
        ) : (
          <View style={s.flex}>{children}</View>
        )}
        {bottom}
      </View>
    </SafeAreaView>
  );
}

/* ───────── HEADER ───────── */

export function Header({
  title,
  subtitle,
  back,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: React.ReactNode;
}) {
  return (
    <View style={s.header}>
      {back ? (
        <PressableScale
          style={s.backBtn}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={color.navy} />
        </PressableScale>
      ) : (
        <View style={s.backBtn} />
      )}
      <View style={s.headerCenter}>
        <Text style={s.headerTitle}>{title}</Text>
        {subtitle ? <Text style={s.headerSub}>{subtitle}</Text> : null}
      </View>
      {right || <View style={s.backBtn} />}
    </View>
  );
}

/* ───────── BOTTOM NAV ───────── */

const NAV_ITEMS: { key: string; icon: keyof typeof Ionicons.glyphMap; iconFilled: keyof typeof Ionicons.glyphMap; label: string; route: string }[] = [
  { key: "home", icon: "home-outline", iconFilled: "home", label: "Home", route: "/dashboard" },
  { key: "visits", icon: "calendar-outline", iconFilled: "calendar", label: "Visits", route: "/visits" },
  { key: "activity", icon: "pulse-outline", iconFilled: "pulse", label: "Activity", route: "/activity" },
  { key: "profile", icon: "person-outline", iconFilled: "person", label: "Profile", route: "/profile" },
];

export function BottomNav({ active }: { active: string }) {
  return (
    <View style={s.bottomNav}>
      {NAV_ITEMS.map((item) => {
        const isActive = active === item.key;
        return (
          <Pressable
            key={item.key}
            style={({ pressed }) => [s.navItem, pressed && { opacity: 0.85 }]}
            onPress={() => router.replace(item.route as any)}
          >
            <View style={[s.navIconWrap, isActive && s.navIconWrapActive]}>
              <Ionicons
                name={isActive ? item.iconFilled : item.icon}
                size={20}
                color={isActive ? color.white : "#9AA6B8"}
              />
            </View>
            <Text style={[s.navLabel, isActive && s.navLabelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ───────── LOGO ───────── */

export function Logo({ style }: { style?: any }) {
  return (
    <Image
      source={require("../assets/images/mymane-logo.png")}
      style={[{ width: 116, height: 44 }, style]}
      resizeMode="contain"
    />
  );
}

/* ───────── EMPTY STATE ───────── */

export function EmptyState({
  icon = "pulse-outline",
  title,
  subtitle,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
}) {
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={48} color="#D1D8E3" />
      <Text style={s.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={s.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

/* ───────── SKELETON ───────── */

export function Skeleton({ width, height, style }: { width?: number | string; height: number; style?: any }) {
  return (
    <View
      style={[
        {
          width: width || "100%",
          height,
          backgroundColor: "#E8ECF3",
          borderRadius: 8,
        },
        style,
      ]}
    />
  );
}

export function CardSkeleton() {
  return (
    <View style={[s.card, { padding: 18, gap: 10 }]}>
      <Skeleton height={16} width="60%" />
      <Skeleton height={12} width="40%" />
      <Skeleton height={12} />
      <Skeleton height={12} width="80%" />
    </View>
  );
}

/* ───────── STATUS PILL HELPER ───────── */

export function StatusPill({ status }: { status: string }) {
  const { getVisitStatusStyle } = require("./_design");
  const st = getVisitStatusStyle(status);
  return <Pill label={status} bg={st.bg} textColor={st.text} />;
}

export function PriorityPill({ priority }: { priority: string }) {
  const { getPriorityStyle } = require("./_design");
  const st = getPriorityStyle(priority);
  return <Pill label={priority} bg={st.bg} textColor={st.text} />;
}

/* ───────── STYLES ───────── */

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.bg },
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { flex: 1, paddingHorizontal: space.pad, paddingTop: 4, paddingBottom: 4 },

  /* CARD */
  card: {
    backgroundColor: color.white,
    borderRadius: radius.xxl,
    borderWidth: 1,
    borderColor: color.border,
    ...shadow.card,
  },

  /* PILL */
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6 },
  pillText: { fontSize: font.sm, fontWeight: weight.bold },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: { fontSize: font.sm, fontWeight: weight.bold },

  /* SECTION TITLE */
  sectionTitle: {
    fontSize: font.xl,
    fontWeight: weight.bold,
    color: color.text,
    marginBottom: 10,
    marginTop: 14,
  },

  /* INFO ROW */
  infoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoLabel: { fontSize: font.lg, color: color.muted, width: 100 },
  infoValue: { fontSize: font.lg, fontWeight: weight.semibold, color: color.text, flex: 1 },

  /* HEADER */
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.pad,
    paddingTop: 12,
    paddingBottom: 14,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: color.white,
    borderWidth: 1,
    borderColor: color.border,
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: font.title, fontWeight: weight.bold, color: color.text },
  headerSub: { fontSize: font.sm, color: color.muted, marginTop: 1 },

  /* BOTTOM NAV */
  bottomNav: {
    flexDirection: "row",
    backgroundColor: color.white,
    borderTopWidth: 1,
    borderTopColor: color.borderLight,
    paddingTop: 4,
    paddingBottom: 20,
    paddingHorizontal: 4,
  },
  navItem: { flex: 1, alignItems: "center", paddingVertical: 2, gap: 1 },
  navIconWrap: {
    width: 26, height: 26, borderRadius: 13,
    justifyContent: "center", alignItems: "center",
  },
  navIconWrapActive: {
    backgroundColor: color.orange,
  },
  navLabel: { fontSize: 10, fontWeight: weight.semibold, color: "#9AA6B8" },
  navLabelActive: { color: color.orange, fontWeight: weight.bold },

  /* EMPTY STATE */
  empty: {
    alignItems: "center",
    paddingVertical: 48,
    gap: 6,
  },
  emptyTitle: { fontSize: font.xxl + 1, fontWeight: weight.bold, color: color.text },
  emptySubtitle: { fontSize: font.lg, color: color.muted },
});
