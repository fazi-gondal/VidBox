#!/usr/bin/env node
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const url = pathToFileURL(path.join(__dirname, '..', 'utils', 'youtubeAdvanced.ts')).href;
  const yt = await import(url);

  // Combined size estimate: separate video + audio
  const est1 = yt.estimateCombinedSize(
    { id: '137', ext: 'mp4', vcodec: 'avc1', acodec: 'none', filesize: 1000 },
    [{ id: '251', ext: 'webm', vcodec: 'none', acodec: 'opus', filesize: 250 }],
  );
  assert.deepEqual(est1, { bytes: 1250, approximate: false });

  // Combined (muxed) stream must NOT double-count audio
  const est2 = yt.estimateCombinedSize(
    { id: '18', ext: 'mp4', vcodec: 'avc1', acodec: 'mp4a', filesize: 2000 },
    [{ id: '251', ext: 'webm', vcodec: 'none', acodec: 'opus', filesize: 500 }],
  );
  assert.deepEqual(est2, { bytes: 2000, approximate: false });

  // Bitrate * duration fallback is marked approximate
  const est3 = yt.estimateCombinedSize(
    { id: 'v1', ext: 'mp4', vcodec: 'vp9', acodec: 'none', vbrKbps: 1000 },
    [],
    8,
  );
  assert.deepEqual(est3, { bytes: 1_000_000, approximate: true });

  // Container rules: auto-MKV on multi-audio or multi-subtitles
  assert.deepEqual(yt.resolveContainer('mp4', 2, 0), {
    container: 'mkv',
    forcedMkv: true,
    reason: 'Multiple audio tracks require MKV.',
  });
  assert.deepEqual(yt.resolveContainer('webm', 1, 2), {
    container: 'mkv',
    forcedMkv: true,
    reason: 'Multiple subtitles require MKV.',
  });
  assert.deepEqual(yt.resolveContainer('mp4', 1, 1), {
    container: 'mp4',
    forcedMkv: false,
    reason: null,
  });

  // Deduplicate audio to one best Opus per language
  const picked = yt.pickBestAudioPerLanguage([
    { id: 'a1', ext: 'm4a', acodec: 'mp4a', abrKbps: 128, language: 'en' },
    { id: 'a2', ext: 'webm', acodec: 'opus', abrKbps: 96, language: 'en' },
    { id: 'a3', ext: 'webm', acodec: 'opus', abrKbps: 160, language: 'en' },
    { id: 'a4', ext: 'webm', acodec: 'opus', abrKbps: 128, language: 'ur' },
  ]);
  assert.deepEqual(picked.map((t) => t.id).sort(), ['a3', 'a4']);

  // 360 filter excludes packed mesh and prefers equirectangular
  const f360 = yt.filter360Formats([
    { id: 'm', ext: 'mp4', projection: 'mesh' },
    { id: 'e', ext: 'mp4', projection: 'equirectangular' },
    { id: 'n', ext: 'mp4', projection: null },
  ]);
  assert.deepEqual(f360.map((f) => f.id), ['e']);

  // Creator subtitles only
  const subs = yt.filterCreatorSubtitles([
    { lang: 'en', isAutoCaption: true },
    { lang: 'ur', isAutoCaption: false },
  ]);
  assert.deepEqual(subs.map((s) => s.lang), ['ur']);

  console.log('test-youtube-advanced: all checks passed');
})();
