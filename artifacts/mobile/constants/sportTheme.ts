import { Platform, ViewStyle } from "react-native";
import type { SportType } from "@/context/AppContext";

export interface SportGlassConfig {
  glassColor: string;
  blurIntensity: number;
  borderGlow: string;
  backgroundGradient: [string, string, string];
}

export interface SportCardTheme {
  cardBackground: string;
  cardGradientStart: string;
  cardGradientEnd: string;
  badgeBackground: string;
  badgeForeground: string;
  pillBackground: string;
  pillForeground: string;
  infoBackground: string;
  surfaceColor: string;
  primary: string;
  primaryContainer: string;
  containerStyle: ViewStyle;
  glass: SportGlassConfig;
}

const footballTheme: SportCardTheme = {
  primary: "#1B8A2E",
  primaryContainer: "#C8E6C9",
  cardBackground: "#E8F5E9",
  cardGradientStart: "#1B8A2E",
  cardGradientEnd: "#C8E6C9",
  badgeBackground: "#C8E6C9",
  badgeForeground: "#1B5E20",
  pillBackground: "#E8F5E9",
  pillForeground: "#1B8A2E",
  infoBackground: "#F1F8F1",
  surfaceColor: "#E8F5E9",
  containerStyle: Platform.select({
    web: { boxShadow: `0px 4px 40px 2px rgba(27, 138, 46, 0.10), 0px 1px 6px rgba(27, 138, 46, 0.10)` },
    default: {
      shadowColor: "#1B8A2E",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.10,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as ViewStyle,
  glass: {
    glassColor: "rgba(27, 138, 46, 0.10)",
    blurIntensity: 32,
    borderGlow: "rgba(76, 175, 80, 0.45)",
    backgroundGradient: ["#F1F8E9", "#E8F5E9", "#DCEDC8"],
  },
};

const padelTheme: SportCardTheme = {
  primary: "#0277BD",
  primaryContainer: "#BBDEFB",
  cardBackground: "#E1F5FE",
  cardGradientStart: "#0277BD",
  cardGradientEnd: "#BBDEFB",
  badgeBackground: "#BBDEFB",
  badgeForeground: "#01579B",
  pillBackground: "#E1F5FE",
  pillForeground: "#0277BD",
  infoBackground: "#F0F9FF",
  surfaceColor: "#E1F5FE",
  containerStyle: Platform.select({
    web: {
      boxShadow: `0px 4px 40px 2px rgba(2, 119, 189, 0.10), 0px 1px 6px rgba(2, 119, 189, 0.10)`,
      backdropFilter: "blur(20px)",
    },
    default: {
      shadowColor: "#0277BD",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.10,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as ViewStyle,
  glass: {
    glassColor: "rgba(2, 119, 189, 0.10)",
    blurIntensity: 32,
    borderGlow: "rgba(41, 182, 246, 0.45)",
    backgroundGradient: ["#E1F5FE", "#B3E5FC", "#E0F7FA"],
  },
};

const tennisTheme: SportCardTheme = {
  primary: "#E65100",
  primaryContainer: "#FFE0B2",
  cardBackground: "#FFF3E0",
  cardGradientStart: "#E65100",
  cardGradientEnd: "#FFE0B2",
  badgeBackground: "#FFE0B2",
  badgeForeground: "#BF360C",
  pillBackground: "#FFF3E0",
  pillForeground: "#E65100",
  infoBackground: "#FFF8F0",
  surfaceColor: "#FFF3E0",
  containerStyle: Platform.select({
    web: { boxShadow: `0px 4px 40px 2px rgba(230, 81, 0, 0.10), 0px 1px 6px rgba(230, 81, 0, 0.10)` },
    default: {
      shadowColor: "#E65100",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.10,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as ViewStyle,
  glass: {
    glassColor: "rgba(230, 81, 0, 0.10)",
    blurIntensity: 32,
    borderGlow: "rgba(255, 152, 0, 0.45)",
    backgroundGradient: ["#FFF3E0", "#FFE0B2", "#FFF8E1"],
  },
};

const themes: Record<SportType, SportCardTheme> = {
  football: footballTheme,
  padel: padelTheme,
  tennis: tennisTheme,
};

export function getSportTheme(sport: SportType): SportCardTheme {
  return themes[sport];
}
