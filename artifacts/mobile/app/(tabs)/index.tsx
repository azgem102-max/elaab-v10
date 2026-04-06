import { useApp, Match, SportType, sportColor } from "@/context/AppContext";
import { PositionPickerModal } from "@/components/PositionPickerModal";
import { FilterBottomSheet, MatchFilters } from "@/components/FilterBottomSheet";
import { ActiveFilterChips } from "@/components/ActiveFilterChips";
import { useActiveSport } from "@/context/SportFilterContext";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { getSportTheme } from "@/constants/sportTheme";
import { MatchCard as GlassMatchCard } from "@/components/glass/MatchCard";
import { LiquidProgressBar } from "@/components/glass/LiquidProgressBar";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { EmptyState } from "@/components/EmptyState";
import { SectionHeader as UnifiedSectionHeader } from "@/components/SectionHeader";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Modal,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SportFilter = "all" | SportType;
type SessionTypeFilter = "all" | "match" | "training";
type SortKey = "date" | "cost" | "spots";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "صباح الخير";
  if (hour < 17) return "مساء الخير";
  return "مساء النور";
}

const SPORT_FILTERS: { key: SportFilter; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { key: "all", label: "الكل", icon: "grid-outline" },
  { key: "football", label: "كرة القدم", icon: "football-outline" },
  { key: "padel", label: "بادل", icon: "tennisball-outline" },
  { key: "tennis", label: "تنس", icon: "tennisball-outline" },
];

const SESSION_TYPE_FILTERS: { key: SessionTypeFilter; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { key: "match", label: "مباراة", icon: "shield-outline" },
  { key: "training", label: "تدريب", icon: "barbell-outline" },
];

const SORT_OPTIONS: { key: SortKey; label: string; icon: React.ComponentProps<typeof Ionicons>["name"] }[] = [
  { key: "date", label: "الأقرب تاريخاً", icon: "calendar-outline" },
  { key: "cost", label: "الأقل تكلفة", icon: "cash-outline" },
  { key: "spots", label: "الأكثر أماكناً", icon: "people-outline" },
];

type ToastType = { visible: boolean; message: string; type: "success" | "error" };

function EmptyStateGeneral({ onCreateMatch }: { onCreateMatch: () => void }) {
  return (
    <EmptyState
      icon="football-outline"
      title="لا توجد مباريات بعد"
      description={"ابدأ بإنشاء مباراة جديدة وادعُ أصدقاءك\nأو تصفّح المباريات المتاحة في الاستكشاف"}
      actions={[
        { label: "أنشئ مباراة جديدة", icon: "add-circle-outline", onPress: onCreateMatch },
        { label: "تصفّح المباريات", icon: "compass-outline", onPress: () => router.push("/(tabs)/explore"), variant: "secondary" },
      ]}
    />
  );
}

function SectionEmptyState({ type }: { type: "suggested" }) {
  const colors = useColors();

  return (
    <View style={styles.sectionEmpty}>
      <Ionicons name="sparkles-outline" size={28} color={colors.mutedForeground} />
      <Text style={[styles.sectionEmptyText, { color: colors.mutedForeground }]}>
        لا توجد مباريات مقترحة حالياً
      </Text>
    </View>
  );
}

function MyMatchMiniCard({
  match,
  onPress,
}: {
  match: Match;
  onPress: () => void;
}) {
  const colors = useColors();
  const theme = getSportTheme(match.sport);
  const filled = match.playerCount ?? match.players.length;
  const total = match.maxPlayers;
  const remaining = total - filled;
  const isFull = filled >= total;
  const isToday = match.status === "today";

  const dateStr = match.date
    ? new Date(match.date).toLocaleDateString("ar-SA", { weekday: "short", month: "short", day: "numeric" })
    : "";

  const sportLabels: Record<string, string> = { football: "كرة القدم", padel: "بادل", tennis: "تنس" };

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.miniCard, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow, opacity: pressed ? 0.92 : 1 }]}>
      <LinearGradient
        colors={[theme.cardGradientStart + "30", theme.cardGradientEnd + "10"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[styles.miniCardAccent, { backgroundColor: theme.primary }]} />
      <View style={styles.miniCardContent}>
        <View style={styles.miniCardTop}>
          <View style={[styles.miniSportPill, { backgroundColor: theme.badgeBackground }]}>
            <View style={[styles.miniSportDot, { backgroundColor: theme.primary }]} />
            <Text style={[styles.miniSportText, { color: theme.primary }]}>{sportLabels[match.sport] ?? match.sport}</Text>
          </View>
          {isToday && (
            <View style={[styles.miniTodayBadge, { backgroundColor: colors.tertiary + "22" }]}>
              <Text style={[styles.miniTodayText, { color: colors.tertiary }]}>اليوم</Text>
            </View>
          )}
        </View>

        <Text style={[styles.miniCardTitle, { color: colors.onSurface }]} numberOfLines={2}>
          {match.title}
        </Text>

        <View style={styles.miniCardInfo}>
          <View style={styles.miniInfoRow}>
            <Text style={[styles.miniInfoText, { color: colors.mutedForeground }]}>{match.time}</Text>
            <Ionicons name="time-outline" size={11} color={colors.mutedForeground} />
          </View>
          <View style={styles.miniInfoRow}>
            <Text style={[styles.miniInfoText, { color: colors.mutedForeground }]} numberOfLines={1}>{match.venue}</Text>
            <Ionicons name="location-outline" size={11} color={colors.mutedForeground} />
          </View>
        </View>

        <View style={styles.miniCardBottom}>
          <Text style={[styles.miniSpotsText, { color: isFull ? colors.destructive : colors.success }]}>
            {isFull ? "مكتملة" : `${remaining} مكان`}
          </Text>
          <LiquidProgressBar progress={Math.min(total > 0 ? filled / total : 0, 1)} sport={match.sport} height={4} />
        </View>

        <Text style={[styles.miniDateText, { color: colors.mutedForeground }]}>{dateStr}</Text>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { matches, user, joinMatch, leaveMatch, unreadCount, groups, matchesLoading, matchesError, refreshMatches } = useApp();

  const [filter, setFilter] = useState<SportFilter>("all");
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionTypeFilter>("all");
  const { setActiveSport } = useActiveSport();

  useEffect(() => {
    setActiveSport(filter === "all" ? null : filter);
  }, [filter, setActiveSport]);

  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("date");
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<MatchFilters>({
    skillLevel: null,
    timeOfDay: null,
    hasSpots: false,
    distanceRadius: null,
  });
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<ToastType>({ visible: false, message: "", type: "success" });
  const [pickerMatch, setPickerMatch] = useState<Match | null>(null);
  const [joiningLoading, setJoiningLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollY = useRef(new Animated.Value(0)).current;
  const fabAnim = useRef(new Animated.Value(1)).current;
  const lastScrollY = useRef(0);
  const animatedScrollHandler = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })
  ).current;

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 84 : insets.bottom + 60;

  const myGroupIds = useMemo(
    () => new Set(groups.filter((g) => g.isJoined).map((g) => g.id)),
    [groups]
  );

  const sportMatchCounts = useMemo(() => {
    const base = matches.filter(
      (m) =>
        m.status !== "completed" &&
        m.status !== "cancelled" &&
        (m.isPublic || m.joinedByCurrentUser || (m.invitedGroupId && myGroupIds.has(m.invitedGroupId))) &&
        (sessionTypeFilter === "all" || m.sessionType === sessionTypeFilter)
    );
    return {
      all: base.length,
      football: base.filter((m) => m.sport === "football").length,
      padel: base.filter((m) => m.sport === "padel").length,
      tennis: base.filter((m) => m.sport === "tennis").length,
    } as Record<SportFilter, number>;
  }, [matches, myGroupIds, sessionTypeFilter]);

  const sortFn = useCallback((a: Match, b: Match) => {
    if (sort === "date") return new Date(a.date).getTime() - new Date(b.date).getTime();
    if (sort === "cost") return a.cost - b.cost;
    if (sort === "spots") {
      const spotsA = a.maxPlayers - (a.playerCount ?? a.players.length);
      const spotsB = b.maxPlayers - (b.playerCount ?? b.players.length);
      return spotsB - spotsA;
    }
    return 0;
  }, [sort]);

  const filterFn = useCallback((m: Match) => {
    if (m.status === "completed" || m.status === "cancelled") return false;
    const visible = m.isPublic || m.joinedByCurrentUser || (m.invitedGroupId && myGroupIds.has(m.invitedGroupId));
    if (!visible) return false;
    if (filter !== "all" && m.sport !== filter) return false;
    if (sessionTypeFilter !== "all" && m.sessionType !== sessionTypeFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (q && !m.title.toLowerCase().includes(q) && !m.venue.toLowerCase().includes(q)) return false;
    if (advancedFilters.hasSpots) {
      const spots = m.maxPlayers - (m.playerCount ?? m.players.length);
      if (spots <= 0) return false;
    }
    if (advancedFilters.timeOfDay) {
      const [hourStr] = (m.time ?? "00:00").split(":");
      const hour = parseInt(hourStr ?? "0", 10);
      if (advancedFilters.timeOfDay === "morning" && !(hour >= 5 && hour < 12)) return false;
      if (advancedFilters.timeOfDay === "afternoon" && !(hour >= 12 && hour < 17)) return false;
      if (advancedFilters.timeOfDay === "evening" && !(hour >= 17 && hour < 24)) return false;
    }
    if (advancedFilters.skillLevel) {
      if (!m.skillLevel || m.skillLevel !== advancedFilters.skillLevel) return false;
    }
    return true;
  }, [filter, sessionTypeFilter, searchQuery, myGroupIds, advancedFilters]);

  const myMatches = useMemo(() => {
    return matches
      .filter((m) => m.joinedByCurrentUser && filterFn(m))
      .sort(sortFn);
  }, [matches, filterFn, sortFn]);

  const suggestedMatches = useMemo(() => {
    return matches
      .filter((m) => !m.joinedByCurrentUser && filterFn(m))
      .sort(sortFn);
  }, [matches, filterFn, sortFn]);

  const headerOpacity = scrollY.interpolate({ inputRange: [0, 60], outputRange: [0, 1], extrapolate: "clamp" });

  function showToast(message: string, type: "success" | "error" = "success") {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2500);
  }

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 320, useNativeDriver: true }).start();
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshMatches();
    }, [refreshMatches])
  );

  async function onRefresh() {
    setRefreshing(true);
    await refreshMatches();
    setRefreshing(false);
  }

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y;
      const diff = y - lastScrollY.current;
      lastScrollY.current = y;

      if (diff > 8) {
        Animated.spring(fabAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }).start();
      } else if (diff < -8) {
        Animated.spring(fabAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 10 }).start();
      }

      animatedScrollHandler(event);
    },
    [fabAnim, animatedScrollHandler]
  );

  function handleJoinAction(item: Match) {
    if (item.isPublic) {
      setPickerMatch(item);
      return;
    }
    joinMatch(item.id).then((result) => {
      if (result.success) {
        showToast(`تم تسجيلك في ${item.title} ✓`);
      } else if (result.conflict) {
        showToast(`تعارض في المواعيد مع: "${result.conflict.title}" الساعة ${result.conflict.time}`, "error");
      } else if (result.error) {
        showToast(result.error, "error");
      }
    });
  }

  function handleLeaveAction(item: Match) {
    Alert.alert(
      "إلغاء التسجيل",
      `هل تريد إلغاء تسجيلك في "${item.title}"؟`,
      [
        { text: "لا", style: "cancel" },
        {
          text: "نعم، إلغاء",
          style: "destructive",
          onPress: async () => {
            await leaveMatch(item.id);
          },
        },
      ]
    );
  }

  const allEmpty = myMatches.length === 0 && suggestedMatches.length === 0 && !matchesLoading;

  type ListItem =
    | { type: "header"; key: string }
    | { type: "filters"; key: string }
    | { type: "my-matches-row"; key: string }
    | { type: "section-header-suggested"; key: string; count: number }
    | { type: "match"; key: string; match: Match }
    | { type: "section-empty-suggested"; key: string }
    | { type: "empty-general"; key: string }
    | { type: "skeleton"; key: string };

  const listData = useMemo((): ListItem[] => {
    const items: ListItem[] = [];

    items.push({ type: "header", key: "header" });
    items.push({ type: "filters", key: "filters" });

    if (matchesLoading && myMatches.length === 0 && suggestedMatches.length === 0) {
      items.push({ type: "skeleton", key: "sk-1" });
      items.push({ type: "skeleton", key: "sk-2" });
      items.push({ type: "skeleton", key: "sk-3" });
      return items;
    }

    if (allEmpty) {
      items.push({ type: "empty-general", key: "empty" });
      return items;
    }

    items.push({ type: "my-matches-row", key: "my-matches-row" });

    items.push({ type: "section-header-suggested", key: "sug-header", count: suggestedMatches.length });
    if (suggestedMatches.length === 0) {
      items.push({ type: "section-empty-suggested", key: "sug-empty" });
    } else {
      suggestedMatches.forEach((m) => items.push({ type: "match", key: `sug-${m.id}`, match: m }));
    }

    return items;
  }, [matchesLoading, allEmpty, myMatches, suggestedMatches]);

  return (
    <Animated.View style={[styles.container, { backgroundColor: "transparent", opacity: fadeAnim }]}>
      <Animated.View
        style={[
          styles.headerGlass,
          {
            paddingTop: topPad + 12,
            borderBottomStartRadius: 20,
            borderBottomEndRadius: 20,
          },
          {
            backgroundColor: headerOpacity.interpolate({
              inputRange: [0, 1],
              outputRange: ["rgba(251,251,226,0)", "rgba(251,251,226,0.75)"],
            }),
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.push("/notifications")}
            style={[styles.iconBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
          >
            <Ionicons name="notifications-outline" size={20} color={colors.onSurface} />
            {unreadCount > 0 && (
              <View style={[styles.badge, { backgroundColor: colors.destructive }]}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </Pressable>

          <View style={styles.headerCenter}>
            <Text style={[styles.greetingText, { color: colors.mutedForeground }]}>
              {getGreeting()}
            </Text>
            <Text style={[styles.logoText, { color: colors.onSurface }]}>
              {user?.nickname ? user.nickname : "العب"}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/(tabs)/profile")}
            style={[styles.avatarSmall, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
          >
            <Ionicons name="person" size={18} color={colors.primary} />
          </Pressable>
        </View>
      </Animated.View>

      <FlatList
        data={listData}
        keyExtractor={(item) => item.key}
        contentContainerStyle={[styles.list, { paddingBottom: botPad, paddingTop: topPad + 60 }]}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        windowSize={10}
        maxToRenderPerBatch={8}
        initialNumToRender={8}
        removeClippedSubviews={Platform.OS === "android"}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        renderItem={({ item }) => {
          if (item.type === "header") {
            return matchesError ? (
              <Pressable
                style={[styles.offlineBanner, { backgroundColor: colors.warning + "20" }]}
                onPress={refreshMatches}
              >
                <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
                <Text style={[styles.offlineBannerText, { color: colors.warning }]}>
                  تعذّر الاتصال بالخادم. اضغط للمحاولة مجدداً.
                </Text>
              </Pressable>
            ) : null;
          }

          if (item.type === "filters") {
            const advFilterCount = [
              advancedFilters.skillLevel !== null,
              advancedFilters.timeOfDay !== null,
              advancedFilters.hasSpots,
            ].filter(Boolean).length;

            return (
              <View>
                <View style={styles.searchRow}>
                  <View style={[styles.searchBar, neu.inset, { backgroundColor: colors.surfaceContainerLow, flex: 1 }]}>
                    <Ionicons name="search-outline" size={18} color={colors.mutedForeground} style={styles.searchIcon} />
                    <TextInput
                      style={[styles.searchInput, { color: colors.onSurface }]}
                      placeholder="ابحث عن مباراة أو ملعب..."
                      placeholderTextColor={colors.mutedForeground}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      textAlign="right"
                      returnKeyType="search"
                    />
                    {searchQuery.length > 0 && (
                      <Pressable onPress={() => setSearchQuery("")} style={styles.clearBtn} hitSlop={8}>
                        <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
                      </Pressable>
                    )}
                  </View>
                  <Pressable
                    style={[
                      styles.homeFilterBtn,
                      neu.raisedSm,
                      {
                        backgroundColor: advFilterCount > 0 ? colors.primaryContainer : colors.surfaceContainerLow,
                      },
                    ]}
                    onPress={() => setShowFilterSheet(true)}
                  >
                    <Ionicons
                      name="options-outline"
                      size={18}
                      color={advFilterCount > 0 ? colors.primary : colors.onSurfaceVariant}
                    />
                    {advFilterCount > 0 && (
                      <View style={[styles.homeFilterBadge, { backgroundColor: colors.primary }]}>
                        <Text style={styles.homeFilterBadgeText}>{advFilterCount}</Text>
                      </View>
                    )}
                  </Pressable>
                </View>

                <ActiveFilterChips
                  filters={advancedFilters}
                  onRemoveSkillLevel={() => setAdvancedFilters((f) => ({ ...f, skillLevel: null }))}
                  onRemoveTimeOfDay={() => setAdvancedFilters((f) => ({ ...f, timeOfDay: null }))}
                  onRemoveHasSpots={() => setAdvancedFilters((f) => ({ ...f, hasSpots: false }))}
                  onRemoveDistance={() => setAdvancedFilters((f) => ({ ...f, distanceRadius: null }))}
                />

                <View style={styles.filtersAndSortRow}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterChipList}
                    style={{ flex: 1 }}
                  >
                    {SPORT_FILTERS.map((f) => {
                      const count = sportMatchCounts[f.key] ?? 0;
                      const isActive = filter === f.key;
                      const sportChipColor =
                        f.key === "football"
                          ? colors.football
                          : f.key === "padel"
                          ? colors.padel
                          : f.key === "tennis"
                          ? colors.tennis
                          : colors.primary;
                      const sportChipBg =
                        f.key === "football"
                          ? colors.footballContainer
                          : f.key === "padel"
                          ? colors.padelContainer
                          : f.key === "tennis"
                          ? colors.tennisContainer
                          : colors.surfaceContainerHigh;

                      return (
                        <Pressable
                          key={f.key}
                          style={[
                            styles.sportChip,
                            isActive
                              ? [neu.inset, { backgroundColor: sportChipBg }]
                              : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                          ]}
                          onPress={() => setFilter(f.key)}
                        >
                          <Ionicons
                            name={f.icon}
                            size={13}
                            color={isActive ? sportChipColor : colors.onSurfaceVariant}
                          />
                          <Text style={[styles.sportChipText, { color: isActive ? sportChipColor : colors.onSurfaceVariant }]}>
                            {f.label}
                          </Text>
                          {count > 0 && (
                            <View style={[styles.sportChipCount, { backgroundColor: isActive ? sportChipColor + "22" : colors.muted }]}>
                              <Text style={[styles.sportChipCountText, { color: isActive ? sportChipColor : colors.mutedForeground }]}>
                                {count}
                              </Text>
                            </View>
                          )}
                        </Pressable>
                      );
                    })}

                    <View style={styles.chipDivider} />

                    {SESSION_TYPE_FILTERS.map((f) => {
                      const isActive = sessionTypeFilter === f.key;
                      const trainingColor = "#F59E0B";
                      const chipColor = f.key === "training" ? trainingColor : colors.primary;
                      const chipBg = f.key === "training" ? trainingColor + "20" : colors.primaryContainer;
                      return (
                        <Pressable
                          key={f.key}
                          style={[
                            styles.sportChip,
                            isActive
                              ? [neu.inset, { backgroundColor: chipBg }]
                              : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                          ]}
                          onPress={() => setSessionTypeFilter(isActive ? "all" : f.key)}
                        >
                          <Ionicons
                            name={f.icon}
                            size={13}
                            color={isActive ? chipColor : colors.onSurfaceVariant}
                          />
                          <Text style={[styles.sportChipText, { color: isActive ? chipColor : colors.onSurfaceVariant }]}>
                            {f.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

                  <Pressable
                    style={[styles.sortBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                    onPress={() => setShowSortDropdown((v) => !v)}
                  >
                    <Ionicons name="funnel-outline" size={14} color={colors.primary} />
                    <Ionicons name={showSortDropdown ? "chevron-up" : "chevron-down"} size={12} color={colors.primary} />
                  </Pressable>
                </View>

                {showSortDropdown && (
                  <Modal
                    transparent
                    visible={showSortDropdown}
                    animationType="none"
                    onRequestClose={() => setShowSortDropdown(false)}
                  >
                    <Pressable
                      style={styles.sortBackdrop}
                      onPress={() => setShowSortDropdown(false)}
                    />
                    <View style={[styles.sortDropdown, neu.raised, { backgroundColor: colors.surfaceContainerLow }]}>
                      <Text style={[styles.sortDropdownTitle, { color: colors.mutedForeground }]}>ترتيب حسب</Text>
                      {SORT_OPTIONS.map((opt) => (
                        <Pressable
                          key={opt.key}
                          style={[
                            styles.sortOption,
                            sort === opt.key && { backgroundColor: colors.surfaceContainerHigh },
                          ]}
                          onPress={() => {
                            setSort(opt.key);
                            setShowSortDropdown(false);
                          }}
                        >
                          <Ionicons
                            name={opt.icon}
                            size={16}
                            color={sort === opt.key ? colors.primary : colors.mutedForeground}
                          />
                          <Text style={[styles.sortOptionText, { color: sort === opt.key ? colors.primary : colors.onSurface }]}>
                            {opt.label}
                          </Text>
                          {sort === opt.key && (
                            <Ionicons name="checkmark" size={16} color={colors.primary} style={{ marginStart: "auto" }} />
                          )}
                        </Pressable>
                      ))}
                    </View>
                  </Modal>
                )}
              </View>
            );
          }

          if (item.type === "my-matches-row") {
            return (
              <View style={styles.myMatchesSection}>
                <UnifiedSectionHeader title="مبارياتي القادمة" count={myMatches.length} icon="person-outline" />
                {myMatches.length === 0 ? (
                  <View style={[styles.myMatchesEmpty, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}>
                    <Ionicons name="calendar-outline" size={24} color={colors.mutedForeground} />
                    <Text style={[styles.myMatchesEmptyText, { color: colors.mutedForeground }]}>
                      لم تنضم لأي مباراة بعد
                    </Text>
                    <Pressable
                      onPress={() => router.push("/create-match")}
                      style={[styles.myMatchesEmptyBtn, { backgroundColor: colors.primaryContainer }]}
                    >
                      <Text style={[styles.myMatchesEmptyBtnText, { color: colors.primary }]}>+ مباراة</Text>
                    </Pressable>
                  </View>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.myMatchesScroll}
                  >
                    {myMatches.map((m) => (
                      <MyMatchMiniCard
                        key={m.id}
                        match={m}
                        onPress={() => router.push({ pathname: "/match-details", params: { id: m.id } })}
                      />
                    ))}
                  </ScrollView>
                )}
              </View>
            );
          }

          if (item.type === "section-header-suggested") {
            return <UnifiedSectionHeader title="مباريات مقترحة" count={item.count} icon="sparkles-outline" />;
          }

          if (item.type === "section-empty-suggested") {
            return <SectionEmptyState type="suggested" />;
          }

          if (item.type === "empty-general") {
            return <EmptyStateGeneral onCreateMatch={() => router.push("/create-match")} />;
          }

          if (item.type === "skeleton") {
            return <SkeletonLoader count={1} variant="card" />;
          }

          if (item.type === "match") {
            return (
              <GlassMatchCard
                match={item.match}
                onJoin={() => handleJoinAction(item.match)}
                onLeave={() => handleLeaveAction(item.match)}
                searchQuery={searchQuery}
                showActions
              />
            );
          }

          return null;
        }}
      />

      {toast.visible && (
        <View
          style={[
            styles.toast,
            { backgroundColor: toast.type === "success" ? colors.success : colors.destructive },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}

      <Animated.View
        style={[
          styles.fab,
          neu.raisedLg,
          {
            bottom: botPad + 16,
            opacity: fabAnim,
            transform: [
              { scale: fabAnim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
              { translateY: fabAnim.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) },
            ],
          },
        ]}
      >
        <Pressable onPress={() => router.push("/create-match")} style={styles.fabPressable}>
          <LinearGradient
            colors={[colors.primary, colors.primaryContainer]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabGradient}
          >
            <Ionicons name="add" size={28} color="#fff" />
          </LinearGradient>
        </Pressable>
      </Animated.View>

      {pickerMatch && (
        <PositionPickerModal
          visible={!!pickerMatch}
          sport={pickerMatch.sport}
          sportAccentColor={sportColor(pickerMatch.sport, colors)}
          initialPosition={(user?.sportProfiles?.[pickerMatch.sport]?.position ?? [])[0] ?? null}
          loading={joiningLoading}
          onClose={() => setPickerMatch(null)}
          onConfirm={async (position) => {
            const match = pickerMatch;
            setPickerMatch(null);
            setJoiningLoading(true);
            const result = await joinMatch(match.id, position);
            setJoiningLoading(false);
            if (result.success) {
              showToast(`تم تسجيلك في ${match.title} ✓`);
            } else if (result.alreadyJoined) {
              showToast("أنت مسجل بالفعل في هذه المباراة", "error");
            } else if (result.isFull) {
              showToast("المباراة مكتملة، لا توجد أماكن متاحة", "error");
            } else if (result.conflict) {
              showToast(`تعارض في المواعيد مع: "${result.conflict.title}" الساعة ${result.conflict.time}`, "error");
            } else if (result.error) {
              showToast(result.error, "error");
            }
          }}
        />
      )}

      <FilterBottomSheet
        visible={showFilterSheet}
        filters={advancedFilters}
        onChange={setAdvancedFilters}
        onClose={() => setShowFilterSheet(false)}
        showDistanceFilter={false}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  headerGlass: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerCenter: {
    alignItems: "center",
    flex: 1,
  },
  greetingText: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
    lineHeight: 16,
  },
  logoText: { fontSize: 22, fontFamily: "Cairo_900Black", lineHeight: 30 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontSize: 9, color: "#fff", fontFamily: "Cairo_700Bold" },
  avatarSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },

  list: { paddingHorizontal: 16, gap: 14 },

  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    paddingHorizontal: 14,
    height: 46,
  },
  searchIcon: { marginLeft: 4 },
  homeFilterBtn: {
    width: 46,
    height: 46,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    flexShrink: 0,
  },
  homeFilterBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  homeFilterBadgeText: {
    fontSize: 10,
    fontFamily: "Cairo_700Bold",
    color: "#fff",
  },
  searchInput: {
    flex: 1,
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    paddingHorizontal: 8,
    height: 46,
  },
  clearBtn: { padding: 4 },

  filtersAndSortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  filterChipList: {
    gap: 8,
    paddingEnd: 4,
  },
  sportChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 24,
  },
  sportChipText: {
    fontSize: 12,
    fontFamily: "Cairo_600SemiBold",
    lineHeight: 20,
  },
  sportChipCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  sportChipCountText: {
    fontSize: 10,
    fontFamily: "Cairo_700Bold",
  },
  chipDivider: {
    width: 1,
    height: 20,
    backgroundColor: "rgba(0,0,0,0.1)",
    marginHorizontal: 4,
    alignSelf: "center",
  },

  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 20,
    flexShrink: 0,
  },

  sortBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  sortDropdown: {
    position: "absolute",
    top: 120,
    right: 16,
    left: 16,
    borderRadius: 18,
    overflow: "hidden",
    zIndex: 999,
  },
  sortDropdownTitle: {
    fontSize: 11,
    fontFamily: "Cairo_600SemiBold",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 6,
    textAlign: "right",
  },
  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 13,
  },
  sortOptionText: { fontSize: 14, fontFamily: "Cairo_600SemiBold", flex: 1, textAlign: "right" },

  offlineBanner: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Cairo_600SemiBold",
    textAlign: "right",
    lineHeight: 20,
  },

  sectionEmpty: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 20,
  },
  sectionEmptyText: {
    fontSize: 13,
    fontFamily: "Cairo_400Regular",
  },

  myMatchesSection: {
    gap: 0,
  },
  myMatchesScroll: {
    gap: 12,
    paddingEnd: 4,
  },
  myMatchesEmpty: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    justifyContent: "center",
  },
  myMatchesEmptyText: {
    fontSize: 13,
    fontFamily: "Cairo_400Regular",
  },
  myMatchesEmptyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginStart: "auto",
  },
  myMatchesEmptyBtnText: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
  },

  miniCard: {
    width: 180,
    borderRadius: 18,
    overflow: "hidden",
    position: "relative",
  },
  miniCardAccent: {
    position: "absolute",
    top: 0,
    start: 0,
    bottom: 0,
    width: 4,
    borderTopStartRadius: 18,
    borderBottomStartRadius: 18,
  },
  miniCardContent: {
    padding: 14,
    paddingStart: 18,
    gap: 8,
  },
  miniCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  miniSportPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  miniSportDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  miniSportText: {
    fontSize: 10,
    fontFamily: "Cairo_600SemiBold",
  },
  miniTodayBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 20,
  },
  miniTodayText: {
    fontSize: 10,
    fontFamily: "Cairo_700Bold",
  },
  miniCardTitle: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
    lineHeight: 20,
  },
  miniCardInfo: {
    gap: 4,
  },
  miniInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    justifyContent: "flex-end",
  },
  miniInfoText: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
    flex: 1,
  },
  miniCardBottom: {
    gap: 4,
  },
  miniSpotsText: {
    fontSize: 11,
    fontFamily: "Cairo_700Bold",
    textAlign: "right",
  },
  miniDateText: {
    fontSize: 10,
    fontFamily: "Cairo_400Regular",
    textAlign: "right",
  },

  fab: {
    position: "absolute",
    end: 20,
    width: 58,
    height: 58,
    borderRadius: 29,
    overflow: "hidden",
  },
  fabPressable: { width: 58, height: 58, borderRadius: 29, overflow: "hidden" },
  fabGradient: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },

  toast: {
    position: "absolute",
    bottom: 110,
    left: 20,
    right: 20,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
  toastText: { color: "#fff", fontFamily: "Cairo_700Bold", fontSize: 14, textAlign: "center" },
});
