import React, { useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, spacing, type } from '../../constants/theme';
import { haptic } from '../../constants/haptics';
import { HeaderBar } from '../../components/HeaderBar';
import { PixelIcon } from '../../components/PixelIcon';
import { Button, Chip, ProgressBar, Screen, SegmentedControl, StatusPill, SurfaceCard } from '../../components/ui';
import {
  AUDIO_BITRATES,
  AUDIO_TARGETS,
  VIDEO_TARGETS,
  buildConvertArgs,
  buildOutputPath,
  canRemuxVideo,
  extOfPath,
  isLosslessAudio,
  type AudioBitrate,
  type ConvertMode,
  type ConvertTarget,
  type VideoTarget,
} from '../../utils/converter/args';

export default function ConvertScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [file, setFile] = useState<{ uri: string; name: string } | null>(null);
  const [mode, setMode] = useState<ConvertMode>('audio');
  const [target, setTarget] = useState<ConvertTarget>('mp3');
  const [bitrate, setBitrate] = useState<AudioBitrate>(192);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<string>('');
  const [outputPath, setOutputPath] = useState<string | null>(null);
  const [error, setError] = useState<string>('');
  const sessionRef = useRef<number | null>(null);

  const targets: readonly ConvertTarget[] = mode === 'audio' ? AUDIO_TARGETS : VIDEO_TARGETS;
  const showBitrate = mode === 'audio' && !isLosslessAudio(target);
  const willRemux = mode === 'video' && file !== null && canRemuxVideo(extOfPath(file.name), target as VideoTarget);

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['video/*', 'audio/*'],
        copyToCacheDirectory: false,
      });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      setFile({ uri: asset.uri, name: asset.name });
      setOutputPath(null);
      setError('');
      setStatus('');
      setProgress(0);
      haptic('select');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not pick a file.');
    }
  };

  const runConvert = async () => {
    if (!file || running) return;
    setRunning(true);
    setError('');
    setOutputPath(null);
    setProgress(0);
    setStatus(willRemux ? 'Remuxing (lossless)...' : 'Converting...');
    haptic('select');

    try {
      const ffmpeg = require('munim-ffmpeg') as typeof import('munim-ffmpeg');
      const out = buildOutputPath(file.uri, target);
      const args = buildConvertArgs({
        inputPath: file.uri,
        outputPath: out,
        mode,
        target,
        bitrateKbps: bitrate,
      });
      const result = await ffmpeg.execute(
        args,
        undefined,
        (_sessionId, time) => {
          if (typeof time === 'number' && time > 0) {
            setProgress((p) => Math.min(0.95, Math.max(p, 0.1)));
          }
        },
        (sessionId) => {
          sessionRef.current = sessionId;
        },
      );
      if (result.returnCode === 0) {
        setProgress(1);
        setOutputPath(out);
        setStatus('Conversion complete');
        haptic('done');
      } else {
        setError('Conversion failed. Try another format.');
        setStatus('');
        haptic('fail');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'FFmpeg is only available in the Android dev/release build.');
      setStatus('');
      haptic('fail');
    } finally {
      sessionRef.current = null;
      setRunning(false);
    }
  };

  const cancelConvert = async () => {
    if (sessionRef.current == null) return;
    try {
      const ffmpeg = require('munim-ffmpeg') as typeof import('munim-ffmpeg');
      ffmpeg.cancel(sessionRef.current);
      setStatus('Cancelled');
    } catch {
      // Ignore if session already finished.
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <HeaderBar />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.heading}>Convert</Text>
          <Text style={styles.subtitle}>
            Extract audio or change container locally with FFmpeg.
          </Text>
        </View>

        <SurfaceCard padding={16} style={styles.card}>
          <View style={styles.fileRow}>
            <View style={styles.fileInfo}>
              <Text style={styles.sectionLabel}>SOURCE FILE</Text>
              <Text style={styles.fileName} numberOfLines={1}>
                {file ? file.name : 'No file selected'}
              </Text>
            </View>
            <Button label={file ? 'Change' : 'Pick file'} variant="secondary" size="md" onPress={() => void pickFile()} />
          </View>
        </SurfaceCard>

        <SurfaceCard padding={16} style={styles.card}>
          <Text style={styles.sectionLabel}>MODE</Text>
          <SegmentedControl<ConvertMode>
            options={[
              { value: 'audio', label: 'Audio' },
              { value: 'video', label: 'Video' },
            ]}
            value={mode}
            onChange={(next) => {
              setMode(next);
              setTarget(next === 'audio' ? 'mp3' : 'mp4');
              setOutputPath(null);
            }}
          />

          <Text style={[styles.sectionLabel, { marginTop: 14 }]}>FORMAT</Text>
          <View style={styles.chipsWrap}>
            {targets.map((t) => (
              <Chip
                key={t}
                label={t.toUpperCase()}
                selected={target === t}
                onPress={() => {
                  haptic('select');
                  setTarget(t);
                }}
              />
            ))}
          </View>

          {showBitrate ? (
            <>
              <Text style={[styles.sectionLabel, { marginTop: 14 }]}>BITRATE</Text>
              <View style={styles.chipsWrap}>
                {AUDIO_BITRATES.map((b) => (
                  <Chip
                    key={b}
                    label={`${b} kbps`}
                    selected={bitrate === b}
                    onPress={() => {
                      haptic('select');
                      setBitrate(b);
                    }}
                  />
                ))}
              </View>
            </>
          ) : null}

          {willRemux ? (
            <View style={styles.remuxRow}>
              <StatusPill label="Lossless Remux" color={colors.download} />
              <Text style={styles.hint}>Fast copy — no quality loss.</Text>
            </View>
          ) : null}

          <View style={styles.ctaWrap}>
            <Button
              label={running ? 'Converting...' : 'Convert'}
              icon="stream"
              variant="primary"
              size="lg"
              fullWidth
              disabled={!file || running}
              onPress={() => void runConvert()}
            />
          </View>
        </SurfaceCard>

        {running || status || outputPath ? (
          <SurfaceCard
            padding={14}
            progress={running ? progress : outputPath ? 1 : null}
            progressColor={colors.download}
            style={styles.card}
          >
            <View style={styles.statusRow}>
              <PixelIcon name="stream" size={20} color={outputPath ? colors.success : colors.download} />
              <Text style={styles.statusText}>{status || 'Ready'}</Text>
              <StatusPill
                label={outputPath ? 'Done' : running ? 'Processing' : 'Idle'}
                color={outputPath ? colors.success : colors.download}
              />
            </View>
            {running ? (
              <>
                <ProgressBar progress={progress} indeterminate={progress === 0} tone="download" />
                <Button label="Cancel" variant="secondary" size="md" onPress={() => void cancelConvert()} />
              </>
            ) : null}
            {outputPath ? (
              <Text style={styles.outPath} numberOfLines={2}>
                {outputPath}
              </Text>
            ) : null}
          </SurfaceCard>
        ) : null}

        {error ? (
          <SurfaceCard padding={12} borderColor={colors.danger}>
            <View style={styles.statusRow}>
              <PixelIcon name="warning" size={16} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          </SurfaceCard>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    scroll: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 32, gap: 14 },
    hero: { gap: 4, paddingHorizontal: 2 },
    heading: { ...type.brand, fontSize: 24, color: c.text }, // design-exception: matches VidSaver headline_lg
    subtitle: { ...type.body, fontSize: type.size.base, color: c.textMuted },
    card: { gap: 10 },
    fileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    fileInfo: { flex: 1, gap: 4 },
    fileName: { ...type.bodyStrong, fontSize: type.size.base, color: c.text },
    sectionLabel: { ...type.bodyStrong, fontSize: type.size.xs, letterSpacing: 0.8, color: c.textMuted },
    chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    remuxRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
    hint: { ...type.body, fontSize: type.size.sm, color: c.textMuted },
    ctaWrap: { marginTop: 14 },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    statusText: { ...type.bodyStrong, fontSize: type.size.base, color: c.text, flex: 1 },
    outPath: { ...type.mono, fontSize: type.size.xs, color: c.textMuted },
    errorText: { ...type.body, fontSize: type.size.md, color: c.danger, flex: 1 },
  });
