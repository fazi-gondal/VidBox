import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { PixelIcon, type PixelIconName } from '../PixelIcon';
import { GLYPH_MOVE_MS, type TabGlyphName } from './tabGlyphs';

const SIZE = 20;

/**
 * One progress value per tab button. Kept for compatibility with TabButton.
 */
export function useTabMove(focused: boolean, reduce: boolean): Animated.Value {
  const progress = useRef(new Animated.Value(1)).current;
  const was = useRef(focused);

  useEffect(() => {
    const turnedOn = focused && !was.current;
    was.current = focused;
    if (!turnedOn || reduce) {
      progress.stopAnimation();
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: GLYPH_MOVE_MS,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, [focused, reduce, progress]);

  return progress;
}

export interface TabGlyphProps {
  name: TabGlyphName;
  color: string;
  progress: Animated.Value;
}

/** Tab icon renderer using the app's unified lucide-react-native icon set. */
export const TabGlyph = memo(function TabGlyph({ name, color }: TabGlyphProps) {
  return (
    <View style={styles.box}>
      <PixelIcon name={name as PixelIconName} size={SIZE} color={color} />
    </View>
  );
});

const styles = StyleSheet.create({ box: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' } });

export default TabGlyph;
