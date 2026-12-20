import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { type ThemeColors, spacing } from '../../constants/theme';
import { useTheme } from '../../context/ThemeContext';

export interface InsetInputProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
}

/** Sunken surface container for borderless TextInput fields and search bars. */
export function InsetInput({ children, style, borderRadius = 12 }: InsetInputProps) {
  const { colors, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors, dark, borderRadius), [colors, dark, borderRadius]);
  return <View style={[styles.box, style]}>{children}</View>;
}

const makeStyles = (c: ThemeColors, dark: boolean, borderRadius: number) =>
  StyleSheet.create({
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: dark ? '#121418' : '#EDEDF4', // design-exception: VidSaver surface_inset token
      borderColor: c.border,
      borderWidth: 1,
      borderRadius,
      paddingLeft: 14,
      paddingRight: 6,
      paddingVertical: 4,
    },
  });
