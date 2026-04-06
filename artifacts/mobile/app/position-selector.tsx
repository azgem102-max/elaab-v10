import { useApp, SportType, Player } from "@/context/AppContext";
import { api } from "@/services/api";
import { neu, BG } from "@/constants/neu";
import { OnboardingProgress } from "@/components/onboarding/OnboardingProgress";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEYS } from "@/constants/storageKeys";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SPORT_COLORS: Record<SportType, string> = {
  football: "#2E7D32",
  padel: "#0288D1",
  tennis: "#EF6C00",
};

const SPORT_LABELS: Record<SportType, string> = {
  football: "كرة القدم",
  padel: "بادل",
  tennis: "تنس",
};

const SPORT_ICONS: Record<SportType, "football-outline" | "tennisball-outline" | "tennisball"> = {
  football: "football-outline",
  padel: "tennisball-outline",
  tennis: "tennisball",
};

interface PositionDef {
  key: string;
  label: string;
}

const POSITIONS: Record<SportType, PositionDef[]> = {
  football: [
    { key: "حارس", label: "حارس المرمى" },
    { key: "مدافع", label: "مدافع" },
    { key: "وسط", label: "لاعب وسط" },
    { key: "مهاجم", label: "مهاجم" },
  ],
  padel: [
    { key: "يمين", label: "الجانب الأيمن" },
    { key: "يسار", label: "الجانب الأيسر" },
  ],
  tennis: [
    { key: "خط الخلفية", label: "خط الخلفية" },
    { key: "الشبكة", label: "لاعب الشبكة" },
  ],
};

export default function PositionSelectorScreen() {
  const insets = useSafeAreaInsets();
  const { user, completeOnboarding } = useApp();
  const sports = user?.sports ?? [];
  const [step, setStep] = useState(0);
  const [positions, setPositions] = useState<Partial<Record<SportType, string[]>>>({});
  const [finishing, setFinishing] = useState(false);
  const [saveError, setSaveError] = useState("");
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function navigateAfterOnboarding() {
    const pendingInviteToken = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_INVITE_TOKEN);
    if (pendingInviteToken) {
      await AsyncStorage.removeItem(STORAGE_KEYS.PENDING_INVITE_TOKEN);
      router.replace({ pathname: "/invite/[token]", params: { token: pendingInviteToken } });
    } else {
      router.replace("/(tabs)");
    }
  }

  useEffect(() => {
    if (sports.length === 0) {
      navigateAfterOnboarding();
    }
  }, [sports.length]);

  if (sports.length === 0) { return null; }

  const currentSport = sports[step];
  const sc = SPORT_COLORS[currentSport];
  const sportPositions = POSITIONS[currentSport];
  const isLast = step === sports.length - 1;
  const selectedCount = positions[currentSport]?.length ?? 0;
  const canNext = selectedCount > 0;

  function animateStep(direction: "forward" | "back") {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: direction === "forward" ? -40 : 40, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      slideAnim.setValue(direction === "forward" ? 40 : -40);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }),
      ]).start();
    });
  }

  async function finishOnboarding(updatedUser: Player) {
    setFinishing(true);
    setSaveError("");
    const apiSportProfiles: Record<string, { sport: string; skillLevel: string; position: string }> = {};
    updatedUser.sports.forEach((s) => {
      const sp = updatedUser.sportProfiles[s];
      apiSportProfiles[s] = {
        sport: s,
        skillLevel: sp?.skillLevel ?? "متوسط",
        position: sp?.position ?? "",
      };
    });
    let saved = true;
    try {
      await api.updateProfile({
        sports: updatedUser.sports,
        sportProfiles: apiSportProfiles,
      });
    } catch {
      saved = false;
    }
    if (!saved) {
      setSaveError("تعذّر حفظ البيانات على الخادم. ستُحفظ محلياً.");
      setFinishing(false);
      await completeOnboarding(updatedUser);
      setTimeout(() => navigateAfterOnboarding(), 1500);
      return;
    }
    await completeOnboarding(updatedUser);
    navigateAfterOnboarding();
  }

  async function handleSkip() {
    if (!isLast) {
      animateStep("forward");
      setTimeout(() => setStep((s) => s + 1), 150);
    } else {
      if (user) {
        const updatedProfiles = { ...user.sportProfiles };
        sports.forEach((s) => {
          const posArr = positions[s];
          if (posArr && posArr.length > 0) {
            const posStr = posArr.join(",");
            if (updatedProfiles[s]) {
              updatedProfiles[s] = { ...updatedProfiles[s]!, position: posStr };
            } else {
              updatedProfiles[s] = { sport: s, skillLevel: "متوسط", position: posStr };
            }
          }
        });
        const updatedUser: Player = { ...user, sportProfiles: updatedProfiles };
        await finishOnboarding(updatedUser);
      } else {
        navigateAfterOnboarding();
      }
    }
  }

  async function handleNext() {
    if (!canNext || finishing) return;
    if (!isLast) {
      animateStep("forward");
      setTimeout(() => setStep((s) => s + 1), 150);
    } else {
      if (user) {
        const updatedProfiles = { ...user.sportProfiles };
        sports.forEach((s) => {
          const posArr = positions[s];
          const posStr = posArr ? posArr.join(",") : "";
          if (updatedProfiles[s]) {
            updatedProfiles[s] = { ...updatedProfiles[s]!, position: posStr };
          } else if (posArr && posArr.length > 0) {
            updatedProfiles[s] = { sport: s, skillLevel: "متوسط", position: posStr };
          }
        });
        const updatedUser: Player = { ...user, sportProfiles: updatedProfiles };
        await finishOnboarding(updatedUser);
      } else {
        navigateAfterOnboarding();
      }
    }
  }

  function togglePosition(key: string) {
    setPositions((p) => {
      const current = p[currentSport] ?? [];
      const next = current.includes(key)
        ? current.filter((k) => k !== key)
        : [...current, key];
      return { ...p, [currentSport]: next };
    });
  }

  function getConfirmBtnText() {
    if (finishing) return "";
    if (selectedCount === 0) {
      return isLast ? "تأكيد والبدء" : `التالي: ${SPORT_LABELS[sports[step + 1]]}`;
    }
    if (isLast) {
      return `تأكيد ${selectedCount} ${selectedCount === 1 ? "مركز" : "مراكز"} والبدء`;
    }
    return `تأكيد ${selectedCount} ${selectedCount === 1 ? "مركز" : "مراكز"}`;
  }

  return (
    <View style={[styles.container, { paddingTop: topPad + 16, paddingBottom: botPad + 24 }]}>
      <View style={[styles.progressRow, { paddingHorizontal: 4 }]}>
        <Pressable
          onPress={() => {
            if (step > 0) {
              animateStep("back");
              setTimeout(() => setStep((s) => s - 1), 150);
            } else {
              router.back();
            }
          }}
          style={[styles.backBtn, neu.raisedSm, { backgroundColor: BG }]}
        >
          <Ionicons name="chevron-forward" size={20} color="#212529" />
        </Pressable>
        <OnboardingProgress
          currentStep={3}
          totalSteps={4}
          color={sc}
        />
        <View style={{ width: 42 }} />
      </View>

      <Animated.View style={[styles.sportHeader, { transform: [{ translateY: slideAnim }], opacity: fadeAnim }]}>
        <View style={[styles.sportBadge, { backgroundColor: sc + "15", borderColor: sc + "30", borderWidth: 1 }]}>
          <Ionicons name={SPORT_ICONS[currentSport]} size={18} color={sc} />
          <Text style={[styles.sportStep, { color: sc }]}>
            {SPORT_LABELS[currentSport]}
          </Text>
        </View>
        <Text style={[styles.sportTitle, { color: "#212529" }]}>
          ما مركزك في {SPORT_LABELS[currentSport]}؟
        </Text>
        <Text style={[styles.sportSub, { color: "#6C757D" }]}>
          اختر مركزاً أو أكثر — يساعدك في إيجاد المباريات المناسبة
        </Text>
      </Animated.View>

      <Animated.View style={[styles.positionsList, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        {sportPositions.map((pos) => {
          const selected = positions[currentSport]?.includes(pos.key) ?? false;
          return (
            <Pressable
              key={pos.key}
              style={[
                styles.posRow,
                selected
                  ? { backgroundColor: sc + "15", borderColor: sc + "50", borderWidth: 1.5 }
                  : [neu.raisedSm, { backgroundColor: "#fff", borderColor: "#E9ECEF", borderWidth: 1 }],
              ]}
              onPress={() => togglePosition(pos.key)}
            >
              <View style={[styles.posIndicator, { backgroundColor: selected ? sc : "#CED4DA" }]} />
              <Text style={[styles.posLabel, { color: selected ? sc : "#495057", flex: 1, textAlign: "right" }]}>
                {pos.label}
              </Text>
              {selected && (
                <View style={[styles.checkCircle, { backgroundColor: sc }]}>
                  <Ionicons name="checkmark" size={13} color="#fff" />
                </View>
              )}
            </Pressable>
          );
        })}
      </Animated.View>

      <View style={{ flex: 1 }} />

      {!!saveError && (
        <View style={[styles.saveErrorBox, { backgroundColor: "#EF6C0015" }]}>
          <Ionicons name="cloud-offline-outline" size={14} color="#EF6C00" />
          <Text style={styles.saveErrorText}>{saveError}</Text>
        </View>
      )}

      <Pressable
        style={[
          styles.nextBtn,
          (canNext && !finishing)
            ? { backgroundColor: sc }
            : [neu.inset, { backgroundColor: BG }],
        ]}
        onPress={handleNext}
        disabled={!canNext || finishing}
      >
        {finishing ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            {!isLast && <Ionicons name="chevron-back" size={20} color={canNext ? "#fff" : "#ADB5BD"} />}
            <Text style={[styles.nextBtnText, { color: canNext ? "#fff" : "#ADB5BD" }]}>
              {getConfirmBtnText()}
            </Text>
          </>
        )}
      </Pressable>

      <Pressable style={styles.skipBtn} onPress={handleSkip} disabled={finishing}>
        <Text style={[styles.skipText, { color: "#ADB5BD" }, finishing && { opacity: 0.5 }]}>
          تخطي — يمكنك التحديث لاحقاً
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24, gap: 16 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  backBtn: {
    width: 42, height: 42, borderRadius: 21,
    alignItems: "center", justifyContent: "center",
  },
  sportHeader: { gap: 6, alignItems: "flex-end" },
  sportBadge: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 50, alignSelf: "flex-end",
  },
  sportStep: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  sportTitle: { fontSize: 22, fontFamily: "Cairo_700Bold", textAlign: "right" },
  sportSub: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "right" },
  positionsList: { gap: 10 },
  posRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 18, paddingVertical: 16, borderRadius: 16,
  },
  posIndicator: { width: 11, height: 11, borderRadius: 5.5 },
  posLabel: { fontSize: 15, fontFamily: "Cairo_600SemiBold" },
  checkCircle: {
    width: 22, height: 22, borderRadius: 11,
    alignItems: "center", justifyContent: "center",
  },
  nextBtn: {
    paddingVertical: 16, borderRadius: 50,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    marginTop: 4,
  },
  nextBtnText: { fontSize: 17, fontFamily: "Cairo_700Bold" },
  skipBtn: {
    alignItems: "center", justifyContent: "center",
    paddingVertical: 8,
  },
  skipText: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  saveErrorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
  },
  saveErrorText: { flex: 1, fontSize: 12, fontFamily: "Cairo_600SemiBold", color: "#EF6C00", textAlign: "right" },
});
