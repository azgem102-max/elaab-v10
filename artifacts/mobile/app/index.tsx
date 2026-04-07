import { useApp } from "@/context/AppContext";
import { neu } from "@/constants/neu";
import themeColors from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");
const c = themeColors.light;

const SPORTS = [
  { label: "كرة القدم", icon: "football-outline" as const, color: c.football, bg: c.footballContainer, delay: 0 },
  { label: "بادل", icon: "tennisball-outline" as const, color: c.padel, bg: c.padelContainer, delay: 120 },
  { label: "تنس", icon: "tennisball" as const, color: c.tennis, bg: c.tennisContainer, delay: 240 },
];

function SportCard({ sport, index }: { sport: typeof SPORTS[0]; index: number }) {
  const translateY = useRef(new Animated.Value(50)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        tension: 60,
        friction: 9,
        delay: 350 + sport.delay,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 400,
        delay: 350 + sport.delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  function handlePressIn() {
    Animated.spring(pressScale, { toValue: 0.93, tension: 300, friction: 10, useNativeDriver: true }).start();
  }

  function handlePressOut() {
    Animated.spring(pressScale, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }).start();
  }

  const rotation = index === 0 ? "-8deg" : index === 2 ? "8deg" : "0deg";
  const marginTop = index === 1 ? -12 : 8;

  return (
    <Pressable onPressIn={handlePressIn} onPressOut={handlePressOut}>
      <Animated.View
        style={[
          styles.sportCard,
          neu.raised,
          {
            backgroundColor: sport.bg,
            transform: [{ rotate: rotation }, { translateY }, { scale: pressScale }],
            marginTop,
            opacity,
            width: (width - 96) / 3,
            borderWidth: 1.5,
            borderColor: sport.color + "55",
            shadowColor: sport.color,
            shadowOpacity: 0.18,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          },
        ]}
      >
        <View style={[styles.sportIconWrap, { borderRadius: 18, backgroundColor: sport.color + "22" }]}>
          <Ionicons name={sport.icon} size={32} color={sport.color} />
        </View>
        <Text style={[styles.sportLabel, { color: "#212529" }]}>{sport.label}</Text>
      </Animated.View>
    </Pressable>
  );
}

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { isOnboarded } = useApp();

  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(-30)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const featuresOpacity = useRef(new Animated.Value(0)).current;
  const btnTranslateY = useRef(new Animated.Value(40)).current;
  const btnOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isOnboarded) {
      router.replace("/(tabs)");
      return;
    }

    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, { toValue: 1, tension: 70, friction: 8, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(titleTranslateY, { toValue: 0, duration: 350, useNativeDriver: true }),
        Animated.timing(titleOpacity, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(taglineOpacity, { toValue: 1, duration: 500, delay: 100, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(featuresOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.spring(btnTranslateY, { toValue: 0, tension: 60, friction: 10, useNativeDriver: true }),
        Animated.timing(btnOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
    ]).start();
  }, [isOnboarded]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: "transparent", paddingTop: topPad, paddingBottom: botPad + 24 }]}>
      <Animated.View style={[styles.topSection, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
        <View style={[styles.logoWrap, neu.raisedLg, { backgroundColor: "#fff" }]}>
          <LinearGradient
            colors={[c.footballContainer, c.padelContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoInner}
          >
            <Text style={[styles.logoText, { color: c.football }]}>ع</Text>
          </LinearGradient>
        </View>
      </Animated.View>

      <Animated.View style={[styles.titleSection, { opacity: titleOpacity, transform: [{ translateY: titleTranslateY }] }]}>
        <Text style={[styles.appName, { color: c.foreground, textShadowColor: c.football + "44", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 }]}>
          العب
        </Text>
        <Text style={[styles.tagline, { color: c.mutedForeground }]}>
          مجتمع الرياضة الموثوق في المملكة
        </Text>
        <Animated.Text style={[styles.description, { color: c.mutedForeground, opacity: taglineOpacity }]}>
          منصة لتنظيم المباريات الرياضية مع الأصدقاء
        </Animated.Text>
      </Animated.View>

      <View style={styles.cardsRow}>
        {SPORTS.map((sport, i) => (
          <SportCard key={i} sport={sport} index={i} />
        ))}
      </View>

      <Animated.View style={[styles.features, { opacity: featuresOpacity }]}>
        {[
          { icon: "shield-checkmark-outline" as const, text: "مؤشر الموثوقية™", color: c.football },
          { icon: "wallet-outline" as const, text: "دفتر القطة", color: c.padel },
          { icon: "people-outline" as const, text: "مجتمع اللاعبين", color: c.tennis },
        ].map((f, i) => (
          <View key={i} style={[styles.featureRow, neu.raisedSm, { backgroundColor: c.surfaceContainerLowest }]}>
            <Text style={[styles.featureText, { color: c.foreground }]}>{f.text}</Text>
            <View style={[styles.featureIcon, { borderRadius: 14, backgroundColor: f.color + "22" }]}>
              <Ionicons name={f.icon} size={20} color={f.color} />
            </View>
          </View>
        ))}
      </Animated.View>

      <Animated.View style={[styles.startButtonWrap, { opacity: btnOpacity, transform: [{ translateY: btnTranslateY }] }]}>
        <Pressable
          style={styles.startButton}
          onPress={() => router.push("/phone")}
        >
          <LinearGradient
            colors={[c.football, "#1B7E3C", c.primaryLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.startButtonGradient}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name="rocket-outline" size={20} color="rgba(255,255,255,0.9)" />
              <Text style={styles.startButtonText}>ابدأ الآن</Text>
            </View>
            <View style={styles.startArrow}>
              <Ionicons name="chevron-back-outline" size={20} color={c.football} />
            </View>
          </LinearGradient>
        </Pressable>
        <Text style={[styles.disclaimer, { color: c.muted }]}>
          بالمتابعة، أنت توافق على شروط الاستخدام وسياسة الخصوصية
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  topSection: { alignItems: "center", marginTop: 16 },
  titleSection: { alignItems: "center", gap: 4 },
  logoWrap: {
    width: 90, height: 90, borderRadius: 45,
    alignItems: "center", justifyContent: "center",
  },
  logoInner: {
    width: 72, height: 72, borderRadius: 36,
    alignItems: "center", justifyContent: "center",
  },
  logoText: { fontSize: 38, fontFamily: "Cairo_900Black" },
  appName: { fontSize: 76, fontFamily: "Cairo_900Black", letterSpacing: -2, lineHeight: 90 },
  tagline: { fontSize: 15, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 24 },
  description: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 20, marginTop: 2 },
  cardsRow: { flexDirection: "row", gap: 12, alignItems: "center", justifyContent: "center" },
  sportCard: {
    paddingVertical: 26,
    borderRadius: 26,
    alignItems: "center",
    gap: 10,
  },
  sportIconWrap: {
    width: 58, height: 58,
    alignItems: "center", justifyContent: "center",
  },
  sportLabel: { fontSize: 11, fontFamily: "Cairo_700Bold", textAlign: "center" },
  features: { width: "100%", gap: 10 },
  featureRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 18, paddingVertical: 14,
    borderRadius: 18,
  },
  featureIcon: {
    width: 40, height: 40,
    alignItems: "center", justifyContent: "center",
  },
  featureText: { fontSize: 16, fontFamily: "Cairo_600SemiBold", lineHeight: 24 },
  startButtonWrap: { width: "100%", gap: 12, alignItems: "center" },
  startButton: {
    width: "100%", borderRadius: 24, overflow: "hidden",
  },
  startButtonGradient: {
    width: "100%", height: 56,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  startButtonText: { fontSize: 18, fontFamily: "Cairo_700Bold", color: "#fff" },
  startArrow: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
  },
  disclaimer: { fontSize: 11, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 18 },
});
