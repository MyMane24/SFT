import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, Dimensions, Image, Keyboard, KeyboardAvoidingView,
  Platform, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
} from "react-native";
import { color, font, radius, shadow, space, weight } from "./_design";
import { login, saveToken, saveUser, getToken, getUser, activateEmployee } from "./_api";
import { loadApiVisits, clearUserActivities } from "./_store";

const { width } = Dimensions.get("window");

const COLORS = { ...color, orangeSoft: "#FFF0E6", background: "#FBFCFF", paleBlue: "#EDF3FC", error: "#C93A3A" };

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const passwordRef = useRef<TextInput>(null);

  const [showActivate, setShowActivate] = useState(false);
  const [actEmail, setActEmail] = useState("");
  const [actMobile, setActMobile] = useState("");
  const [actPassword, setActPassword] = useState("");
  const [actConfirm, setActConfirm] = useState("");
  const [actShowPassword, setActShowPassword] = useState(false);
  const [actLoading, setActLoading] = useState(false);
  const [actError, setActError] = useState("");
  const [actSuccess, setActSuccess] = useState("");
  const actMobileRef = useRef<TextInput>(null);
  const actPasswordRef = useRef<TextInput>(null);
  const actConfirmRef = useRef<TextInput>(null);

  useEffect(() => {
    (async () => {
      const token = await getToken();
      const user = await getUser();
      if (token && user) {
        await loadApiVisits(token);
        router.replace("/dashboard");
      } else {
        setCheckingSession(false);
      }
    })();
  }, []);

  const handleLogin = async () => {
    Keyboard.dismiss();
    setError("");
    if (!email.trim()) { setError("Please enter your company email"); return; }
    if (!email.trim().includes("@")) { setError("Please enter a valid email address"); return; }
    if (!password.trim()) { setError("Please enter your password"); return; }
    setLoading(true);
    try {
      const res = await login(email.trim(), password);
      if (res.roleName !== "FieldAssociate") {
        setError("Access denied. Only Field Associates can use this app.");
        setLoading(false);
        return;
      }
      await Promise.all([saveToken(res.token), saveUser(res)]);
      await clearUserActivities();
      await loadApiVisits(res.token);
      setLoading(false);
      router.replace("/dashboard");
    } catch (e: any) {
      const status = e.status;
      if (status === 401) {
        setError(e.message || "Invalid email or password. Please try again.");
      } else if (status === 403) {
        setError("Access denied. Your account does not have permission to use this app.");
      } else if (status) {
        setError("Login failed. Please try again.");
      } else {
        setError("Cannot reach server. Please check your connection.");
      }
      setLoading(false);
    }
  };

  const handleActivate = async () => {
    Keyboard.dismiss();
    setActError("");
    setActSuccess("");
    if (!actEmail.trim()) { setActError("Please enter your company email"); return; }
    if (!actEmail.trim().includes("@")) { setActError("Please enter a valid email address"); return; }
    if (!actMobile.trim()) { setActError("Please enter your registered mobile number"); return; }
    if (!actPassword.trim()) { setActError("Please enter a new password"); return; }
    if (actPassword.trim().length < 6) { setActError("Password must be at least 6 characters"); return; }
    if (actPassword.trim() !== actConfirm.trim()) { setActError("Passwords do not match"); return; }
    setActLoading(true);
    try {
      await activateEmployee(actEmail.trim(), actMobile.trim(), actPassword.trim());
      setActSuccess("Account activated successfully! You can now sign in.");
      setActEmail("");
      setActMobile("");
      setActPassword("");
      setActConfirm("");
      setTimeout(() => {
        setShowActivate(false);
        setActSuccess("");
      }, 2000);
    } catch (e: any) {
      const status = e.status;
      if (status === 404) {
        setActError("No account found with this email. Please contact your Ops Head.");
      } else if (status === 409) {
        setActError("This account is already activated. Please sign in.");
      } else if (status === 400) {
        setActError(e.message || "Invalid input. Please check your details.");
      } else if (status === 401) {
        setActError("This account is inactive. Please contact your administrator.");
      } else if (status) {
        setActError("Activation failed. Please try again.");
      } else {
        setActError("Cannot reach server. Please check your connection.");
      }
    } finally {
      setActLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.background }}>
          <ActivityIndicator size="large" color={COLORS.orange} />
          <Text style={{ marginTop: 16, fontSize: 15, color: COLORS.muted }}>Checking session...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.screen}>
          {/* ═══ HERO ═══ */}
          <View style={styles.hero}>
            <View style={styles.brandBlock}>
              <Image source={require("../assets/images/mymane-logo.png")} style={styles.logoImage} resizeMode="contain" />
            </View>
            <View style={styles.skylineContainer}>
              {[{ h: 40, l: 6, w: 18 }, { h: 60, l: 28, w: 22 }, { h: 92, l: 54, w: 20, windows: [{ t: 14, l: 4 }, { t: 14, r: 4 }, { t: 34, l: 4 }, { t: 34, r: 4 }, { t: 54, l: 4 }, { t: 54, r: 4 }] }, { h: 120, l: 78, w: 24, windows: [{ t: 16, l: 5 }, { t: 16, r: 5 }, { t: 38, l: 5 }, { t: 38, r: 5 }, { t: 60, l: 5 }, { t: 60, r: 5 }, { t: 82, l: 5 }, { t: 82, r: 5 }] }, { h: 72, l: 108, w: 24 }, { h: 46, l: 138, w: 18 }, { h: 84, l: 162, w: 22, windows: [{ t: 12, l: 4 }, { t: 12, r: 4 }, { t: 32, l: 4 }, { t: 32, r: 4 }, { t: 52, l: 4 }, { t: 52, r: 4 }] }, { h: 52, l: 190, w: 20 }, { h: 34, l: 216, w: 14 }, { h: 20, l: 236, w: 12 }].map((b, i) => (
                <View key={i} style={[styles.skyBuilding, { height: b.h, left: b.l, width: b.w }]}>
                  {(b as any).windows?.map((win: any, wi: number) => (
                    <View key={wi} style={[styles.skyWindow, { top: win.t, left: win.l, right: win.r }]} />
                  ))}
                </View>
              ))}
            </View>
            <View style={styles.executiveWrapper}>
              <Image source={require("../assets/images/field-hero.png")} style={styles.executiveImage} />
            </View>
            <View style={styles.locationPin}>
              <View style={styles.pinShadow} />
              <Ionicons name="location" size={28} color={COLORS.orange} />
            </View>
            <View style={styles.waveOne} />
            <View style={styles.waveTwo} />
          </View>

          {/* ═══ CONTENT ═══ */}
          <ScrollView style={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {!showActivate ? (
              <>
                <Text style={styles.heading}>Ready for the field?</Text>
                <Text style={styles.subtitle}>Sign in to manage your visits, clients{"\n"}and on-site tasks.</Text>

                {error ? (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle-outline" size={15} color={COLORS.error} />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                <Text style={styles.label}>Company Email</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="mail-outline" size={20} color={COLORS.muted} />
                  <TextInput style={[styles.input, { marginLeft: 10 }]} placeholder="Enter company email" placeholderTextColor="#98A4B7" keyboardType="email-address" autoCapitalize="none" returnKeyType="next" value={email} editable={!loading} onChangeText={(text) => { setEmail(text); if (error) setError(""); }} onSubmitEditing={() => passwordRef.current?.focus()} blurOnSubmit={false} />
                </View>

                <Text style={[styles.label, styles.passwordLabel]}>Password</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="lock-closed-outline" size={20} color={COLORS.muted} />
                  <TextInput ref={passwordRef} style={[styles.input, styles.passwordInput]} placeholder="Enter your password" placeholderTextColor="#98A4B7" secureTextEntry={!showPassword} returnKeyType="done" value={password} editable={!loading} onChangeText={(text) => { setPassword(text); if (error) setError(""); }} onSubmitEditing={handleLogin} />
                  <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)} style={styles.eyeButton} disabled={loading}>
                    <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={22} color={COLORS.muted} />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.forgotButton} disabled={loading}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>

                <Pressable style={({ pressed }) => [styles.signInButton, loading && styles.signInButtonDisabled, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]} onPress={handleLogin} disabled={loading}>
                  {loading ? <ActivityIndicator color={COLORS.white} size="small" /> : (
                    <View style={styles.signInInner}>
                      <Text style={styles.signInText}>Sign in securely</Text>
                      <Ionicons name="arrow-forward" size={22} color={COLORS.white} />
                    </View>
                  )}
                </Pressable>

                <TouchableOpacity style={styles.activateLink} onPress={() => { setShowActivate(true); setError(""); }} disabled={loading}>
                  <Text style={styles.activateLinkText}>First time here? <Text style={styles.activateLinkBold}>Activate account</Text></Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.heading}>Activate Account</Text>
                <Text style={styles.subtitle}>Set up your password to start using the app.</Text>

                {actError ? (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle-outline" size={15} color={COLORS.error} />
                    <Text style={styles.errorText}>{actError}</Text>
                  </View>
                ) : null}

                {actSuccess ? (
                  <View style={styles.successBox}>
                    <Ionicons name="checkmark-circle-outline" size={15} color="#059669" />
                    <Text style={styles.successText}>{actSuccess}</Text>
                  </View>
                ) : null}

                <Text style={styles.label}>Official MyMane Email</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="mail-outline" size={20} color={COLORS.muted} />
                  <TextInput style={[styles.input, { marginLeft: 10 }]} placeholder="you@mymane.com" placeholderTextColor="#98A4B7" keyboardType="email-address" autoCapitalize="none" returnKeyType="next" value={actEmail} editable={!actLoading} onChangeText={(text) => { setActEmail(text); if (actError) setActError(""); }} onSubmitEditing={() => actMobileRef.current?.focus()} blurOnSubmit={false} />
                </View>

                <Text style={[styles.label, styles.passwordLabel]}>Mobile Number</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="call-outline" size={20} color={COLORS.muted} />
                  <TextInput ref={actMobileRef} style={[styles.input, { marginLeft: 10 }]} placeholder="Enter your mobile number" placeholderTextColor="#98A4B7" keyboardType="phone-pad" returnKeyType="next" value={actMobile} editable={!actLoading} onChangeText={(text) => { setActMobile(text); if (actError) setActError(""); }} onSubmitEditing={() => actPasswordRef.current?.focus()} blurOnSubmit={false} />
                </View>

                <Text style={[styles.label, styles.passwordLabel]}>New Password</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="lock-closed-outline" size={20} color={COLORS.muted} />
                  <TextInput ref={actPasswordRef} style={[styles.input, styles.passwordInput]} placeholder="Create a password" placeholderTextColor="#98A4B7" secureTextEntry={!actShowPassword} returnKeyType="next" value={actPassword} editable={!actLoading} onChangeText={(text) => { setActPassword(text); if (actError) setActError(""); }} onSubmitEditing={() => actConfirmRef.current?.focus()} blurOnSubmit={false} />
                  <TouchableOpacity onPress={() => setActShowPassword((prev) => !prev)} style={styles.eyeButton} disabled={actLoading}>
                    <Ionicons name={actShowPassword ? "eye-outline" : "eye-off-outline"} size={22} color={COLORS.muted} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.label, styles.passwordLabel]}>Confirm Password</Text>
                <View style={styles.inputBox}>
                  <Ionicons name="lock-closed-outline" size={20} color={COLORS.muted} />
                  <TextInput ref={actConfirmRef} style={[styles.input, styles.passwordInput]} placeholder="Re-enter password" placeholderTextColor="#98A4B7" secureTextEntry={!actShowPassword} returnKeyType="done" value={actConfirm} editable={!actLoading} onChangeText={(text) => { setActConfirm(text); if (actError) setActError(""); }} onSubmitEditing={handleActivate} />
                </View>

                <Pressable style={({ pressed }) => [styles.signInButton, actLoading && styles.signInButtonDisabled, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]} onPress={handleActivate} disabled={actLoading}>
                  {actLoading ? <ActivityIndicator color={COLORS.white} size="small" /> : (
                    <View style={styles.signInInner}>
                      <Text style={styles.signInText}>Activate account</Text>
                      <Ionicons name="checkmark-circle-outline" size={22} color={COLORS.white} />
                    </View>
                  )}
                </Pressable>

                <TouchableOpacity style={styles.activateLink} onPress={() => { setShowActivate(false); setActError(""); setActSuccess(""); }} disabled={actLoading}>
                  <Text style={styles.activateLinkText}>Already activated? <Text style={styles.activateLinkBold}>Sign in</Text></Text>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.featuresRow}>
              <FeatureItem icon="briefcase-outline" title="Assigned Visits" subtitle={"View and plan\nyour visits"} />
              <View style={styles.featureDivider} />
              <FeatureItem icon="clipboard-outline" title="On-site Tasks" subtitle={"Update tasks and\nshare reports"} />
              <View style={styles.featureDivider} />
              <FeatureItem icon="people-outline" title="Client Management" subtitle={"Track clients and\ninteractions"} />
            </View>

            <View style={styles.footer}>
              <Ionicons name="shield-checkmark-outline" size={17} color={COLORS.orange} />
              <Text style={styles.footerText}>Secure access for authorized field teams</Text>
            </View>
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FeatureItem({ icon, title, subtitle }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle: string }) {
  return (
    <View style={styles.featureItem}>
      <Ionicons name={icon} size={24} color={COLORS.blue} />
      <Text style={styles.featureTitle} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
      <Text style={styles.featureSubtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: COLORS.background },

  hero: { height: 220, backgroundColor: "#FEFCF8", overflow: "hidden", position: "relative" },
  brandBlock: {
    position: "absolute", left: 28, top: 18, zIndex: 10,
    backgroundColor: COLORS.navy, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8,
    shadowColor: COLORS.navy, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 4,
  },
  logoImage: { width: 116, height: 44 },
  skylineContainer: { position: "absolute", left: 0, right: 0, bottom: 0, height: 130 },
  skyBuilding: { position: "absolute", bottom: 0, backgroundColor: "#DCE8FA", borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  skyWindow: { position: "absolute", width: 5, height: 5, borderRadius: 1, backgroundColor: "#C4D5EE" },
  executiveWrapper: { position: "absolute", right: 18, bottom: 8, width: 145, height: 195, overflow: "hidden", zIndex: 3 },
  executiveImage: { position: "absolute", left: -58, top: -70, width: 260, height: 340 },
  locationPin: {
    position: "absolute", right: 78, bottom: 200, zIndex: 5, alignItems: "center", justifyContent: "center",
    shadowColor: COLORS.orange, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 6, elevation: 3,
  },
  pinShadow: { position: "absolute", width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.orange, opacity: 0.15, top: 2 },
  waveOne: { position: "absolute", width: width * 1.4, height: 90, borderRadius: width, backgroundColor: "#FDF0E6", left: -100, bottom: -58, transform: [{ rotate: "-3deg" }] },
  waveTwo: { position: "absolute", width: width * 1.45, height: 85, borderRadius: width, backgroundColor: COLORS.background, left: -55, bottom: -72, transform: [{ rotate: "3deg" }] },

  content: { flex: 1, paddingHorizontal: 28, paddingTop: 14 },
  heading: { fontSize: 28, lineHeight: 34, fontWeight: weight.extrabold, color: COLORS.text, letterSpacing: -0.5 },
  subtitle: { marginTop: 6, fontSize: 14, lineHeight: 20, color: COLORS.muted },
  errorBox: { marginTop: 10, minHeight: 32, borderRadius: 10, backgroundColor: "#FFF1F1", flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 7, borderWidth: 1, borderColor: "#FFD6D6" },
  errorText: { flex: 1, fontSize: font.md, color: COLORS.error, fontWeight: weight.normal },

  label: { marginTop: 18, marginBottom: 6, fontSize: font.lg, fontWeight: weight.bold, color: COLORS.text, letterSpacing: 0.2 },
  passwordLabel: { marginTop: 14 },
  inputBox: {
    height: 52, borderWidth: 1, borderColor: COLORS.border, borderRadius: radius.lg,
    backgroundColor: COLORS.white, paddingHorizontal: 14, flexDirection: "row", alignItems: "center",
    shadowColor: COLORS.navy, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  countryCode: { fontSize: 15, fontWeight: weight.bold, color: COLORS.blue, letterSpacing: 0.3 },
  inputDivider: { width: 1, height: 22, backgroundColor: COLORS.border, marginHorizontal: 12 },
  input: { flex: 1, fontSize: 15, color: COLORS.text, paddingVertical: 0 },
  passwordInput: { marginLeft: 10 },
  eyeButton: { padding: 6 },
  forgotButton: { alignSelf: "flex-end", marginTop: 8 },
  forgotText: { fontSize: font.lg, fontWeight: weight.semibold, color: COLORS.orange, letterSpacing: 0.2 },

  signInButton: {
    height: 54, marginTop: 22, borderRadius: radius.lg, backgroundColor: COLORS.orange,
    justifyContent: "center", alignItems: "center",
    shadowColor: COLORS.orange, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 4,
  },
  signInButtonDisabled: { opacity: 0.65 },
  signInInner: { flexDirection: "row", alignItems: "center", gap: 12 },
  signInText: { color: COLORS.white, fontSize: 16, fontWeight: weight.bold, letterSpacing: 0.3 },

  featuresRow: {
    marginTop: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: 16, paddingHorizontal: 6, backgroundColor: COLORS.white, borderRadius: radius.xl,
    borderWidth: 1, borderColor: "#EDF1F7",
    shadowColor: COLORS.navy, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  featureItem: { flex: 1, alignItems: "center" },
  featureDivider: { width: 1, height: 36, backgroundColor: "#E8ECF3" },
  featureTitle: { marginTop: 6, fontSize: 11, fontWeight: weight.bold, color: COLORS.text, textAlign: "center", letterSpacing: 0.2 },
  featureSubtitle: { marginTop: 2, fontSize: 9.5, lineHeight: 12, color: COLORS.muted, textAlign: "center" },

  activateLink: { alignSelf: "center", marginTop: 14, paddingVertical: 6 },
  activateLinkText: { fontSize: 13, color: COLORS.muted },
  activateLinkBold: { color: COLORS.orange, fontWeight: weight.semibold },
  successBox: { marginTop: 10, minHeight: 32, borderRadius: 10, backgroundColor: "#ECFDF5", flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 7, borderWidth: 1, borderColor: "#A7F3D0" },
  successText: { flex: 1, fontSize: font.md, color: "#059669", fontWeight: weight.normal },

  footer: { marginTop: 16, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingBottom: 8 },
  footerText: { fontSize: 10.5, color: "#91A0B5", letterSpacing: 0.2 },
});
