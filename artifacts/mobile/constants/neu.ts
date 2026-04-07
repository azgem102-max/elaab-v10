/**
 * Neumorphic shadow presets.
 *
 * These shadows use the on-surface color from the design palette for a
 * soft-depth appearance. The `glassStyle` helper provides a quick glass
 * surface without BlurView (useful for web-only or simple backgrounds).
 *
 * Note: shadow tokens for the glass system live in glassTheme.ts (`glassShadow`).
 * This file adds neumorphic-specific variants (inset, raised) that complement them.
 */

import { Platform } from "react-native";

import { glassColors, glassRadius } from "./glassTheme";

const ON_SURFACE = "#212529";
const SHADOW_SM = "rgba(33, 37, 41, 0.09)";
const SHADOW_MD = "rgba(33, 37, 41, 0.13)";

export const neu = {
  raised: Platform.select({
    web: { boxShadow: `0px 4px 40px 2px ${SHADOW_SM}, 0px 1px 6px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.09,
      shadowRadius: 32,
      elevation: 4,
    },
  }) as object,

  raisedSm: Platform.select({
    web: { boxShadow: `0px 2px 20px 1px ${SHADOW_SM}, 0px 1px 4px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.09,
      shadowRadius: 16,
      elevation: 2,
    },
  }) as object,

  raisedLg: Platform.select({
    web: { boxShadow: `0px 8px 48px 4px ${SHADOW_MD}, 0px 2px 12px 1px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.13,
      shadowRadius: 32,
      elevation: 8,
    },
  }) as object,

  inset: Platform.select({
    web: { boxShadow: `inset 0px 2px 8px rgba(33, 37, 41, 0.09)` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.09,
      shadowRadius: 4,
      elevation: 0,
    },
  }) as object,

  insetSm: Platform.select({
    web: { boxShadow: `inset 0px 1px 4px rgba(33, 37, 41, 0.07)` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.07,
      shadowRadius: 2,
      elevation: 0,
    },
  }) as object,

  pill: Platform.select({
    web: { boxShadow: `0px 3px 16px 1px ${SHADOW_SM}, 0px 1px 4px ${SHADOW_SM}` },
    default: {
      shadowColor: ON_SURFACE,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.09,
      shadowRadius: 12,
      elevation: 3,
    },
  }) as object,

  /** Frosted glass surface style using shared glass tokens */
  glassStyle: Platform.select({
    web: {
      backgroundColor: glassColors.white[70],
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      borderRadius: glassRadius.md,
    },
    default: {
      backgroundColor: glassColors.white[70],
      borderRadius: glassRadius.md,
    },
  }) as object,
};

/** App background base color — shared design token */
export const BG = "#FBFBE2";
