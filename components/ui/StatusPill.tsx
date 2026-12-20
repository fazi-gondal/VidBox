import React, { useMemo } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { alpha, radius, spacing, type, type ThemeColors } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

export interface StatusPillProps {
  label: string;
  color?: string;
  style?: ViewStyle;
}

/** Uppercase tinted pill badge matching VidSaver's Nocturnal Studio design system. */
export function StatusPill({ label, color, style }: StatusPillProps) {
  const { colors } = useTheme();
  const tone = color ?? colors.textMuted;
  const styles = useMemo(() => makeStyles(colors, tone), [colors, tone]);

  return (
    <View style={[styles.pill, style]}>
      <Text style={styles.text} numberOfLines={1}>
        {label.toUpperCase()}
      </Text>
    </View>
  );
}

const makeStyles = (_c: ThemeColors, tone: string) =>
  StyleSheet.create({
    pill: {
      alignSelf: 'flex-start',
      backgroundColor: alpha(tone, 0.15),
      borderColor: alpha(tone, 0.3),
      borderWidth: 1,
      borderRadius: radius.pill,
      paddingVertical: 3,
      paddingHorizontal: spacing.sm + 2,
    },
    text: {
      ...type.bodyStrong,
      fontSize: 10.5, // design-exception: matches VidSaver Nocturnal Studio uppercase status pill
      letterSpacing: 0.8,
      color: tone,
    },
  });
