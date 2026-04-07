import { useApp, Group, SportType, sportColor, sportLabel } from "@/context/AppContext";
import { useActiveSport } from "@/context/SportFilterContext";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { getSportTheme } from "@/constants/sportTheme";
import { GlassScreenHeader } from "@/components/glass/GlassScreenHeader";
import { GlassInput } from "@/components/glass/GlassInput";
import { SurfaceCard } from "@/components/SurfaceCard";
import { SportGradientButton } from "@/components/SportGradientButton";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const MY_CARD_WIDTH = Math.round(SCREEN_WIDTH * 0.54);

const SPORT_FILTERS: { key: "all" | SportType; label: string; emoji: string }[] = [
  { key: "all", label: "الكل", emoji: "🏅" },
  { key: "football", label: "كرة القدم", emoji: "⚽" },
  { key: "padel", label: "بادل", emoji: "🏓" },
  { key: "tennis", label: "تنس", emoji: "🎾" },
];

type ToastType = { visible: boolean; message: string };

export default function GroupsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { groups, joinGroup, leaveGroup, user, groupsLoading, groupsError, refreshGroups } = useApp();
  const [search, setSearch] = useState("");
  const [focused, setFocused] = useState(false);
  const [sportFilter, setSportFilter] = useState<"all" | SportType>("all");
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 320, useNativeDriver: true }).start();
  }, []);
  const { setActiveSport } = useActiveSport();

  useEffect(() => {
    setActiveSport(sportFilter === "all" ? null : sportFilter);
  }, [sportFilter, setActiveSport]);

  const [toast, setToast] = useState<ToastType>({ visible: false, message: "" });
  const [refreshing, setRefreshing] = useState(false);
  const [myGroupsActiveIndex, setMyGroupsActiveIndex] = useState(0);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const botPad = Platform.OS === "web" ? 84 : insets.bottom + 60;
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentUserId = user?.id ?? "";

  function showToast(message: string) {
    setToast({ visible: true, message });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2500);
  }

  useEffect(() => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      const params: { q?: string; sport?: string } = {};
      if (search.trim()) params.q = search.trim();
      if (sportFilter !== "all") params.sport = sportFilter;
      refreshGroups(params);
    }, 400);
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, [search, sportFilter]);

  const filterFn = (g: Group) => {
    const matchesSearch = (g.name ?? "").includes(search) || search === "";
    const matchesSport = sportFilter === "all" || g.sport === sportFilter;
    return matchesSearch && matchesSport;
  };

  const allMyGroups = groups.filter((g) => g.isJoined);
  const myGroups = allMyGroups.filter(filterFn);

  useEffect(() => {
    if (myGroups.length > 0) {
      setMyGroupsActiveIndex((prev) => Math.min(prev, myGroups.length - 1));
    } else {
      setMyGroupsActiveIndex(0);
    }
  }, [myGroups.length]);
  const discoverGroups = groups.filter((g) => g.isPublic && filterFn(g));
  const isFiltering = search.trim() !== "" || sportFilter !== "all";
  const hasNeverJoinedGroup = allMyGroups.length === 0 && !groupsLoading;
  const totalResults = myGroups.length + discoverGroups.length;

  async function onRefresh() {
    setRefreshing(true);
    const params: { q?: string; sport?: string } = {};
    if (search.trim()) params.q = search.trim();
    if (sportFilter !== "all") params.sport = sportFilter;
    await refreshGroups(params);
    setRefreshing(false);
  }

  return (
    <Animated.View style={[styles.container, { backgroundColor: "transparent", opacity: fadeAnim }]}>
      <GlassScreenHeader style={{ paddingTop: topPad + 12, paddingHorizontal: 20, gap: 12, paddingBottom: 8 }}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.onSurface }]}>المجموعات</Text>
        </View>

        <GlassInput
          value={search}
          onChangeText={setSearch}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="ابحث عن مجموعة..."
          sport={sportFilter === "all" ? "football" : sportFilter}
        />

        <FlatList
          data={SPORT_FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(f) => f.key}
          contentContainerStyle={styles.filterList}
          windowSize={5}
          maxToRenderPerBatch={8}
          initialNumToRender={4}
          removeClippedSubviews={Platform.OS === "android"}
          renderItem={({ item }) => {
            const theme = item.key !== "all" ? getSportTheme(item.key as SportType) : null;
            const isActive = sportFilter === item.key;
            return (
              <Pressable
                style={[
                  styles.filterChip,
                  isActive
                    ? { backgroundColor: theme ? theme.primary : colors.primary }
                    : [neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }],
                ]}
                onPress={() => setSportFilter(item.key)}
              >
                <Text style={styles.filterEmoji}>{item.emoji}</Text>
                <Text style={[styles.filterText, { color: isActive ? "#fff" : colors.onSurfaceVariant }]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          }}
        />
        {isFiltering && !groupsLoading && (
          <View style={styles.resultsRow}>
            <Text style={[styles.resultsText, { color: colors.mutedForeground }]}>
              {totalResults} نتيجة
            </Text>
          </View>
        )}
      </GlassScreenHeader>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: botPad }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {groupsError && (
          <Pressable
            style={[styles.offlineBanner, { backgroundColor: colors.warning + "20" }]}
            onPress={() => refreshGroups()}
          >
            <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
            <Text style={[styles.offlineBannerText, { color: colors.warning }]}>
              تعذّر الاتصال بالخادم. اضغط للمحاولة مجدداً.
            </Text>
          </Pressable>
        )}

        {groupsLoading && groups.length === 0 ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>مجموعاتي</Text>
              {allMyGroups.length > 0 && (
                <View style={[styles.countBadge, { backgroundColor: colors.primary + "18" }]}>
                  <Text style={[styles.countText, { color: colors.primary }]}>{allMyGroups.length}</Text>
                </View>
              )}
            </View>

            {hasNeverJoinedGroup ? (
              <MyGroupsEmpty colors={colors} />
            ) : myGroups.length === 0 && isFiltering ? (
              <View style={[styles.noResults, { backgroundColor: colors.surfaceContainerLow, borderRadius: 20 }]}>
                <Ionicons name="search-outline" size={24} color={colors.mutedForeground} />
                <Text style={[styles.noResultsText, { color: colors.mutedForeground }]}>
                  لا توجد مجموعات تطابق البحث
                </Text>
              </View>
            ) : (
              <>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.myGroupsScroll}
                  decelerationRate="fast"
                  snapToInterval={MY_CARD_WIDTH + 14}
                  snapToAlignment="start"
                  onScroll={(e: NativeSyntheticEvent<NativeScrollEvent>) => {
                    const x = e.nativeEvent.contentOffset.x;
                    const idx = Math.round(x / (MY_CARD_WIDTH + 14));
                    setMyGroupsActiveIndex(Math.max(0, Math.min(idx, myGroups.length - 1)));
                  }}
                  scrollEventThrottle={16}
                >
                  {myGroups.map((group) => (
                    <MyGroupCard
                      key={group.id}
                      group={group}
                      currentUserId={currentUserId}
                      onLeave={() => {
                        Alert.alert(
                          "مغادرة المجموعة",
                          `هل أنت متأكد من مغادرة مجموعة "${group.name}"؟`,
                          [
                            { text: "إلغاء", style: "cancel" },
                            { text: "مغادرة", style: "destructive", onPress: () => leaveGroup(group.id) },
                          ]
                        );
                      }}
                    />
                  ))}
                </ScrollView>
                {myGroups.length > 1 && (
                  <View style={styles.dotsRow}>
                    {myGroups.map((_, i) => (
                      <View
                        key={i}
                        style={[
                          styles.dot,
                          i === myGroupsActiveIndex
                            ? { backgroundColor: colors.primary, width: 18 }
                            : { backgroundColor: colors.mutedForeground + "40", width: 6 },
                        ]}
                      />
                    ))}
                  </View>
                )}
              </>
            )}

            <View style={[styles.sectionHeader, { marginTop: 24 }]}>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>اكتشف مجموعات</Text>
              {discoverGroups.length > 0 && (
                <View style={[styles.countBadge, { backgroundColor: colors.surfaceContainerHigh }]}>
                  <Text style={[styles.countText, { color: colors.onSurfaceVariant }]}>{discoverGroups.length}</Text>
                </View>
              )}
            </View>

            {groupsLoading && discoverGroups.length === 0 ? (
              <SkeletonLoader count={3} variant="list" />
            ) : discoverGroups.length === 0 && !groupsLoading ? (
              <View style={[styles.discoverEmpty, { backgroundColor: colors.surfaceContainerLow, borderRadius: 20 }]}>
                <Ionicons name="compass-outline" size={28} color={colors.mutedForeground} />
                <Text style={[styles.discoverEmptyText, { color: colors.mutedForeground }]}>
                  لا توجد مجموعات للاكتشاف
                </Text>
              </View>
            ) : (
              discoverGroups.map((group) => (
                <DiscoverGroupCard
                  key={group.id}
                  group={group}
                  onJoin={async () => {
                    await joinGroup(group.id);
                    showToast(`انضممت لمجموعة "${group.name}" بنجاح ✓`);
                  }}
                />
              ))
            )}
            {discoverGroups.length > 0 && <View style={{ height: 8 }} />}
          </>
        )}
      </ScrollView>

      <Pressable
        style={[styles.fab, { overflow: "hidden" }]}
        onPress={() => router.push("/create-group")}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabGradient}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </LinearGradient>
      </Pressable>

      {toast.visible && (
        <View style={[styles.toast, { backgroundColor: colors.success }]} pointerEvents="none">
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}
    </Animated.View>
  );
}

function MyGroupsEmpty({ colors }: { colors: ReturnType<typeof useColors> }) {
  return (
    <View style={[styles.emptyMyGroups, { backgroundColor: colors.surfaceContainerLow, borderRadius: 24 }]}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceContainerHigh }]}>
        <Ionicons name="people-outline" size={32} color={colors.primary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.onSurface }]}>ابدأ مجموعتك الأولى</Text>
      <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
        أنشئ مجموعتك الرياضية أو انضم لمجموعة موجودة واستمتع بالتنظيم مع أصدقائك
      </Text>
      <Pressable style={[styles.emptyCreateBtn, { overflow: "hidden" }]} onPress={() => router.push("/create-group")}>
        <LinearGradient
          colors={[colors.primary, colors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.emptyCreateBtnInner}
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text style={styles.emptyCreateBtnText}>أنشئ مجموعة</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const MyGroupCard = React.memo(function MyGroupCard({ group, currentUserId, onLeave }: { group: Group; currentUserId: string; onLeave: () => void }) {
  const colors = useColors();
  const theme = getSportTheme(group.sport);

  return (
    <Pressable
      style={[styles.myCard, { overflow: "hidden" }]}
      onPress={() => router.push({ pathname: "/group-detail", params: { id: group.id } })}
    >
      <LinearGradient
        colors={[theme.primary, theme.primary + "DD", theme.cardGradientEnd + "99"]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={["rgba(0,0,0,0.02)", "rgba(0,0,0,0.25)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.myCardContent}>
        <View style={styles.myCardTop}>
          <View style={[styles.sportPill, { backgroundColor: "rgba(255,255,255,0.22)", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }]}>
            <Text style={styles.sportEmoji}>
              {group.sport === "football" ? "⚽" : group.sport === "padel" ? "🏓" : "🎾"}
            </Text>
            <Text style={styles.sportPillText}>{sportLabel(group.sport)}</Text>
          </View>
          {!group.isPublic && (
            <View style={[styles.lockBadge, { backgroundColor: "rgba(0,0,0,0.25)" }]}>
              <Ionicons name="lock-closed" size={11} color="#fff" />
            </View>
          )}
        </View>

        <View style={styles.myCardMiddle}>
          <Text style={styles.myCardName} numberOfLines={2}>{group.name}</Text>
          <View style={styles.memberRow}>
            <Text style={styles.memberCountText}>{group.memberCount} عضو</Text>
            <Ionicons name="people" size={15} color="rgba(255,255,255,0.9)" />
          </View>
        </View>

        {group.nextMatch && (
          <View style={[styles.nextMatchPill, { backgroundColor: "rgba(0,0,0,0.22)" }]}>
            <Text style={styles.nextMatchPillText} numberOfLines={1}>
              {typeof group.nextMatch === "object" ? group.nextMatch.title : group.nextMatch}
            </Text>
            <Ionicons name="calendar-outline" size={13} color="rgba(255,255,255,0.9)" />
          </View>
        )}

        <View style={styles.myCardActions}>
          {group.adminId === currentUserId && (
            <Pressable
              style={[styles.cardActionBtn, { backgroundColor: "rgba(255,255,255,0.28)" }]}
              onPress={(e) => {
                e.stopPropagation();
                router.push({ pathname: "/group-detail", params: { id: group.id, showInvite: "1" } });
              }}
            >
              <Ionicons name="person-add-outline" size={13} color="#fff" />
              <Text style={styles.cardActionBtnText}>دعوة</Text>
            </Pressable>
          )}
          <Pressable
            style={[styles.cardActionBtn, { backgroundColor: "rgba(0,0,0,0.22)" }]}
            onPress={(e) => { e.stopPropagation(); onLeave(); }}
          >
            <Text style={styles.cardActionBtnText}>غادر</Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}, (prev, next) => (
  prev.group === next.group &&
  prev.currentUserId === next.currentUserId
));

const DiscoverGroupCard = React.memo(function DiscoverGroupCard({ group, onJoin }: { group: Group; onJoin: () => void }) {
  const colors = useColors();
  const sc = sportColor(group.sport, colors);
  const theme = getSportTheme(group.sport);
  const isJoined = group.isJoined;
  const sportEmoji = group.sport === "football" ? "⚽" : group.sport === "padel" ? "🏓" : "🎾";

  return (
    <Pressable
      style={styles.discoverCardWrapper}
      onPress={() => router.push({ pathname: "/group-detail", params: { id: group.id } })}
    >
      <SurfaceCard style={styles.discoverCardSurface}>
        <View style={[styles.discoverSidebar, { backgroundColor: isJoined ? colors.success : sc, width: 6 }]} />

        <View style={styles.discoverContent}>
          <View style={styles.discoverTop}>
            <View style={styles.discoverTopRight}>
              <View style={[styles.discoverGroupAvatar, { backgroundColor: sc + "20", borderColor: sc + "35" }]}>
                <Text style={{ fontSize: 22 }}>{sportEmoji}</Text>
              </View>
              <View style={{ alignItems: "flex-start", gap: 2 }}>
                <Text style={[styles.discoverName, { color: colors.onSurface, marginBottom: 0 }]} numberOfLines={1}>{group.name}</Text>
                <View style={[styles.discoverSportBadge, { backgroundColor: sc + "18" }]}>
                  <View style={[styles.sportDot, { backgroundColor: sc }]} />
                  <Text style={[styles.discoverSportText, { color: sc }]}>{sportLabel(group.sport)}</Text>
                  {!group.isPublic && (
                    <Ionicons name="lock-closed" size={10} color={sc} />
                  )}
                </View>
              </View>
            </View>
            {isJoined && (
              <View style={[styles.memberBadgeJoined, { backgroundColor: colors.success + "18", borderColor: colors.success + "40" }]}>
                <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                <Text style={[styles.memberBadgeJoinedText, { color: colors.success }]}>عضو</Text>
              </View>
            )}
          </View>

          {group.description ? (
            <Text style={[styles.discoverDesc, { color: colors.mutedForeground }]} numberOfLines={2}>
              {group.description}
            </Text>
          ) : null}

          <View style={styles.discoverBottom}>
            <View style={styles.discoverMeta}>
              <View style={[styles.memberBadge, { backgroundColor: sc + "12" }]}>
                <Ionicons name="people-outline" size={12} color={sc} />
                <Text style={[styles.memberBadgeText, { color: sc }]}>{group.memberCount} عضو</Text>
              </View>
              {group.nextMatch && (
                <View style={[styles.memberBadge, { backgroundColor: colors.surfaceContainerHigh }]}>
                  <Ionicons name="calendar-outline" size={12} color={colors.mutedForeground} />
                  <Text style={[styles.memberBadgeText, { color: colors.mutedForeground }]} numberOfLines={1}>
                    {typeof group.nextMatch === "object" ? group.nextMatch.title : group.nextMatch}
                  </Text>
                </View>
              )}
            </View>

            {isJoined ? (
              <Pressable
                style={[styles.viewGroupBtn, { backgroundColor: sc + "18" }]}
                onPress={() => router.push({ pathname: "/group-detail", params: { id: group.id } })}
              >
                <Text style={[styles.viewGroupBtnText, { color: sc }]}>عرض</Text>
              </Pressable>
            ) : (
              <SportGradientButton
                label="انضم"
                gradientStart={sc}
                gradientEnd={sc + "BB"}
                onPress={onJoin}
                style={styles.joinBtn}
              />
            )}
          </View>
        </View>
      </SurfaceCard>
    </Pressable>
  );
}, (prev, next) => (
  prev.group === next.group
));

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, gap: 12, paddingBottom: 8 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end" },
  title: { fontSize: 26, fontFamily: "Cairo_700Bold", lineHeight: 36 },
  searchBar: { flexDirection: "row", alignItems: "center", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 4, gap: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15 },
  searchIcon: { width: 34, height: 34, alignItems: "center", justifyContent: "center" },
  filterList: { gap: 8, paddingRight: 4 },
  filterChip: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 24 },
  filterEmoji: { fontSize: 14 },
  filterText: { fontSize: 13, fontFamily: "Cairo_600SemiBold" },
  resultsRow: { paddingHorizontal: 20, paddingTop: 2 },
  resultsText: { fontSize: 12, fontFamily: "Cairo_400Regular", textAlign: "right" },

  scrollContent: { paddingTop: 8, gap: 0 },
  offlineBanner: { flexDirection: "row", gap: 8, alignItems: "center", padding: 12, borderRadius: 14, marginHorizontal: 16, marginBottom: 10 },
  offlineBannerText: { flex: 1, fontSize: 13, fontFamily: "Cairo_600SemiBold", textAlign: "right", lineHeight: 20 },
  loadingRow: { alignItems: "center", paddingVertical: 60 },

  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, paddingHorizontal: 20, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontFamily: "Cairo_700Bold" },
  countBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12 },
  countText: { fontSize: 13, fontFamily: "Cairo_700Bold" },

  myGroupsScroll: { paddingHorizontal: 16, gap: 14, paddingBottom: 4 },

  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    paddingBottom: 4,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },

  myCard: {
    width: MY_CARD_WIDTH,
    minHeight: 190,
    borderRadius: 24,
    ...Platform.select({
      web: { boxShadow: "0px 8px 32px rgba(0,0,0,0.12), 0px 2px 8px rgba(0,0,0,0.08)" },
      default: {
        shadowColor: "#000000",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 32,
        elevation: 8,
      },
    }),
  },
  myCardContent: { flex: 1, padding: 18, gap: 10, justifyContent: "space-between" },
  myCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sportPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  sportEmoji: { fontSize: 13 },
  sportPillText: { fontSize: 12, fontFamily: "Cairo_700Bold", color: "#fff" },
  lockBadge: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  myCardMiddle: { gap: 6, flex: 1, justifyContent: "flex-end" },
  myCardName: { fontSize: 20, fontFamily: "Cairo_700Bold", color: "#fff", lineHeight: 28, textAlign: "right" },
  memberRow: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "flex-end" },
  memberCountText: { fontSize: 13, fontFamily: "Cairo_600SemiBold", color: "rgba(255,255,255,0.85)" },
  nextMatchPill: { flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "flex-end", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  nextMatchPillText: { fontSize: 11, fontFamily: "Cairo_400Regular", color: "rgba(255,255,255,0.85)", flex: 1, textAlign: "right" },
  myCardActions: { flexDirection: "row", gap: 8, justifyContent: "flex-end" },
  cardActionBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  cardActionBtnText: { fontSize: 12, fontFamily: "Cairo_700Bold", color: "#fff" },

  emptyMyGroups: { marginHorizontal: 16, padding: 24, alignItems: "center", gap: 14 },
  emptyIcon: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 17, fontFamily: "Cairo_700Bold", textAlign: "center" },
  emptyDesc: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "center", lineHeight: 22 },
  emptyCreateBtn: { borderRadius: 24, overflow: "hidden", marginTop: 4 },
  emptyCreateBtnInner: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 24 },
  emptyCreateBtnText: { fontSize: 14, fontFamily: "Cairo_700Bold", color: "#fff" },

  noResults: { marginHorizontal: 16, padding: 20, alignItems: "center", gap: 8, marginBottom: 12 },
  noResultsText: { fontSize: 14, fontFamily: "Cairo_400Regular", textAlign: "center" },

  discoverCardWrapper: { marginHorizontal: 16, marginBottom: 12 },
  discoverCardSurface: { flexDirection: "row", padding: 0, borderRadius: 20, overflow: "hidden" },
  discoverSidebar: { width: 5 },
  discoverContent: { flex: 1, padding: 14, gap: 8 },
  discoverTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  discoverTopRight: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  discoverGroupAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", borderWidth: 1.5 },
  discoverSportBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  sportDot: { width: 6, height: 6, borderRadius: 3 },
  discoverSportText: { fontSize: 11, fontFamily: "Cairo_700Bold" },
  smallLockBadge: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  discoverName: { fontSize: 15, fontFamily: "Cairo_700Bold", textAlign: "right", lineHeight: 22 },
  discoverDesc: { fontSize: 13, fontFamily: "Cairo_400Regular", textAlign: "right", lineHeight: 20 },
  discoverBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  discoverMeta: { flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap", flex: 1 },
  memberBadge: { flexDirection: "row", gap: 4, alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 16 },
  memberBadgeText: { fontSize: 12, fontFamily: "Cairo_600SemiBold" },
  memberBadgeJoined: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 50,
    borderWidth: 1,
  },
  memberBadgeJoinedText: { fontSize: 11, fontFamily: "Cairo_700Bold" },

  joinBtn: { borderRadius: 20, overflow: "hidden" },
  viewGroupBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 50 },
  viewGroupBtnText: { fontSize: 13, fontFamily: "Cairo_700Bold" },

  discoverEmpty: { marginHorizontal: 16, padding: 24, alignItems: "center", gap: 10 },
  discoverEmptyText: { fontSize: 14, fontFamily: "Cairo_400Regular", textAlign: "center" },

  fab: {
    position: "absolute",
    bottom: 100,
    end: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    overflow: "hidden",
    ...Platform.select({
      web: { boxShadow: "0px 10px 30px rgba(0,0,0,0.22), 0px 4px 10px rgba(0,0,0,0.12)" },
      default: {
        shadowColor: "#2E7D32",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 20,
        elevation: 14,
      },
    }),
  },
  fabGradient: { width: 60, height: 60, alignItems: "center", justifyContent: "center" },

  toast: {
    position: "absolute", bottom: 110, left: 20, right: 20,
    borderRadius: 16, paddingVertical: 14, paddingHorizontal: 20,
    alignItems: "center", justifyContent: "center", zIndex: 999,
  },
  toastText: { color: "#fff", fontFamily: "Cairo_700Bold", fontSize: 14, textAlign: "center" },
});
