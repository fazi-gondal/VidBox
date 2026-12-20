import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import { useEngineTelemetry } from '../../context/EngineContext';
import { ThemeColors, alpha, radius, spacing, type } from '../../constants/theme';
import { haptic } from '../../constants/haptics';
import { HeaderBar } from '../../components/HeaderBar';
import { PixelIcon } from '../../components/PixelIcon';
import { Button, InsetInput, ProgressBar, Screen, StatusPill, SurfaceCard } from '../../components/ui';
import { DebugPressable as Pressable } from '../../components/ui/DebugPressable';
import { FEATURES } from '../../constants/features';
import { isPlaylistUrl } from '../../utils/videoPlaylist';
import { SUPPORTED_PLATFORMS, detectPlatform, isHttpUrl, isTorrentLike, platformColor } from '../../utils/platformDetect';

export default function HomeScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { downloads } = useEngineTelemetry();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [url, setUrl] = useState('');
  const [errorText, setErrorText] = useState('');
  const urlRef = useRef(url);
  urlRef.current = url;

  const tryPasteClipboard = useCallback(async (force = false) => {
    try {
      const has = await Clipboard.hasStringAsync();
      if (!has) return;
      const clip = (await Clipboard.getStringAsync()).trim();
      if (!clip) return;
      if (force) {
        setUrl(clip);
        setErrorText('');
      } else if (isHttpUrl(clip) && clip !== urlRef.current.trim() && !urlRef.current.trim()) {
        setUrl(clip);
      }
    } catch {
      // Clipboard read may be refused by OS.
    }
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void tryPasteClipboard(false);
    });
    return () => sub.remove();
  }, [tryPasteClipboard]);

  const trimmed = url.trim();
  const validHttp = isHttpUrl(trimmed);
  const detectedPlatform = validHttp ? detectPlatform(trimmed) : '';
  const badgeColor = detectedPlatform ? platformColor(detectedPlatform, colors.accent) : colors.accent;

  const activeDownload = useMemo(
    () =>
      downloads.find(
        (d) => d.state === 'downloading' || d.state === 'queued' || d.state === 'verifying',
      ) ?? null,
    [downloads],
  );

  const openUrl = useCallback(
    (rawUrl: string) => {
      const target = rawUrl.trim();
      if (!target) {
        setErrorText('Please enter a valid URL.');
        return;
      }
      if (!FEATURES.torrents && isTorrentLike(target)) {
        setErrorText('Torrent and magnet links are disabled in VidBox.');
        haptic('fail');
        return;
      }
      if (!isHttpUrl(target)) {
        setErrorText('Not a recognized or supported video link.');
        haptic('fail');
        return;
      }
      setErrorText('');
      haptic('select');
      if (isPlaylistUrl(target)) {
        router.push({ pathname: '/choose-videos', params: { url: target } });
      } else {
        router.push({ pathname: '/download-options', params: { url: target, from: 'home' } });
      }
    },
    [router],
  );

  const progress =
    activeDownload && activeDownload.size && activeDownload.size > 0
      ? Math.min(1, Math.max(0, activeDownload.downloaded / activeDownload.size))
      : null;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <HeaderBar />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>
            <Text style={{ color: colors.text }}>Save any </Text>
            <Text style={{ color: colors.accent }}>video</Text>
          </Text>
          <Text style={styles.heroSubtitle}>
            Drop a link below to save it straight to your device.
          </Text>
        </View>

        <SurfaceCard padding={18} style={styles.mainCard}>
          <InsetInput>
            <PixelIcon name="link" size={20} color={colors.textMuted} />
            <TextInput
              value={url}
              onChangeText={(text) => {
                setUrl(text);
                if (errorText) setErrorText('');
              }}
              onFocus={() => void tryPasteClipboard(false)}
              onSubmitEditing={() => openUrl(url)}
              placeholder="Paste video URL (https://...)"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              returnKeyType="go"
              style={styles.input}
            />
            <Pressable
              accessibilityLabel={trimmed ? 'Clear link' : 'Paste from clipboard'}
              hitSlop={8}
              onPress={() => {
                haptic('select');
                if (trimmed) {
                  setUrl('');
                  setErrorText('');
                } else {
                  void tryPasteClipboard(true);
                }
              }}
              style={styles.suffixBtn}
            >
              <PixelIcon name={trimmed ? 'close' : 'clipboard'} size={20} color={colors.textMuted} />
            </Pressable>
          </InsetInput>

          {validHttp ? (
            <View style={styles.platformRow}>
              <StatusPill label={detectedPlatform} color={badgeColor} />
              <Text style={styles.readyText}>Ready to download</Text>
            </View>
          ) : null}

          {errorText ? (
            <View style={styles.errorRow}>
              <PixelIcon name="warning" size={16} color={colors.danger} />
              <Text style={styles.errorText}>{errorText}</Text>
            </View>
          ) : null}

          <Button
            label="Download Video"
            icon="download"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => openUrl(url)}
          />
        </SurfaceCard>

        {activeDownload ? (
          <SurfaceCard
            padding={14}
            progress={progress}
            progressColor={activeDownload.state === 'verifying' ? colors.download : colors.accent}
            style={styles.statusCard}
          >
            <View style={styles.statusHeader}>
              <PixelIcon
                name="download"
                size={20}
                color={activeDownload.state === 'verifying' ? colors.download : colors.accent}
              />
              <Text style={styles.statusName} numberOfLines={1}>
                {activeDownload.name}
              </Text>
              <StatusPill
                label={activeDownload.state === 'verifying' ? 'Processing' : activeDownload.state}
                color={activeDownload.state === 'verifying' ? colors.download : colors.accent}
              />
            </View>
            <ProgressBar
              progress={progress ?? 0}
              indeterminate={progress === null}
              tone={activeDownload.state === 'verifying' ? 'download' : 'seed'}
            />
            <View style={styles.statusFooter}>
              <Text style={styles.statusMeta}>
                {progress !== null ? `${Math.round(progress * 100)} %` : 'Preparing...'}
              </Text>
              <Pressable onPress={() => router.push('/downloads')} hitSlop={8}>
                <Text style={styles.statusLink}>Open Downloads</Text>
              </Pressable>
            </View>
          </SurfaceCard>
        ) : null}

        <View style={styles.platformsSection}>
          <Text style={styles.platformsLabel}>SUPPORTED PLATFORMS</Text>
          <View style={styles.platformsGrid}>
            {SUPPORTED_PLATFORMS.map((name) => (
              <View key={name} style={styles.platformItem}>
                <View
                  style={[
                    styles.platformDot,
                    { backgroundColor: alpha(platformColor(name, colors.textMuted), 0.9) },
                  ]}
                />
                <Text style={styles.platformName}>{name}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={styles.footerBrand}>VidBox • Fast video & audio saver</Text>
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    scroll: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 32, gap: 18 },
    hero: { gap: 6 },
    heroTitle: { ...type.brand, fontSize: 28 }, // design-exception: matches VidSaver headline_xl
    heroSubtitle: { ...type.body, fontSize: type.size.base, color: c.textMuted, lineHeight: 20 },
    mainCard: { gap: 14 },
    input: {
      flex: 1,
      ...type.body,
      fontSize: type.size.lg,
      color: c.text,
      minHeight: 44,
      paddingVertical: 8,
    },
    suffixBtn: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.md,
    },
    platformRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    readyText: { ...type.body, fontSize: type.size.md, color: c.textMuted },
    errorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    errorText: { ...type.body, fontSize: type.size.md, color: c.danger, flex: 1 },
    statusCard: { gap: 10 },
    statusHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    statusName: { ...type.bodyStrong, fontSize: type.size.base, color: c.text, flex: 1 },
    statusFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    statusMeta: { ...type.mono, fontSize: type.size.md, color: c.textMuted },
    statusLink: { ...type.bodyStrong, fontSize: type.size.md, color: c.accentText },
    platformsSection: { alignItems: 'center', gap: 10, paddingTop: 12, opacity: 0.85 },
    platformsLabel: { ...type.bodyStrong, fontSize: type.size.sm, letterSpacing: 0.8, color: c.textMuted },
    platformsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      columnGap: 18,
      rowGap: 10,
    },
    platformItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    platformDot: { width: 7, height: 7, borderRadius: 999 },
    platformName: { ...type.body, fontSize: type.size.md, color: c.textMuted },
    footerBrand: {
      ...type.body,
      fontSize: type.size.sm,
      color: c.textMuted,
      textAlign: 'center',
      opacity: 0.65,
      marginTop: 6,
    },
  });
