import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { DownloadSnapshot } from 'maglev-engine';
import { useTheme } from '../../context/ThemeContext';
import { useEngineActions, useEngineTelemetry } from '../../context/EngineContext';
import { ThemeColors, alpha, radius, spacing, type } from '../../constants/theme';
import { formatBytes } from '../../constants/format';
import { haptic } from '../../constants/haptics';
import { HeaderBar } from '../../components/HeaderBar';
import { PixelIcon } from '../../components/PixelIcon';
import { Chip, EmptyBlock, InsetInput, ProgressBar, Screen, StatusPill, SurfaceCard } from '../../components/ui';
import { DebugPressable as Pressable } from '../../components/ui/DebugPressable';
import { detectPlatform, platformColor } from '../../utils/platformDetect';

const FILTERS = ['All', 'Active', 'YouTube', 'TikTok', 'Instagram', 'X / Twitter', 'Audio', 'Error'] as const;
type Filter = (typeof FILTERS)[number];

function stateTone(state: DownloadSnapshot['state'], c: ThemeColors): { label: string; color: string } {
  switch (state) {
    case 'finished':
      return { label: 'Saved', color: c.success };
    case 'downloading':
      return { label: 'Downloading', color: c.accent };
    case 'verifying':
      return { label: 'Processing', color: c.download };
    case 'queued':
    case 'resolving':
      return { label: 'Pending', color: c.warning };
    case 'paused':
      return { label: 'Paused', color: c.paused };
    case 'error':
    case 'needs_link':
      return { label: 'Error', color: c.danger };
    default:
      return { label: state, color: c.textMuted };
  }
}

export default function DownloadsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { downloads } = useEngineTelemetry();
  const { pauseDownload, resumeDownload, removeDownload } = useEngineActions();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return downloads.filter((d) => {
      const platform = detectPlatform(d.pageUrl || d.urlDisplay || '');
      if (filter === 'Active' && d.state !== 'downloading' && d.state !== 'queued' && d.state !== 'verifying') return false;
      if (filter === 'Audio' && !d.sound) return false;
      if (filter === 'Error' && d.state !== 'error' && d.state !== 'needs_link') return false;
      if (
        (filter === 'YouTube' || filter === 'TikTok' || filter === 'Instagram' || filter === 'X / Twitter') &&
        platform !== filter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        d.name.toLowerCase().includes(q) ||
        platform.toLowerCase().includes(q) ||
        (d.urlDisplay || '').toLowerCase().includes(q)
      );
    });
  }, [downloads, query, filter]);

  const renderItem = ({ item }: { item: DownloadSnapshot }) => {
    const platform = detectPlatform(item.pageUrl || item.urlDisplay || '');
    const pColor = platformColor(platform, colors.accent);
    const tone = stateTone(item.state, colors);
    const pct = item.size && item.size > 0 ? Math.min(1, Math.max(0, item.downloaded / item.size)) : null;
    const isWorking = item.state === 'downloading' || item.state === 'verifying';
    const sizeText = item.size && item.size > 0 ? formatBytes(item.size) : item.downloaded > 0 ? formatBytes(item.downloaded) : '—';

    return (
      <Pressable
        onPress={() => {
          haptic('select');
          router.push(`/download/${encodeURIComponent(item.id)}`);
        }}
      >
        <SurfaceCard padding={12} progress={isWorking ? pct : null} progressColor={tone.color} style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.thumb, { backgroundColor: alpha(colors.textMuted, 0.14) }]}>
              <PixelIcon name="play" size={24} color={colors.accent} />
            </View>
            <View style={styles.info}>
              <Text style={styles.title} numberOfLines={1}>
                {item.name}
              </Text>
              <View style={styles.metaRow}>
                <StatusPill label={platform} color={pColor} />
                <Text style={styles.sizeText}>{sizeText}</Text>
                {item.state !== 'finished' ? (
                  <StatusPill label={tone.label} color={tone.color} />
                ) : null}
              </View>
              {isWorking ? (
                <ProgressBar
                  progress={pct ?? 0}
                  indeterminate={pct === null}
                  tone={item.state === 'verifying' ? 'download' : 'seed'}
                />
              ) : null}
            </View>
            <View style={styles.actions}>
              {item.state === 'downloading' ? (
                <Pressable
                  accessibilityLabel="Pause download"
                  hitSlop={8}
                  style={styles.iconBtn}
                  onPress={(e) => {
                    e.stopPropagation?.();
                    haptic('select');
                    void pauseDownload(item.id);
                  }}
                >
                  <PixelIcon name="pause" size={20} color={colors.textMuted} />
                </Pressable>
              ) : item.state === 'paused' || item.state === 'error' ? (
                <Pressable
                  accessibilityLabel="Resume download"
                  hitSlop={8}
                  style={styles.iconBtn}
                  onPress={(e) => {
                    e.stopPropagation?.();
                    haptic('select');
                    void resumeDownload(item.id);
                  }}
                >
                  <PixelIcon name="play" size={20} color={colors.accent} />
                </Pressable>
              ) : null}
              <Pressable
                accessibilityLabel="Delete download"
                hitSlop={8}
                style={styles.iconBtn}
                onPress={(e) => {
                  e.stopPropagation?.();
                  haptic('select');
                  void removeDownload(item.id, false);
                }}
              >
                <PixelIcon name="trash" size={20} color={colors.danger} />
              </Pressable>
            </View>
          </View>
        </SurfaceCard>
      </Pressable>
    );
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <HeaderBar />
      <View style={styles.header}>
        <Text style={styles.heading}>Downloads</Text>
        <Text style={styles.count}>
          {downloads.length === 1 ? '1 video' : `${downloads.length} videos`}
        </Text>
      </View>

      <View style={styles.searchWrap}>
        <InsetInput borderRadius={999}>
          <PixelIcon name="search" size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by title or platform..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
          {query ? (
            <Pressable onPress={() => setQuery('')} hitSlop={8} style={styles.clearBtn}>
              <PixelIcon name="close" size={16} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </InsetInput>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        style={styles.chipsScroll}
      >
        {FILTERS.map((f) => (
          <Chip
            key={f}
            label={f}
            selected={filter === f}
            onPress={() => {
              haptic('select');
              setFilter(f);
            }}
          />
        ))}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(d) => d.id}
        renderItem={renderItem}
        contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        ListEmptyComponent={
          <EmptyBlock
            icon="download"
            title={downloads.length === 0 ? 'No downloads yet' : 'No matching videos'}
            body={
              downloads.length === 0
                ? 'Paste a video link on Home to save it here.'
                : 'Try another search term or filter.'
            }
            primary={
              downloads.length === 0
                ? { label: 'Go to Home', onPress: () => router.push('/') }
                : undefined
            }
          />
        }
      />
    </Screen>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    header: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      paddingHorizontal: 18,
      paddingTop: 14,
      paddingBottom: 10,
    },
    heading: { ...type.brand, fontSize: 24, color: c.text }, // design-exception: matches VidSaver headline_lg
    count: { ...type.mono, fontSize: type.size.md, color: c.textMuted },
    searchWrap: { paddingHorizontal: 16, paddingBottom: 10 },
    searchInput: {
      flex: 1,
      ...type.body,
      fontSize: type.size.base,
      color: c.text,
      minHeight: 40,
    },
    clearBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
    chipsScroll: { flexGrow: 0, maxHeight: 48 },
    chips: { paddingHorizontal: 16, gap: 8, alignItems: 'center', paddingBottom: 8 },
    list: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 24 },
    emptyContainer: { flexGrow: 1, justifyContent: 'center', padding: 24 },
    card: { borderRadius: 16 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    thumb: {
      width: 84,
      height: 54,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    info: { flex: 1, gap: 6 },
    title: { ...type.bodyStrong, fontSize: type.size.base, color: c.text },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
    sizeText: { ...type.mono, fontSize: type.size.sm, color: c.textMuted },
    actions: { flexDirection: 'row', alignItems: 'center' },
    iconBtn: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' },
  });
