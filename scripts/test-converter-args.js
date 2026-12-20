#!/usr/bin/env node
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const url = pathToFileURL(path.join(__dirname, '..', 'utils', 'converter', 'args.ts')).href;
  const cv = await import(url);

  assert.equal(cv.isLosslessAudio('flac'), true);
  assert.equal(cv.isLosslessAudio('wav'), true);
  assert.equal(cv.isLosslessAudio('mp3'), false);

  assert.equal(cv.canRemuxVideo('mkv', 'mp4'), true);
  assert.equal(cv.canRemuxVideo('mp4', 'webm'), false);

  const mp3 = cv.buildConvertArgs({
    inputPath: '/a/video.mp4',
    outputPath: '/a/video_converted.mp3',
    mode: 'audio',
    target: 'mp3',
    bitrateKbps: 320,
  });
  assert.deepEqual(mp3, ['-y', '-i', '/a/video.mp4', '-vn', '-c:a', 'libmp3lame', '-b:a', '320k', '/a/video_converted.mp3']);

  const flac = cv.buildConvertArgs({
    inputPath: '/a/video.mp4',
    outputPath: '/a/video_converted.flac',
    mode: 'audio',
    target: 'flac',
    bitrateKbps: 320,
  });
  assert.equal(flac.includes('-b:a'), false);

  const remux = cv.buildConvertArgs({
    inputPath: '/a/video.mkv',
    outputPath: '/a/video_converted.mp4',
    mode: 'video',
    target: 'mp4',
  });
  assert.deepEqual(remux, ['-y', '-i', '/a/video.mkv', '-c', 'copy', '-movflags', '+faststart', '/a/video_converted.mp4']);

  const webm = cv.buildConvertArgs({
    inputPath: '/a/video.mp4',
    outputPath: '/a/video_converted.webm',
    mode: 'video',
    target: 'webm',
  });
  assert.equal(webm.includes('libvpx-vp9'), true);
  assert.equal(webm.includes('libopus'), true);

  console.log('test-converter-args: all checks passed');
})();
