/**
 * Pure FFmpeg argument builder for the local Converter (matching MyGo's remux-first rules).
 * No React Native imports so unit tests can run it directly under Node.
 */

export const AUDIO_TARGETS = ['mp3', 'm4a', 'aac', 'opus', 'flac', 'wav'] as const;
export const VIDEO_TARGETS = ['mp4', 'mkv', 'webm', 'avi', 'mov', 'ts'] as const;
export const AUDIO_BITRATES = [128, 192, 256, 320] as const;

export type AudioTarget = (typeof AUDIO_TARGETS)[number];
export type VideoTarget = (typeof VIDEO_TARGETS)[number];
export type ConvertMode = 'audio' | 'video';
export type ConvertTarget = AudioTarget | VideoTarget;
export type AudioBitrate = (typeof AUDIO_BITRATES)[number];

export function isLosslessAudio(target: ConvertTarget): boolean {
  return target === 'flac' || target === 'wav';
}

export function extOfPath(filePath: string): string {
  const m = /\.([a-zA-Z0-9]+)(?:\?.*)?$/.exec(filePath.trim());
  return m ? m[1].toLowerCase() : '';
}

export function buildOutputPath(inputPath: string, target: ConvertTarget): string {
  const base = inputPath.replace(/\.[a-zA-Z0-9]+$/, '');
  return `${base}_converted.${target}`;
}

/** True when a plain stream-copy remux is safe between source and target containers. */
export function canRemuxVideo(sourceExt: string, target: VideoTarget): boolean {
  if (!sourceExt) return false;
  if (sourceExt === target) return true;
  const mp4Family = new Set(['mp4', 'm4v', 'mov', 'mkv', 'ts']);
  if (mp4Family.has(sourceExt) && (target === 'mp4' || target === 'mkv' || target === 'mov' || target === 'ts')) {
    return true;
  }
  return false;
}

export interface ConvertArgsInput {
  inputPath: string;
  outputPath: string;
  mode: ConvertMode;
  target: ConvertTarget;
  bitrateKbps?: AudioBitrate;
  forceReencode?: boolean;
}

/** Builds an FFmpeg argument array for munim-ffmpeg's `execute()`. */
export function buildConvertArgs(input: ConvertArgsInput): string[] {
  const { inputPath, outputPath, mode, target, bitrateKbps = 192, forceReencode = false } = input;
  const args: string[] = ['-y', '-i', inputPath];

  if (mode === 'audio') {
    args.push('-vn');
    switch (target as AudioTarget) {
      case 'mp3':
        args.push('-c:a', 'libmp3lame', '-b:a', `${bitrateKbps}k`);
        break;
      case 'm4a':
      case 'aac':
        args.push('-c:a', 'aac', '-b:a', `${bitrateKbps}k`);
        break;
      case 'opus':
        args.push('-c:a', 'libopus', '-b:a', `${bitrateKbps}k`);
        break;
      case 'flac':
        args.push('-c:a', 'flac');
        break;
      case 'wav':
        args.push('-c:a', 'pcm_s16le');
        break;
    }
    args.push(outputPath);
    return args;
  }

  const vTarget = target as VideoTarget;
  const srcExt = extOfPath(inputPath);
  if (!forceReencode && canRemuxVideo(srcExt, vTarget)) {
    args.push('-c', 'copy');
    if (vTarget === 'mp4' || vTarget === 'mov') args.push('-movflags', '+faststart');
    args.push(outputPath);
    return args;
  }

  // Re-encode fallback using LGPL-safe codecs bundled in munim-ffmpeg.
  switch (vTarget) {
    case 'webm':
      args.push('-c:v', 'libvpx-vp9', '-crf', '30', '-b:v', '0', '-c:a', 'libopus', '-b:a', '128k');
      break;
    case 'avi':
      args.push('-c:v', 'mpeg4', '-q:v', '4', '-c:a', 'libmp3lame', '-b:a', '192k');
      break;
    default:
      args.push('-c:v', 'mpeg4', '-q:v', '3', '-c:a', 'aac', '-b:a', '192k');
      if (vTarget === 'mp4' || vTarget === 'mov') args.push('-movflags', '+faststart');
      break;
  }
  args.push(outputPath);
  return args;
}
