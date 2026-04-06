import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { spacing } from "@/constants/spacing";

interface StatBadgeProps {
  value: string | number;
  label?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  color?: string;
  size?: "sm" | "md" | "lg";
  variant?: "pill" | "card";
}

export function StatBadge({
  value,
  label,
  icon,
  color,
  size = "md",
  variant = "pill",
}: StatBadgeProps) {
  const colors = useColors();
  const accentColor = color ?? colors.primary;

  if (variant === "card") {
    return (
      <View style={[styles.card, { backgroundColor: accentColor + "15" }]}>
        {icon && <Ionicons name={icon} size={size === "sm" ? 14 : size === "lg" ? 22 : 18} color={accentColor} />}
        <Text
          style={[
            styles.cardValue,
            { color: colors.onSurface, fontSize: size === "sm" ? 16 : size === "lg" ? 24 : 20 },
          ]}
        >
          {value}
        </Text>
        {label && (
          <Text style={[styles.cardLabel, { color: colors.mutedForeground }]}>{label}</Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.pill, { backgroundColor: accentColor + "18" }]}>
      {icon && (
        <Ionicons
          name={icon}
          size={size === "sm" ? 12 : size === "lg" ? 16 : 14}
          color={accentColor}
        />
      )}
      <Text
        style={[
          styles.pillText,
          {
            color: accentColor,
            fontSize: size === "sm" ? 11 : size === "lg" ? 15 : 13,
          },
        ]}
      >
        {value}
        {label ? ` ${label}` : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: 100,
  },
  pillText: {
    fontFamily: "Cairo_600SemiBold",
  },
  card: {
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    minWidth: 60,
  },
  cardValue: {
    fontFamily: "Cairo_700Bold",
  },
  cardLabel: {
    fontFamily: "Cairo_400Regular",
    fontSize: 11,
  },
});
