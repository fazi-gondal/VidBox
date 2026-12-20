/**
 * Pure helpers ported from ref/video-downloader-mygo for advanced YouTube analysis:
 * - Combined final-size estimation without double-counting muxed streams
 * - Container compatibility rules (auto-MKV when >1 audio track or >1 subtitle)
 * - Multi-audio deduplication (one best Opus track per language)
 * - YouTube 360° equirectangular preference & packed-mesh exclusion
 * - Creator-provided subtitle filtering (excludes YouTube automatic captions)
 */

export type ContainerChoice = 'mp4' | 'mkv' | 'webm';

export interface MediaFormatInfo {
  id: string;
  ext: string;
  height?: number | null;
  fps?: number | null;
  vcodec?: string | null;
  acodec?: string | null;
  filesize?: number | null;
  filesizeApprox?: number | null;
  tbrKbps?: number | null;
  abrKbps?: number | null;
  vbrKbps?: number | null;
  language?: string | null;
  projection?: string | null;
  isAutoCaption?: boolean;
}

export interface SizeEstimate {
  bytes: number;
  approximate: boolean;
}

export function isCombinedStream(f: Pick<MediaFormatInfo, 'vcodec' | 'acodec'>): boolean {
  const hasV = !!f.vcodec && f.vcodec !== 'none';
  const hasA = !!f.acodec && f.acodec !== 'none';
  return hasV && hasA;
}

export function streamBytes(f: MediaFormatInfo, durationSec?: number | null): SizeEstimate | null {
  if (typeof f.filesize === 'number' && f.filesize > 0) {
    return { bytes: f.filesize, approximate: false };
  }
  if (typeof f.filesizeApprox === 'number' && f.filesizeApprox > 0) {
    return { bytes: f.filesizeApprox, approximate: true };
  }
  const kbps = f.tbrKbps ?? f.vbrKbps ?? f.abrKbps;
  if (typeof kbps === 'number' && kbps > 0 && typeof durationSec === 'number' && durationSec > 0) {
    return { bytes: Math.round((kbps * 1000 * durationSec) / 8), approximate: true };
  }
  return null;
}

/**
 * Sums the physical streams that will be downloaded once.
 * If the selected video stream is already combined (muxed video+audio), audio tracks are not double-counted.
 */
export function estimateCombinedSize(
  video: MediaFormatInfo | null,
  audioTracks: readonly MediaFormatInfo[],
  durationSec?: number | null,
): SizeEstimate | null {
  let total = 0;
  let approximate = false;
  let countedAny = false;

  if (video) {
    const v = streamBytes(video, durationSec);
    if (v) {
      total += v.bytes;
      approximate = approximate || v.approximate;
      countedAny = true;
    }
    if (isCombinedStream(video)) {
      return countedAny ? { bytes: total, approximate } : null;
    }
  }

  for (const a of audioTracks) {
    const est = streamBytes(a, durationSec);
    if (est) {
      total += est.bytes;
      approximate = approximate || est.approximate;
      countedAny = true;
    }
  }

  return countedAny ? { bytes: total, approximate } : null;
}

/**
 * MyGo rule: multiple audio tracks or multiple subtitles require MKV.
 */
export function resolveContainer(
  requested: ContainerChoice,
  audioTrackCount: number,
  subtitleCount: number,
): { container: ContainerChoice; forcedMkv: boolean; reason: string | null } {
  if (audioTrackCount > 1) {
    return {
      container: 'mkv',
      forcedMkv: requested !== 'mkv',
      reason: 'Multiple audio tracks require MKV.',
    };
  }
  if (subtitleCount > 1) {
    return {
      container: 'mkv',
      forcedMkv: requested !== 'mkv',
      reason: 'Multiple subtitles require MKV.',
    };
  }
  return { container: requested, forcedMkv: false, reason: null };
}

/**
 * Keep one best Opus track per language (highest bitrate/size).
 */
export function pickBestAudioPerLanguage(tracks: readonly MediaFormatInfo[]): MediaFormatInfo[] {
  const byLang = new Map<string, MediaFormatInfo>();
  for (const t of tracks) {
    if (!t.acodec || t.acodec === 'none') continue;
    const lang = (t.language || 'und').toLowerCase();
    const prev = byLang.get(lang);
    const tIsOpus = t.acodec.toLowerCase().includes('opus');
    const pIsOpus = prev ? (prev.acodec ?? '').toLowerCase().includes('opus') : false;
    const tScore = (tIsOpus ? 1_000_000 : 0) + (t.abrKbps ?? t.tbrKbps ?? 0);
    const pScore = prev ? (pIsOpus ? 1_000_000 : 0) + (prev.abrKbps ?? prev.tbrKbps ?? 0) : -1;
    if (!prev || tScore > pScore) {
      byLang.set(lang, t);
    }
  }
  return [...byLang.values()];
}

/**
 * YouTube 360° filter: exclude packed mesh streams; prefer equirectangular when present.
 */
export function filter360Formats(formats: readonly MediaFormatInfo[]): MediaFormatInfo[] {
  const noMesh = formats.filter((f) => !(f.projection ?? '').toLowerCase().includes('mesh'));
  const equi = noMesh.filter((f) => (f.projection ?? '').toLowerCase().includes('equirect'));
  return equi.length > 0 ? equi : noMesh;
}

/**
 * Keep creator-provided subtitles only (exclude YouTube automatic captions).
 */
export function filterCreatorSubtitles<T extends { isAutoCaption?: boolean }>(subs: readonly T[]): T[] {
  return subs.filter((s) => !s.isAutoCaption);
}
