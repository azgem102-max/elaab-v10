import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { getSportTheme } from "@/constants/sportTheme";
import { typography } from "@/constants/typography";
import { spacing } from "@/constants/spacing";
import { useColors } from "@/hooks/useColors";
import { neu } from "@/constants/neu";
import { LiquidProgressBar } from "@/components/glass/LiquidProgressBar";
import { HighlightText } from "@/components/HighlightText";
import { sportColor, sportLabel, formatDate } from "@/context/AppContext";
import type { Match } from "@/context/AppContext";

const SPORT_LABELS: Record<string, string> = {
  football: "كرة القدم",
  padel: "بادل",
  tennis: "تنس",
};

const STATUS_LABELS: Record<string, string> = {
  upcoming: "قادمة",
  today: "اليوم",
  completed: "منتهية",
};

export type MatchCardVariant = "full" | "compact";

interface MatchCardProps {
  match: Match;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: MatchCardVariant;
  searchQuery?: string;
  showScore?: boolean;
  scoreHome?: number;
  scoreAway?: number;
  onJoin?: () => void;
  onLeave?: () => void;
  onViewGroup?: () => void;
  showActions?: boolean;
}

function MatchCardInner({
  match,
  onPress,
  style,
  variant = "full",
  searchQuery = "",
  showScore = false,
  scoreHome,
  scoreAway,
  onJoin,
  onLeave,
  onViewGroup,
  showActions = false,
}: MatchCardProps) {
  const colors = useColors();
  const theme = getSportTheme(match.sport);
  const sc = sportColor(match.sport, colors);

  const matchTime = match.time ?? "";
  const joined = match.playerCount ?? match.players?.length ?? 0;
  const max = match.maxPlayers ?? 0;
  const remaining = max - joined;
  const pct = max > 0 ? joined / max : 0;
  const isFull = joined >= max;
  const isToday = match.status === "today";

  const dateStr = match.date
    ? new Date(match.date).toLocaleDateString("ar-SA", {
        weekday: "short",
        month: "short",
        day: "numeric",
      })
    : "";

  function handlePress() {
    if (onPress) {
      onPress();
    } else {
      router.push({ pathname: "/match-details", params: { id: match.id } });
    }
  }

  if (variant === "compact") {
    return (
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.compactWrapper,
          { backgroundColor: colors.surfaceContainerLowest, opacity: pressed ? 0.93 : 1 },
          style,
        ]}
      >
        <View style={[styles.compactAccent, { backgroundColor: theme.primary }]} />
        <LinearGradient
          colors={[theme.cardGradientStart, theme.cardGradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={styles.compactContent}>
          <View style={styles.compactTopRow}>
            <View style={[styles.categoryPill, { backgroundColor: theme.badgeBackground }]}>
              <View style={[styles.sportDot, { backgroundColor: theme.primary }]} />
              <Text style={[styles.categoryPillText, { color: theme.primary }]}>
                {SPORT_LABELS[match.sport] ?? match.sport}
              </Text>
            </View>
            {isToday && (
              <View style={[styles.todayPill, { backgroundColor: colors.tertiary + "22" }]}>
                <Text style={[styles.todayPillText, { color: colors.tertiary }]}>اليوم</Text>
              </View>
            )}
          </View>
          <Text style={[styles.compactTitle, { color: colors.onSurface }]} numberOfLines={1}>
            {match.title}
          </Text>
          <View style={styles.compactBottomRow}>
            <View style={styles.compactInfo}>
              <Ionicons name="time-outline" size={12} color={colors.mutedForeground} />
              <Text style={[styles.compactInfoText, { color: colors.mutedForeground }]}>{matchTime}</Text>
              <Ionicons name="location-outline" size={12} color={colors.mutedForeground} />
              <Text style={[styles.compactInfoText, { color: colors.mutedForeground }]} numberOfLines={1}>
                {match.venue}
              </Text>
            </View>
            <Text style={[styles.compactSpots, { color: isFull ? colors.destructive : colors.success }]}>
              {isFull ? "مكتملة" : `${remaining} مكان`}
            </Text>
          </View>
          <LiquidProgressBar progress={Math.min(pct, 1)} sport={match.sport} height={4} />
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.wrapper,
        { opacity: pressed ? 0.93 : 1 },
        style,
      ]}
    >
      <View style={[styles.card, { backgroundColor: colors.surfaceContainerLowest, overflow: "hidden" }]}>
        <View style={[styles.sportAccentBar, { backgroundColor: sc }]} />

        <LinearGradient
          colors={[theme.cardGradientStart + "28", theme.cardGradientEnd + "10"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientHeader}
        />

        <View style={styles.gradientTopSection}>
          <View style={styles.topRow}>
            <View style={styles.badgeRowLeft}>
              {isFull && (
                <View style={[styles.statusPill, { backgroundColor: colors.destructive + "22" }]}>
                  <Ionicons name="alert-circle" size={12} color={colors.destructive} />
                  <Text style={[styles.statusPillText, { color: colors.destructive }]}>ممتلئة</Text>
                </View>
              )}
              {!match.isPublic ? (
                <View style={[styles.statusPill, { backgroundColor: colors.mutedForeground + "18" }]}>
                  <Ionicons name="lock-closed" size={11} color={colors.mutedForeground} />
                  <Text style={[styles.statusPillText, { color: colors.mutedForeground }]}>خاص</Text>
                </View>
              ) : (
                <View style={[styles.statusPill, { backgroundColor: colors.success + "18" }]}>
                  <Ionicons name="globe-outline" size={11} color={colors.success} />
                  <Text style={[styles.statusPillText, { color: colors.success }]}>عام</Text>
                </View>
              )}
            </View>
            <View style={styles.badgeRowRight}>
              {match.sessionType === "training" && (
                <View style={[styles.statusPill, { backgroundColor: "#F59E0B22" }]}>
                  <Ionicons name="barbell-outline" size={11} color="#F59E0B" />
                  <Text style={[styles.statusPillText, { color: "#F59E0B" }]}>تدريب</Text>
                </View>
              )}
              {isToday && (
                <View style={[styles.todayPill, { backgroundColor: colors.tertiary + "22" }]}>
                  <Text style={[styles.todayPillText, { color: colors.tertiary }]}>اليوم</Text>
                </View>
              )}
              {(match.sport === "padel" || match.sport === "tennis") && match.matchFormat && (
                <View style={[styles.statusPill, { backgroundColor: theme.primaryContainer }]}>
                  <Text style={[styles.statusPillText, { color: theme.badgeForeground }]}>
                    {match.matchFormat === "single" ? "فردي" : "مزدوج"}
                  </Text>
                </View>
              )}
              {match.status && match.status !== "upcoming" && !isToday && (
                <View style={[styles.statusPill, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.statusPillText, { color: colors.mutedForeground }]}>
                    {STATUS_LABELS[match.status] ?? match.status}
                  </Text>
                </View>
              )}
              <View style={[styles.categoryPill, { backgroundColor: sc + "22", borderWidth: 1, borderColor: sc + "40" }]}>
                <View style={[styles.sportDot, { backgroundColor: sc }]} />
                <Text style={[styles.categoryPillText, { color: sc, fontFamily: "Cairo_700Bold" }]}>
                  {SPORT_LABELS[match.sport] ?? match.sport}
                </Text>
              </View>
            </View>
          </View>

          {searchQuery ? (
            <HighlightText
              text={match.title}
              query={searchQuery}
              style={[styles.title, { color: colors.onSurface }]}
              highlightStyle={{ fontFamily: "Cairo_700Bold", backgroundColor: "rgba(255,200,0,0.35)" }}
              numberOfLines={1}
            />
          ) : (
            <Text style={[styles.title, { color: colors.onSurface }]} numberOfLines={1}>
              {match.title}
            </Text>
          )}
        </View>

        <View style={styles.bodySection}>
          {showScore && scoreHome !== undefined && scoreAway !== undefined ? (
            <View style={styles.scoreRow}>
              <Text style={[styles.score, { color: theme.primary }]}>{scoreHome}</Text>
              <Text style={[styles.scoreSep, { color: colors.mutedForeground }]}>—</Text>
              <Text style={[styles.score, { color: theme.primary }]}>{scoreAway}</Text>
            </View>
          ) : (
            <View style={[styles.infoCard, { backgroundColor: sc + "0D" }]}>
              <View style={styles.infoRow}>
                <Text style={[styles.infoText, { color: colors.onSurfaceVariant }]}>{matchTime}</Text>
                <Ionicons name="time-outline" size={14} color={sc} />
              </View>
              <View style={styles.infoRow}>
                {searchQuery ? (
                  <HighlightText
                    text={formatDate(match.date)}
                    query={searchQuery}
                    style={[styles.infoText, { color: colors.onSurfaceVariant }]}
                    highlightStyle={{ fontFamily: "Cairo_700Bold", backgroundColor: "rgba(255,200,0,0.35)" }}
                    numberOfLines={1}
                  />
                ) : (
                  <Text style={[styles.infoText, { color: colors.onSurfaceVariant }]}>{dateStr}</Text>
                )}
                <Ionicons name="calendar-outline" size={14} color={sc} />
              </View>
              <View style={styles.infoRow}>
                {searchQuery ? (
                  <HighlightText
                    text={match.venue}
                    query={searchQuery}
                    style={[styles.infoText, { color: colors.onSurfaceVariant }]}
                    highlightStyle={{ fontFamily: "Cairo_700Bold", backgroundColor: "rgba(255,200,0,0.35)" }}
                    numberOfLines={1}
                  />
                ) : (
                  <Text style={[styles.infoText, { color: colors.onSurfaceVariant }]} numberOfLines={1}>
                    {match.venue}
                  </Text>
                )}
                <Ionicons name="location-outline" size={14} color={sc} />
              </View>
            </View>
          )}

          <View style={styles.bottomRow}>
            <View style={styles.spotsSection}>
              <View style={styles.spotsTextRow}>
                <Text style={[styles.spotsRemaining, { color: isFull ? colors.destructive : colors.success }]}>
                  {isFull ? "مكتملة" : `${remaining} مكان`}
                </Text>
                <Text style={[styles.spotsTotal, { color: colors.onSurfaceVariant }]}>
                  {joined}/{max}
                </Text>
              </View>
              <LiquidProgressBar progress={Math.min(pct, 1)} sport={match.sport} height={6} />
            </View>

            <View style={styles.rightCol}>
              {showActions ? (
                <View style={styles.actionsRow}>
                  <Text style={[styles.costValue, { color: colors.onSurface }]}>
                    {match.cost}{" "}
                    <Text style={[styles.costUnit, { color: colors.onSurfaceVariant }]}>ر.س</Text>
                  </Text>
                  <Pressable
                    style={[styles.mapBtn, neu.raisedSm, { backgroundColor: colors.surfaceContainerLow }]}
                    onPress={() =>
                      router.push({ pathname: "/match-details", params: { id: match.id, tab: "location" } })
                    }
                  >
                    <Ionicons name="map-outline" size={15} color={colors.secondary} />
                  </Pressable>
                  {onViewGroup ? (
                    <Pressable
                      style={[styles.actionBtn, { overflow: "hidden" }]}
                      onPress={onViewGroup}
                    >
                      <LinearGradient
                        colors={[colors.primary, colors.primaryContainer]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.gradientBtnInner}
                      >
                        <Text style={[styles.actionBtnText, { color: "#fff" }]}>عرض المجموعة</Text>
                      </LinearGradient>
                    </Pressable>
                  ) : match.joinedByCurrentUser ? (
                    <Pressable
                      style={[styles.actionBtn, { backgroundColor: colors.surfaceContainerHigh }]}
                      onPress={onLeave}
                    >
                      <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>مسجل ✓</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      style={[
                        styles.actionBtn,
                        { backgroundColor: isFull ? colors.surfaceContainerHigh : "transparent", overflow: "hidden" },
                      ]}
                      onPress={!isFull ? onJoin : undefined}
                      disabled={isFull}
                    >
                      {isFull ? (
                        <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>مكتملة</Text>
                      ) : (
                        <LinearGradient
                          colors={[sc, sc + "BB"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.gradientBtnInner}
                        >
                          <Text style={[styles.actionBtnText, { color: "#fff" }]}>انضم</Text>
                        </LinearGradient>
                      )}
                    </Pressable>
                  )}
                </View>
              ) : (
                <View style={styles.costCol}>
                  <Text style={[styles.costValue, { color: colors.onSurface }]}>
                    {match.cost}{" "}
                    <Text style={[styles.costUnit, { color: colors.onSurfaceVariant }]}>ر.س</Text>
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

export const MatchCard = React.memo(MatchCardInner, (prev, next) => {
  return (
    prev.match === next.match &&
    prev.variant === next.variant &&
    prev.searchQuery === next.searchQuery &&
    prev.showActions === next.showActions &&
    prev.showScore === next.showScore &&
    prev.scoreHome === next.scoreHome &&
    prev.scoreAway === next.scoreAway &&
    prev.style === next.style
  );
});

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 20,
    overflow: "hidden",
  },
  card: {
    borderRadius: 20,
  },
  sportAccentBar: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    zIndex: 2,
  },
  gradientHeader: {
    ...StyleSheet.absoluteFillObject,
    opacity: 1,
    borderRadius: 20,
  },
  gradientTopSection: {
    padding: spacing.md,
    paddingRight: spacing.md + 6,
    gap: spacing.xs,
  },
  bodySection: {
    paddingHorizontal: spacing.md,
    paddingRight: spacing.md + 6,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 6,
  },
  badgeRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  badgeRowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 4,
    borderRadius: 100,
  },
  sportDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  categoryPillText: {
    ...typography.labelSm,
    textAlign: "center",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: 100,
  },
  statusPillText: {
    ...typography.labelSm,
    textAlign: "center",
  },
  todayPill: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: 100,
  },
  todayPillText: {
    ...typography.labelSm,
    fontFamily: "Cairo_700Bold",
  },
  title: {
    ...typography.headlineSm,
    textAlign: "right",
    lineHeight: 28,
  },
  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    justifyContent: "flex-end",
  },
  score: {
    ...typography.displaySm,
    textAlign: "center",
  },
  scoreSep: {
    ...typography.headline,
    textAlign: "center",
  },
  infoCard: {
    borderRadius: 12,
    padding: spacing.xs + 4,
    gap: 7,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    justifyContent: "flex-end",
  },
  infoText: {
    fontSize: 13,
    fontFamily: "Cairo_600SemiBold",
    textAlign: "right",
    flex: 1,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  spotsSection: {
    flex: 1,
    gap: 4,
  },
  spotsTextRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  spotsRemaining: {
    fontSize: 12,
    fontFamily: "Cairo_700Bold",
  },
  spotsTotal: {
    fontSize: 11,
    fontFamily: "Cairo_600SemiBold",
  },
  rightCol: {
    alignItems: "flex-end",
  },
  costCol: {
    alignItems: "flex-end",
  },
  costValue: {
    fontSize: 16,
    fontFamily: "Cairo_700Bold",
    lineHeight: 22,
  },
  costUnit: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
  },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  mapBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtn: {
    borderRadius: 24,
    overflow: "hidden",
  },
  actionBtnText: {
    fontSize: 13,
    fontFamily: "Cairo_700Bold",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
  },
  gradientBtnInner: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
  },
  compactWrapper: {
    borderRadius: 12,
    overflow: "hidden",
    flexDirection: "row",
  },
  compactAccent: {
    width: 3,
  },
  compactContent: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 4,
  },
  compactTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  compactTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    textAlign: "right",
  },
  compactBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  compactInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  compactInfoText: {
    fontSize: 11,
    fontFamily: "Cairo_400Regular",
    flex: 1,
  },
  compactSpots: {
    fontSize: 11,
    fontFamily: "Cairo_700Bold",
  },
});
