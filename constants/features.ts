/**
 * Central feature flags for VidBox.
 * Torrent-related features are hidden/gated rather than deleted so they can be
 * re-enabled later without restoring code or breaking native JNI bindings.
 */
export const FEATURES = {
  torrents: false,
  debrid: false,
  feeds: false,
  torrentSearch: false,
  watchRules: false,
  localConverter: true,
  youtubeAdvanced: true,
} as const;
