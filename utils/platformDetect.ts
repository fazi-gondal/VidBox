import { PLATFORM_PILL_COLORS } from '../constants/theme';

export function detectPlatform(url: string): string {
  const raw = url.trim().toLowerCase();
  if (!raw) return '';
  if (raw.includes('youtube.com') || raw.includes('youtu.be')) return 'YouTube';
  if (raw.includes('tiktok.com')) return 'TikTok';
  if (raw.includes('instagram.com') || raw.includes('instagr.am')) return 'Instagram';
  if (raw.includes('facebook.com') || raw.includes('fb.watch') || raw.includes('fb.com')) return 'Facebook';
  if (raw.includes('twitter.com') || raw.includes('x.com') || raw.includes('t.co')) return 'X / Twitter';
  if (raw.includes('snapchat.com')) return 'Snapchat';
  if (raw.includes('reddit.com') || raw.includes('redd.it')) return 'Reddit';
  if (raw.includes('pinterest.com') || raw.includes('pin.it')) return 'Pinterest';
  if (raw.includes('threads.net')) return 'Threads';
  if (raw.includes('vimeo.com')) return 'Vimeo';
  if (raw.includes('dailymotion.com') || raw.includes('dai.ly')) return 'Dailymotion';
  if (raw.includes('twitch.tv')) return 'Twitch';
  if (raw.includes('linkedin.com')) return 'LinkedIn';
  if (raw.includes('bilibili.com') || raw.includes('b23.tv')) return 'Bilibili';
  return 'Video';
}

export function platformColor(platform: string, fallback: string): string {
  return PLATFORM_PILL_COLORS[platform] ?? fallback;
}

export function isHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https?:\/\/\S+/i.test(trimmed);
}

export function isTorrentLike(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return trimmed.startsWith('magnet:') || /\.torrent(\?|#|$)/i.test(trimmed);
}

export const SUPPORTED_PLATFORMS = [
  'YouTube',
  'TikTok',
  'Instagram',
  'Facebook',
  'X / Twitter',
  'Snapchat',
] as const;
