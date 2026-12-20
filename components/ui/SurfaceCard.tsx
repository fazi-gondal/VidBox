import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { alpha, radius, spacing, type ThemeColors } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

export interface SurfaceCardProps {
  children: React.ReactNode;
  padding?: number;
  borderColor?: string;
  /** Optional 0..1 progress tint rendered behind the card content. */
  progress?: number | null;
  progressColor?: string;
  style?: StyleProp<ViewStyle>;
}

/** Level-1 tonal surface card with 1px subtle border and zero shadows. */
export function SurfaceCard({
  children,
  padding = spacing.lg,
  borderColor,
  progress,
  progressColor,
  style,
}: SurfaceCardProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors, padding, borderColor), [colors, padding, borderColor]);
  const pct = typeof progress === 'number' && Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  const fillTone = progressColor ?? colors.accent;

  return (
    <View style={[styles.card, style]}>
      {pct > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.progressFill,
            { width: `${pct * 100}%`, backgroundColor: alpha(fillTone, 0.08) },
          ]}
        />
      ) : null}
      {children}
    </View>
  );
}

const makeStyles = (c: ThemeColors, padding: number, borderColor?: string) =>
  StyleSheet.create({
    card: {
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: c.surface,
      borderColor: borderColor ?? c.border,
      borderWidth: 1,
      borderRadius: 16,
      padding,
    },
    progressFill: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
    },
  });
