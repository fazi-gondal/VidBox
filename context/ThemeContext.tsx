import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import { useSettings } from './SettingsContext';
import { FontStyleName, resolveFontStyle } from '../constants/fontStyles';
import {
  AccentName,
  DEFAULT_ACCENT,
  DEFAULT_MODE,
  Radius,
  Spacing,
  ThemeColors,
  ThemeMode,
  Type,
  accents,
  setActiveFontStyle,
  buildColors,
  isDarkMode,
  radius,
  spacing,
  touch,
  type,
} from '../constants/theme';

export interface Theme {
  colors: ThemeColors;
  mode: ThemeMode;
  accent: AccentName;
  fontStyle: FontStyleName;
  dark: boolean;
  spacing: Spacing;
  radius: Radius;
  type: Type;
  touch: typeof touch;
  toggleMode: () => void;
}

/**
 * Appearance fields the settings schema does not carry yet. Until the engine
 * types gain them, they are read defensively and fall back to oled + lime.
 */
interface ExtendedAppearance {
  mode?: ThemeMode | 'system';
  accent?: AccentName;
  fontStyle?: FontStyleName;
}

const ThemeContext = createContext<Theme | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useSettings();
  const system = useColorScheme();
  const [overrideMode, setOverrideMode] = useState<'oled' | 'light' | null>(null);
  const appearance = settings.appearance as typeof settings.appearance & ExtendedAppearance;
  const legacyTheme = appearance.theme;
  const rawMode = appearance.mode;
  const rawAccent = appearance.accent;
  const fontStyle = resolveFontStyle(appearance.fontStyle);

  const resolvedMode: ThemeMode = overrideMode
    ? overrideMode
    : rawMode === 'system' || !rawMode
      ? system === 'light'
        ? 'light'
        : DEFAULT_MODE
      : rawMode in { oled: 1, dim: 1, light: 1 }
        ? rawMode
        : DEFAULT_MODE;

  const toggleMode = useCallback(() => {
    setOverrideMode((prev) => {
      const current = prev ?? resolvedMode;
      return current === 'light' ? 'oled' : 'light';
    });
  }, [resolvedMode]);

  const value = useMemo<Theme>(() => {
    const mode: ThemeMode = resolvedMode;
    const accent: AccentName = rawAccent && Object.prototype.hasOwnProperty.call(accents, rawAccent) ? rawAccent : DEFAULT_ACCENT;
    // Fonts are live tokens (constants/theme.ts). Set them before any child reads `type`; the new
    // `colors` object below makes every memoised makeStyles(colors) run again with the new fonts.
    setActiveFontStyle(fontStyle);
    // PURE_OLED keeps its true-black backdrop; TACTICAL_DARK is the standard oled palette.
    const pureBlack = !overrideMode && !rawMode && legacyTheme === 'PURE_OLED';
    return {
      colors: buildColors(mode, accent, pureBlack),
      mode,
      accent,
      fontStyle,
      dark: isDarkMode(mode),
      spacing,
      radius,
      type,
      touch,
      toggleMode,
    };
  }, [resolvedMode, overrideMode, rawMode, rawAccent, legacyTheme, fontStyle, toggleMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
