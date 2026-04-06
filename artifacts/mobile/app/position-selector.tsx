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
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");
const FIELD_W = width - 48;
const FIELD_H = FIELD_W * 0.62;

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
  x: number;
  y: number;
}

const POSITIONS: Record<SportType, PositionDef[]> = {
  football: [
    { key: "حارس", label: "حارس المرمى", x: 0.5, y: 0.82 },
    { key: "مدافع", label: "مدافع", x: 0.5, y: 0.6 },
    { key: "وسط", label: "لاعب وسط", x: 0.5, y: 0.38 },
    { key: "مهاجم", label: "مهاجم", x: 0.5, y: 0.16 },
  ],
  padel: [
    { key: "يمين", label: "الجانب الأيمن", x: 0.25, y: 0.5 },
    { key: "يسار", label: "الجانب الأيسر", x: 0.75, y: 0.5 },
  ],
  tennis: [
    { key: "خط الخلفية", label: "خط الخلفية", x: 0.5, y: 0.75 },
    { key: "الشبكة", label: "لاعب الشبكة", x: 0.5, y: 0.35 },
  ],
};

function FootballFieldSVG({ color }: { color: string }) {
  const lineColor = color + "55";
  const fieldBg = color + "12";
  return (
    <View style={[fieldStyles.field, { backgroundColor: fieldBg, width: FIELD_W, height: FIELD_H }]}>
      <View style={[fieldStyles.centerLine, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.centerCircle, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.penaltyTop, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.penaltyBottom, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.goalTop, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.goalBottom, { backgroundColor: lineColor }]} />
    </View>
  );
}

function PadelCourtSVG({ color }: { color: string }) {
  const lineColor = color + "55";
  const fieldBg = color + "12";
  return (
    <View style={[fieldStyles.field, { backgroundColor: fieldBg, width: FIELD_W, height: FIELD_H }]}>
      <View style={[fieldStyles.centerLine, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.serviceLineTop, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.serviceLineBottom, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.netLine, { backgroundColor: color, height: 3 }]} />
    </View>
  );
}

function TennisCourtSVG({ color }: { color: string }) {
  const lineColor = color + "55";
  const fieldBg = color + "12";
  return (
    <View style={[fieldStyles.field, { backgroundColor: fieldBg, width: FIELD_W, height: FIELD_H }]}>
      <View style={[fieldStyles.centerLine, { backgroundColor: lineColor }]} />
      <View style={[fieldStyles.serviceLineTop, { backgroundColor: lineColor, top: "35%" }]} />
      <View style={[fieldStyles.serviceLineBottom, { backgroundColor: lineColor, bottom: "35%" }]} />
      <View style={[fieldStyles.netLine, { backgroundColor: color, height: 3 }]} />
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  field: {
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  centerLine: { position: "absolute", left: 0, right: 0, top: "50%", height: 1.5 },
  centerCircle: {
    position: "absolute", width: 60, height: 60, borderRadius: 30,
    left: "50%", top: "50%",
    marginLeft: -30, marginTop: -30,
  },
  penaltyTop: {
    position: "absolute", width: "45%", height: "28%",
    left: "27.5%", top: 0,
  },
  penaltyBottom: {
    position: "absolute", width: "45%", height: "28%",
    left: "27.5%", bottom: 0,
  },
  goalTop: {
    position: "absolute", width: "20%", height: "8%",
    left: "40%", top: 0,
  },
  goalBottom: {
    position: "absolute", width: "20%", height: "8%",
    left: "40%", bottom: 0,
  },
  serviceLineTop: { position: "absolute", left: "10%", right: "10%", top: "30%", height: 1.5 },
  serviceLineBottom: { position: "absolute", left: "10%", right: "10%", bottom: "30%", height: 1.5 },
  netLine: { position: "absolute", left: "10%", right: "10%", top: "50%", marginTop: -1 },
});

function PositionDot({
  pos, isSelected, color, onSelect,
}: {
  pos: PositionDef;
  isSelected: boolean;
  color: string;
  onSelect: () => void;
}) {
  const scale = useRef(new Animated.Value(isSelected ? 1.2 : 1)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: isSelected ? 1.2 : 1,
      tension: 180,
      friction: 10,
      useNativeDriver: true,
    }).start();
  }, [isSelected]);

  function handlePress() {
    Animated.sequence([
      Animated.spring(scale, { toValue: 1.5, tension: 300, friction: 5, useNativeDriver: true }),
      Animated.spring(scale, { toValue: isSelected ? 1 : 1.2, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
    onSelect();
  }

  const left = pos.x * FIELD_W - 28;
  const top = pos.y * FIELD_H - 28;

  return (
    <Pressable
      style={[{ position: "absolute", left, top, zIndex: 10, alignItems: "center" }]}
      hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
      onPress={handlePress}
    >
      <Animated.View
        style={[
          styles.dotWrap,
          isSelected
            ? { backgroundColor: color }
            : { backgroundColor: "#fff" },
          { transform: [{ scale }] },
          isSelected && neu.raisedLg,
        ]}
      >
        {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
      </Animated.View>
      <View
        style={[
          styles.dotLabel,
          {
            backgroundColor: isSelected ? color : "#fff",
          },
        ]}
      >
        <Text style={[styles.dotLabelText, { color: isSelected ? "#fff" : "#6C757D" }]}>
          {pos.key}
        </Text>
      </View>
    </Pressable>
  );
}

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

  function FieldDiagram() {
    if (currentSport === "football") return <FootballFieldSVG color={sc} />;
    if (currentSport === "padel") return <PadelCourtSVG color={sc} />;
    return <TennisCourtSVG color={sc} />;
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
    <View style={[styles.container, { backgroundColor: "transparent", paddingTop: topPad + 16, paddingBottom: botPad + 24 }]}>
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
        <View style={[styles.sportBadge, { backgroundColor: sc + "15" }]}>
          <Ionicons name={SPORT_ICONS[currentSport]} size={20} color={sc} />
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

      <Animated.View style={[styles.fieldContainer, { opacity: fadeAnim }]}>
        <FieldDiagram />
        {sportPositions.map((pos) => (
          <PositionDot
            key={pos.key}
            pos={pos}
            isSelected={positions[currentSport]?.includes(pos.key) ?? false}
            color={sc}
            onSelect={() =>
              setPositions((p) => {
                const current = p[currentSport] ?? [];
                const next = current.includes(pos.key)
                  ? current.filter((k) => k !== pos.key)
                  : [...current, pos.key];
                return { ...p, [currentSport]: next };
              })
            }
          />
        ))}
      </Animated.View>

      <Animated.View style={[styles.positionsList, { opacity: fadeAnim }]}>
        {sportPositions.map((pos) => {
          const selected = positions[currentSport]?.includes(pos.key) ?? false;
          return (
            <Pressable
              key={pos.key}
              style={[
                styles.posRow,
                selected ? [neu.inset, { backgroundColor: sc + "12" }] : [neu.raisedSm, { backgroundColor: "#fff" }],
              ]}
              onPress={() =>
                setPositions((p) => {
                  const current = p[currentSport] ?? [];
                  const next = current.includes(pos.key)
                    ? current.filter((k) => k !== pos.key)
                    : [...current, pos.key];
                  return { ...p, [currentSport]: next };
                })
              }
            >
              <View style={[styles.posIndicator, { backgroundColor: selected ? sc : "#DEE2E6" }]} />
              <Text style={[styles.posLabel, { color: selected ? sc : "#6C757D", flex: 1, textAlign: "right" }]}>
                {pos.label}
              </Text>
              {selected && <Ionicons name="checkmark-circle" size={20} color={sc} />}
            </Pressable>
          );
        })}
      </Animated.View>

      {!!saveError && (
        <View style={[styles.saveErrorBox, { backgroundColor: "#EF6C0015" }]}>
          <Ionicons name="cloud-offline-outline" size={14} color="#EF6C00" />
          <Text style={styles.saveErrorText}>{saveError}</Text>
        </View>
      )}

      <Pressable
        style={[styles.nextBtn, (canNext && !finishing) ? { backgroundColor: sc } : [neu.inset, { backgroundColor: BG }]]}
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
  container: { flex: 1, paddingHorizontal: 24, gap: 14 },
  progressRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  backBtn: {
    width: 42, height: 42, borderRadius: 21,
    alignItems: "center", justifyContent: "center",
  },
  sportHeader: { gap: 6, alignItems: "flex-end" },
  sportBadge: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 50, alignSelf: "flex-end",
  },
  sportStep: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  sportTitle: { fontSize: 22, fontFamily: "Cairo_700Bold", textAlign: "right" },
  sportSub: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "right" },
  fieldContainer: {
    position: "relative", width: FIELD_W, height: FIELD_H,
    alignSelf: "center",
  },
  dotWrap: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: "center", justifyContent: "center",
  },
  dotLabel: {
    marginTop: 4, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 8,
  },
  dotLabelText: { fontSize: 10, fontFamily: "Cairo_600SemiBold" },
  positionsList: { gap: 8 },
  posRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14,
  },
  posIndicator: { width: 10, height: 10, borderRadius: 5 },
  posLabel: { fontSize: 14, fontFamily: "Cairo_600SemiBold" },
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
