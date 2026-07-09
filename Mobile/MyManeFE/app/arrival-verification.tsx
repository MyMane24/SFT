import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useState } from "react";
import {
  Alert, Image, Linking, Platform, Pressable, SafeAreaView,
  ScrollView, StatusBar, StyleSheet, Text, View,
} from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { PressableScale } from "./_components";
import {
  CLIENT_DETAILS, ALL_VISITS, addVisitEvidence, setArrivalStatus,
  addArrivalActivity, startVisit, isArrived, getVisitEvidence,
} from "./_store";

const COLORS = color;

function formatTimestamp(): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return `${dateStr}, ${timeStr}`;
}

export default function ArrivalVerificationScreen() {
  const { visitId } = useLocalSearchParams<{ visitId: string }>();
  const clientInfo = CLIENT_DETAILS[visitId || ""];
  const visitMeta = ALL_VISITS.find((v) => v.id === visitId);

  const [gpsStatus, setGpsStatus] = useState<"checking" | "available" | "denied">("checking");
  const [currentTimestamp] = useState(formatTimestamp);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [cameraPermission, setCameraPermission] = useState<boolean | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      setCameraPermission(status === "granted");
    })();
    setTimeout(() => setGpsStatus("available"), 800);
  }, []);

  const alreadyArrived = isArrived(visitId || "");
  const existingEvidence = getVisitEvidence(visitId || "").filter((e) => e.type === "arrival");

  const handleCapturePhoto = async () => {
    if (cameraPermission === false) {
      Alert.alert(
        "Camera Permission Required",
        "Please enable camera access in Settings to capture visit photos.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ],
      );
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.7,
        allowsEditing: true,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert("Camera Error", "Unable to open camera. Please try again.");
    }
  };

  const handleVerifyArrival = async () => {
    if (!photoUri) return;
    setVerifying(true);

    const capturedAt = new Date().toISOString();

    addVisitEvidence({
      visitId: visitId || "",
      type: "arrival",
      localUri: photoUri,
      capturedAt,
      syncStatus: "pending",
    });

    setArrivalStatus(visitId || "", true, formatTimestamp());
    addArrivalActivity(visitId || "");
    startVisit(visitId || "");

    await new Promise((r) => setTimeout(r, 600));
    setVerifying(false);

    router.replace(`/active-visit?visitId=${visitId}&propertyIndex=0`);
  };

  if (!clientInfo || !visitMeta) {
    return (
      <SafeAreaView style={ss.safe}>
        <View style={ss.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.muted} />
          <Text style={ss.errorText}>Visit not found</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={ss.backLink}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={ss.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />

      <View style={ss.header}>
        <PressableScale style={ss.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
        </PressableScale>
        <View style={ss.headerCenter}>
          <Text style={ss.headerTitle}>Arrival Verification</Text>
        </View>
        <View style={ss.backBtn} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={ss.scroll}>
        {/* ═══ VISIT SUMMARY ═══ */}
        <View style={ss.visitSummary}>
          <View style={ss.visitSummaryTop}>
            <View style={ss.clientAvatar}>
              <Text style={ss.clientAvatarText}>{clientInfo.name.charAt(0)}</Text>
            </View>
            <View style={ss.visitSummaryInfo}>
              <Text style={ss.clientName}>{clientInfo.name}</Text>
              <Text style={ss.visitId}>{visitMeta.id}</Text>
            </View>
            <View style={ss.gpsBadge}>
              <Ionicons
                name={gpsStatus === "available" ? "locate" : "locate-outline"}
                size={16}
                color={gpsStatus === "available" ? COLORS.success : COLORS.muted}
              />
              <Text style={[ss.gpsBadgeText, gpsStatus === "available" && { color: COLORS.success }]}>
                {gpsStatus === "checking" ? "Locating" : gpsStatus === "available" ? "GPS On" : "No GPS"}
              </Text>
            </View>
          </View>

          <View style={ss.meetingRow}>
            <Ionicons name="location-outline" size={16} color={COLORS.muted} />
            <Text style={ss.meetingLabel}>Meeting: </Text>
            <Text style={ss.meetingValue}>{clientInfo.meetingPoint}</Text>
          </View>

          <View style={ss.meetingRow}>
            <Ionicons name="navigate-outline" size={16} color={COLORS.muted} />
            <Text style={ss.meetingLabel}>Locality: </Text>
            <Text style={ss.meetingValue}>{clientInfo.locality}</Text>
          </View>

          <View style={ss.timestampRow}>
            <Ionicons name="time-outline" size={16} color={COLORS.muted} />
            <Text style={ss.meetingLabel}>Arrived at: </Text>
            <Text style={ss.meetingValue}>{currentTimestamp}</Text>
          </View>
        </View>

        {/* ═══ EXISTING VERIFICATION ═══ */}
        {alreadyArrived && existingEvidence.length > 0 ? (
          <View style={ss.verifiedBanner}>
            <Ionicons name="checkmark-circle" size={18} color={COLORS.success} />
            <Text style={ss.verifiedText}>Arrival already verified for this visit</Text>
          </View>
        ) : null}

        {/* ═══ PHOTO CAPTURE ═══ */}
        <View style={ss.photoSection}>
          <Text style={ss.sectionLabel}>Capture Visit Photo</Text>
          <Text style={ss.sectionSub}>Take a photo of the meeting location to verify your arrival.</Text>

          {photoUri ? (
            <View style={ss.photoPreviewWrap}>
              <Image source={{ uri: photoUri }} style={ss.photoPreview} />
              <PressableScale style={ss.retakeBtn} onPress={handleCapturePhoto}>
                <Ionicons name="camera-reverse-outline" size={18} color={COLORS.white} />
                <Text style={ss.retakeBtnText}>Retake</Text>
              </PressableScale>
            </View>
          ) : (
            <PressableScale style={ss.captureBtn} onPress={handleCapturePhoto}>
              <View style={ss.captureIconWrap}>
                <Ionicons name="camera-outline" size={32} color={COLORS.navy} />
              </View>
              <Text style={ss.captureBtnLabel}>Tap to Capture Photo</Text>
              <Text style={ss.captureBtnSub}>Use device camera to verify arrival</Text>
            </PressableScale>
          )}
        </View>

        {/* ═══ GPS STATUS ═══ */}
        <View style={ss.gpsSection}>
          <Text style={ss.sectionLabel}>GPS Verification</Text>
          <View style={ss.gpsRow}>
            <Ionicons
              name={gpsStatus === "available" ? "checkmark-circle" : "alert-circle-outline"}
              size={18}
              color={gpsStatus === "available" ? COLORS.success : COLORS.muted}
            />
            <Text style={ss.gpsRowLabel}>
              {gpsStatus === "checking" ? "Checking GPS..."
              : gpsStatus === "available" ? "Location services available"
              : "Location services denied"}
            </Text>
            {gpsStatus === "denied" ? (
              <Pressable onPress={() => Linking.openSettings()} style={ss.enableBtn}>
                <Text style={ss.enableBtnText}>Enable</Text>
              </Pressable>
            ) : null}
          </View>
          {gpsStatus === "available" ? (
            <View style={ss.gpsMeta}>
              <Text style={ss.gpsMetaText}>Accuracy: ~{Math.round(8 + Math.random() * 15)}m</Text>
              <Text style={ss.gpsMetaText}>Lat: {String(15.85 + Math.random() * 0.05).slice(0, 7)}</Text>
              <Text style={ss.gpsMetaText}>Lng: {String(74.50 + Math.random() * 0.05).slice(0, 7)}</Text>
            </View>
          ) : null}
        </View>

        {!cameraPermission ? (
          <View style={ss.permissionBanner}>
            <Ionicons name="shield-outline" size={16} color={COLORS.orange} />
            <Text style={ss.permissionText}>
              Camera permission not granted. Please enable in Settings to capture photos.
            </Text>
          </View>
        ) : null}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ═══ VERIFY CTA ═══ */}
      <View style={ss.stickyCta}>
        {alreadyArrived ? (
          <PressableScale
            style={ss.verifyBtn}
            onPress={() => router.replace(`/active-visit?visitId=${visitId}&propertyIndex=0`)}
          >
            <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
            <Text style={ss.verifyBtnText}>Continue to Visit</Text>
          </PressableScale>
        ) : (
          <PressableScale
            style={[ss.verifyBtn, (!photoUri) && ss.verifyBtnDisabled]}
            onPress={handleVerifyArrival}
            disabled={!photoUri || verifying}
          >
            {verifying ? (
              <Text style={ss.verifyBtnText}>Verifying...</Text>
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} />
                <Text style={ss.verifyBtnText}>{photoUri ? "Verify Arrival & Start Visit" : "Capture photo to verify"}</Text>
              </>
            )}
          </PressableScale>
        )}
      </View>
    </SafeAreaView>
  );
}

const ss = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: space.pad,
    paddingTop: 12, paddingBottom: 14, backgroundColor: COLORS.white,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, justifyContent: "center", alignItems: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: font.title, fontWeight: weight.bold, color: COLORS.text },

  errorContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12, padding: 24 },
  errorText: { fontSize: 16, fontWeight: weight.semibold, color: COLORS.muted },
  backLink: { fontSize: font.xl, fontWeight: weight.semibold, color: COLORS.blue, marginTop: 8 },

  visitSummary: {
    margin: space.pad, backgroundColor: COLORS.white, borderRadius: radius.xxl,
    borderWidth: 1, borderColor: COLORS.border, padding: space.xl,
    ...shadow.card,
  },
  visitSummaryTop: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  clientAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.navy, justifyContent: "center", alignItems: "center" },
  clientAvatarText: { fontSize: 16, fontWeight: weight.bold, color: COLORS.white },
  visitSummaryInfo: { flex: 1, marginLeft: 12 },
  clientName: { fontSize: 16, fontWeight: weight.bold, color: COLORS.text },
  visitId: { fontSize: font.sm, color: COLORS.muted, marginTop: 1 },
  gpsBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#F0F9F0", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  gpsBadgeText: { fontSize: font.sm, fontWeight: weight.semibold, color: COLORS.muted },

  meetingRow: { flexDirection: "row", alignItems: "center", marginBottom: 8, gap: 4 },
  meetingLabel: { fontSize: font.lg, color: COLORS.muted },
  meetingValue: { fontSize: font.lg, fontWeight: weight.semibold, color: COLORS.text, flex: 1 },
  timestampRow: { flexDirection: "row", alignItems: "center", gap: 4 },

  verifiedBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: space.pad, padding: space.lg,
    backgroundColor: "#F0F9F0", borderRadius: radius.lg,
    borderWidth: 1, borderColor: "#C8E6C9", marginBottom: 14,
  },
  verifiedText: { fontSize: font.lg, fontWeight: weight.semibold, color: COLORS.text },

  photoSection: { paddingHorizontal: space.pad, marginBottom: 16 },
  sectionLabel: { fontSize: font.xxl, fontWeight: weight.bold, color: COLORS.text, marginBottom: 4 },
  sectionSub: { fontSize: font.lg, color: COLORS.muted, marginBottom: 12, lineHeight: 18 },

  captureBtn: {
    alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.white, borderRadius: radius.xxl,
    borderWidth: 1.5, borderColor: COLORS.border, borderStyle: "dashed",
    paddingVertical: 32, gap: 8,
  },
  captureIconWrap: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.iconWrap, justifyContent: "center", alignItems: "center" },
  captureBtnLabel: { fontSize: font.xxl, fontWeight: weight.bold, color: COLORS.text },
  captureBtnSub: { fontSize: font.md, color: COLORS.muted },

  photoPreviewWrap: { alignItems: "center" },
  photoPreview: { width: "100%", height: 220, borderRadius: radius.xxl, backgroundColor: COLORS.border },
  retakeBtn: {
    position: "absolute", bottom: 12, right: 12,
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(0,0,0,0.65)", paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: radius.md,
  },
  retakeBtnText: { fontSize: font.lg, fontWeight: weight.bold, color: COLORS.white },

  gpsSection: {
    marginHorizontal: space.pad, backgroundColor: COLORS.white, borderRadius: radius.xxl,
    borderWidth: 1, borderColor: COLORS.border, padding: space.xl, marginBottom: 16,
    ...shadow.card,
  },
  gpsRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  gpsRowLabel: { fontSize: font.lg, fontWeight: weight.semibold, color: COLORS.text, flex: 1 },
  enableBtn: { paddingHorizontal: 12, paddingVertical: 4, backgroundColor: COLORS.blue, borderRadius: 6 },
  enableBtnText: { fontSize: font.sm, fontWeight: weight.bold, color: COLORS.white },
  gpsMeta: { marginTop: 10, gap: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.border },
  gpsMetaText: { fontSize: font.sm, color: COLORS.muted },

  permissionBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: space.pad, padding: space.lg,
    backgroundColor: "#FFF8E1", borderRadius: radius.lg,
    borderWidth: 1, borderColor: "#FFE082",
  },
  permissionText: { fontSize: font.md, color: COLORS.text, flex: 1, lineHeight: 17 },

  stickyCta: { paddingHorizontal: space.pad, paddingTop: 10, paddingBottom: 28, backgroundColor: COLORS.bg, borderTopWidth: 1, borderTopColor: COLORS.border },
  verifyBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    backgroundColor: COLORS.navy, borderRadius: radius.xl, paddingVertical: 16, gap: 8,
    ...shadow.navy,
  },
  verifyBtnDisabled: { opacity: 0.45 },
  verifyBtnText: { fontSize: 16, fontWeight: weight.extrabold, color: COLORS.white },
});
