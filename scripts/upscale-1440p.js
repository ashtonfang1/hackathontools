#!/usr/bin/env node
'use strict';

// Upscales a finished video to 2560x1440 with FFmpeg Lanczos so a 1440p upload
// can push YouTube toward its sharper VP9 path.
// Usage: node scripts/upscale-1440p.js <input.mp4> [output.mp4] [--out output.mp4]
// Upscaling adds no real detail. It only changes the upload resolution.

require('./_runtime');

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TARGET_WIDTH = 2560;
const TARGET_HEIGHT = 1440;
const FILTER =
  `scale=${TARGET_WIDTH}:${TARGET_HEIGHT}:flags=lanczos:force_original_aspect_ratio=decrease:out_color_matrix=bt709:out_range=tv,` +
  `pad=${TARGET_WIDTH}:${TARGET_HEIGHT}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,format=yuv420p`;

function usage() {
  console.log('Usage: node scripts/upscale-1440p.js <input.mp4> [output.mp4] [--out output.mp4]');
  console.log('Example: npm run video:1440p -- workspace/media/demo-final.mp4 workspace/media/demo-1440p.mp4');
}

function defaultOutput(input) {
  const dir = path.dirname(input);
  const base = path.basename(input).replace(/\.[^.]+$/, '');
  return path.join(dir, `${base}-1440p.mp4`);
}

function parseArgs(argv) {
  let input = null;
  let output = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      return { help: true };
    }
    if (arg === '--out' || arg === '-o') {
      output = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--out=')) {
      output = arg.slice('--out='.length);
    } else if (!input) {
      input = arg;
    } else if (!output) {
      output = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }
  if (!input) {
    throw new Error('Missing input file.');
  }
  return { input, output: output || defaultOutput(input) };
}

function probe(file) {
  const result = spawnSync(
    'ffprobe',
    [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,codec_name,pix_fmt,color_range,color_space,color_primaries,color_transfer',
      '-show_entries', 'format=duration,size',
      '-of', 'json',
      file,
    ],
    { encoding: 'utf8' }
  );
  if (result.error) {
    throw new Error(`ffprobe could not run: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`ffprobe failed: ${(result.stderr || '').trim()}`);
  }
  const data = JSON.parse(result.stdout);
  const stream = data.streams && data.streams[0];
  if (!stream) {
    throw new Error('No video stream found in output.');
  }
  return {
    width: stream.width,
    height: stream.height,
    codec: stream.codec_name,
    pixFmt: stream.pix_fmt,
    colorRange: stream.color_range,
    colorSpace: stream.color_space,
    colorPrimaries: stream.color_primaries,
    colorTransfer: stream.color_transfer,
    duration: data.format ? Number(data.format.duration) : NaN,
    size: data.format ? Number(data.format.size) : NaN,
  };
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    usage();
    process.exitCode = 1;
    return;
  }
  if (args.help) {
    usage();
    return;
  }

  const input = path.resolve(args.input);
  const output = path.resolve(args.output);
  if (!fs.existsSync(input)) {
    console.error(`Input file not found: ${input}`);
    process.exitCode = 1;
    return;
  }
  if (input === output) {
    console.error('Input and output must be different files.');
    process.exitCode = 1;
    return;
  }
  fs.mkdirSync(path.dirname(output), { recursive: true });

  const ffmpegArgs = [
    '-hide_banner',
    '-y',
    '-i', input,
    '-map', '0:v:0',
    '-map', '0:a:0?',
    '-vf', FILTER,
    '-c:v', 'libx264',
    '-crf', '18',
    '-preset', 'fast',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-color_range', 'tv',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-c:a', 'copy',
    '-movflags', '+faststart',
    output,
  ];

  console.log(`Input:  ${input}`);
  console.log(`Output: ${output}`);
  console.log(`Filter: ${FILTER}`);
  console.log('Running FFmpeg...');

  const result = spawnSync('ffmpeg', ffmpegArgs, { stdio: 'inherit' });
  if (result.error) {
    console.error(`ffmpeg could not run: ${result.error.message}`);
    process.exitCode = 1;
    return;
  }
  if (result.status !== 0) {
    console.error(`FFmpeg failed with exit code ${result.status}.`);
    process.exitCode = 1;
    return;
  }

  let info;
  try {
    info = probe(output);
  } catch (err) {
    console.error(`Could not verify output: ${err.message}`);
    process.exitCode = 1;
    return;
  }
  if (info.width !== TARGET_WIDTH || info.height !== TARGET_HEIGHT) {
    console.error(`Unexpected output size: ${info.width}x${info.height}. Expected ${TARGET_WIDTH}x${TARGET_HEIGHT}.`);
    process.exitCode = 1;
    return;
  }
  const badColor = [
    ['color range', info.colorRange, ['tv', 'limited']],
    ['color space', info.colorSpace, ['bt709']],
    ['color primaries', info.colorPrimaries, ['bt709']],
    ['color transfer', info.colorTransfer, ['bt709']],
  ].filter(([, value, ok]) => value && !ok.includes(String(value).toLowerCase()));
  if (badColor.length > 0) {
    console.error(`Unexpected color tags: ${badColor.map(([label, value]) => `${label}=${value}`).join(', ')}.`);
    process.exitCode = 1;
    return;
  }

  const sizeMb = info.size / (1024 * 1024);
  const minutes = Math.floor(info.duration / 60);
  const seconds = (info.duration % 60).toFixed(1).padStart(4, '0');
  console.log(
    `Verified: ${info.width}x${info.height} ${info.codec} ${info.pixFmt}, ` +
      `BT.709 ${info.colorSpace || 'bt709'} / ${info.colorPrimaries || 'bt709'} / ${info.colorTransfer || 'bt709'} ${info.colorRange || 'tv'}, ` +
      `${minutes}:${seconds}, ${sizeMb.toFixed(2)} MB.`
  );
  console.log('Upload this 1440p file as Unlisted and not made for kids. For audio normalization and CRF 16, prefer npm run video:youtube.');
}

main();
