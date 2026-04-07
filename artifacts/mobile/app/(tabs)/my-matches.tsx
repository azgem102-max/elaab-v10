import { useApp } from "@/context/AppContext";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { GlassScreenHeader } from "@/components/glass/GlassScreenHeader";
import { EmptyState } from "@/components/EmptyState";
import { StatBadge } from "@/components/StatBadge";
import { MatchCard } from "@/components/glass/MatchCard";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";


export default function MyMatchesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches, user, refreshMatches } = useApp();
  const currentUserId = user?.id ?? "";
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 84 : insets.bottom + 60;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 320, useNativeDriver: true }).start();
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshMatches();
    }, [refreshMatches])
  );

  const myMatches = matches.filter((m) => m.joinedByCurrentUser);
  const upcoming = myMatches.filter((m) => m.status !== "completed" && m.status !== "cancelled");
  const past = myMatches.filter((m) => m.status === "completed" || m.status === "cancelled");
  const organized = myMatches.filter((m) => m.organizerId === currentUserId);
  const displayed = tab === "upcoming" ? upcoming : past;

  const pastWithKnownAttendance = past.filter((m) =>
    m.players.some((p) => p.id === currentUserId && p.attendance !== "pending")
  );
  const totalPresent = pastWithKnownAttendance.filter((m) =>
    m.players.some((p) => p.id === currentUserId && p.attendance === "present")
  ).length;
  const attendanceRate = pastWithKnownAttendance.length > 0
    ? Math.round((totalPresent / pastWithKnownAttendance.length) * 100)
    : 0;

  const tabAnim = useRef(new Animated.Value(tab === "upcoming" ? 0 : 1)).current;
  useEffect(() => {
    Animated.spring(tabAnim, {
      toValue: tab === "upcoming" ? 0 : 1,
      useNativeDriver: false,
      tension: 80,
      friction: 10,
    }).start();
  }, [tab]);

  return (
    <Animated.View style={[styles.container, { backgroundColor: "transparent", opacity: fadeAnim }]}>
      <GlassScreenHeader style={{ paddingTop: topPad + 12, paddingHorizontal: 20, gap: 14, paddingBottom: 8 }}>
        <Text style={[styles.title, { color: colors.onSurface }]}>مبارياتي</Text>

        <View style={[styles.summaryBar, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
          <StatBadge variant="card" size="lg" icon="calendar-outline" value={upcoming.length} label="قادمة" color={colors.primary} />
          <View style={[styles.summaryDivider, { backgroundColor: colors.outline + "30" }]} />
          <StatBadge variant="card" size="lg" icon="shield-outline" value={organized.length} label="كمنظّم" color={colors.tertiary} />
          <View style={[styles.summaryDivider, { backgroundColor: colors.outline + "30" }]} />
          <StatBadge variant="card" size="lg" icon="checkmark-circle-outline" value={`${attendanceRate}%`} label="الحضور" color={colors.success} />
        </View>

        <View style={[styles.tabContainer, { backgroundColor: colors.surfaceContainerHigh }]}>
          <Animated.View
            style={[
              styles.tabIndicator,
              {
                backgroundColor: colors.primary,
                left: tabAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["3%", "53%"],
                }),
              },
            ]}
          />
          {[
            { key: "upcoming" as const, label: "القادمة", count: upcoming.length },
            { key: "past" as const, label: "السابقة", count: past.length },
          ].map((t) => (
            <Pressable
              key={t.key}
              style={styles.tabBtn}
              onPress={() => setTab(t.key)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: tab === t.key ? "#fff" : colors.onSurfaceVariant },
                ]}
              >
                {t.label}
              </Text>
              <View
                style={[
                  styles.tabCountBadge,
                  {
                    backgroundColor:
                      tab === t.key ? "rgba(255,255,255,0.25)" : colors.surfaceContainerHigh,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.tabCountText,
                    { color: tab === t.key ? "#fff" : colors.onSurfaceVariant },
                  ]}
                >
                  {t.count}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </GlassScreenHeader>

      <FlatList
        data={displayed}
        keyExtractor={(m) => m.id}
        contentContainerStyle={[styles.list, { paddingBottom: botPad }]}
        showsVerticalScrollIndicator={false}
        windowSize={10}
        maxToRenderPerBatch={8}
        initialNumToRender={8}
        removeClippedSubviews={Platform.OS === "android"}
        ListEmptyComponent={<MyMatchesEmptyState tab={tab} />}
        renderItem={({ item }) => {
          const myPlayer = item.players.find((p) => p.id === currentUserId);
          const attended = myPlayer?.attendance === "present";
          const absent = myPlayer?.attendance === "absent";
          const hasAttendance = tab === "past" && (attended || absent);

          return (
            <View style={styles.cardSpacing}>
              <MatchCard
                match={item}
                variant="full"
                onPress={() => router.push({ pathname: "/match-details", params: { id: item.id } })}
              />
              {tab === "past" && (
                <View style={styles.pastActionsRow}>
                  {hasAttendance && (
                    <View
                      style={[
                        styles.attendanceBadge,
                        {
                          backgroundColor: attended ? colors.success + "20" : colors.destructive + "18",
                          borderColor: attended ? colors.success + "50" : colors.destructive + "40",
                        },
                      ]}
                    >
                      <Ionicons
                        name={attended ? "checkmark-circle" : "close-circle"}
                        size={16}
                        color={attended ? colors.success : colors.destructive}
                      />
                      <Text
                        style={[
                          styles.attendanceBadgeText,
                          { color: attended ? colors.success : colors.destructive, fontSize: 13 },
                        ]}
                      >
                        {attended ? "حضرت ✓" : "غبت"}
                      </Text>
                    </View>
                  )}
                  {item.status === "completed" && (
                    item.hasRated ? (
                      <View
                        style={[styles.ratingBtn, { backgroundColor: colors.surfaceContainerLow, marginLeft: "auto", opacity: 0.6 }]}
                      >
                        <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                        <Text style={[styles.ratingBtnText, { color: colors.success }]}>تم التقييم ✓</Text>
                      </View>
                    ) : (
                      <Pressable
                        style={[styles.ratingBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow, marginLeft: "auto" }]}
                        onPress={() => router.push({ pathname: "/post-match-rating", params: { id: item.id } })}
                      >
                        <Ionicons name="star-outline" size={15} color={colors.primary} />
                        <Text style={[styles.ratingBtnText, { color: colors.primary }]}>تقييم المباراة</Text>
                      </Pressable>
                    )
                  )}
                </View>
              )}
            </View>
          );
        }}
      />
    </Animated.View>
  );
}

function MyMatchesEmptyState({ tab }: { tab: "upcoming" | "past" }) {
  return (
    <EmptyState
      icon={tab === "upcoming" ? "calendar-outline" : "time-outline"}
      title={tab === "upcoming" ? "لا توجد مباريات قادمة" : "لا توجد مباريات سابقة"}
      description={
        tab === "upcoming"
          ? "انضم لمباراة أو أنشئ واحدة وابدأ رحلتك الرياضية"
          : "مباراتك المنتهية ستظهر هنا لمراجعة أدائك"
      }
      actions={
        tab === "upcoming"
          ? [{ label: "استعرض المباريات", icon: "search-outline", onPress: () => router.push("/(tabs)/explore") }]
          : undefined
      }
    />
  );
}


const styles = StyleSheet.create({
  container: { flex: 1 },
  title: { fontSize: 26, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 36 },

  summaryBar: {
    flexDirection: "row",
    borderRadius: 20,
    padding: 14,
    alignItems: "center",
    justifyContent: "space-around",
  },
  summaryDivider: { width: 1, height: 36, marginHorizontal: 4 },

  tabContainer: {
    flexDirection: "row",
    borderRadius: 30,
    padding: 4,
    position: "relative",
  },
  tabIndicator: {
    position: "absolute",
    top: 4,
    width: "47%",
    bottom: 4,
    borderRadius: 26,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    gap: 6,
    borderRadius: 26,
    zIndex: 1,
  },
  tabText: { fontSize: 13, fontFamily: "Cairo_700Bold" },
  tabCountBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  tabCountText: { fontSize: 11, fontFamily: "Cairo_700Bold" },

  list: { paddingHorizontal: 16, paddingTop: 8 },
  cardSpacing: { marginBottom: 14 },

  pastActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  attendanceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  attendanceBadgeText: { fontSize: 12, fontFamily: "Cairo_700Bold" },

  ratingBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginTop: 0,
  },
  ratingBtnText: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
});
