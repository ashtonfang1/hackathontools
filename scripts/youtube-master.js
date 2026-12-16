#!/usr/bin/env node
'use strict';

// Builds the highest-quality SDR YouTube upload master from a finished video.
//
// Target settings follow YouTube's recommended upload encoding settings:
// https://support.google.com/youtube/answer/1722171
// - MP4, faststart (moov at front), no edit lists.
// - H.264 High profile, 4:2:0 8-bit, CRF 16, preset slow, 2 B-frames, closed GOP
//   of half the frame rate, BT.709 limited range.
// - 2560x1440 by default, or 3840x2160 with --height 2160. Never downscales.
// - Audio: loudnorm to -14 LUFS / -1 dBTP (an observed YouTube reference, not an
//   official YouTube target), AAC-LC 384 kbps, 48 kHz stereo.
//
// Usage:
//   node scripts/youtube-master.js <input> [output] [--height 1440|2160]
//        [--crf 16] [--preset slow] [--out output.mp4] [--dry-run]

require('./_runtime');

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TARGETS = {
  1440: { width: 2560, height: 1440 },
  2160: { width: 3840, height: 2160 },
};
const DEFAULT_HEIGHT = 1440;
const DEFAULT_CRF = 16;
const DEFAULT_PRESET = 'slow';
const TARGET_LUFS = -14;
const TRUE_PEAK_DBTP = -1;
const LOUDNESS_RANGE = 11;
const AUDIO_RATE = 48000;
const AUDIO_BITRATE = '384k';

// YouTube's reference SDR video bitrates in Mbps. Standard frame rate is
// 24-30 fps; high frame rate is 48-60 fps.
const REFERENCE_MBPS = {
  '1440p': { standard: [16, 16], high: [24, 24] },
  '2160p': { standard: [35, 45], high: [53, 68] },
};

function usage() {
  console.log('Usage: node scripts/youtube-master.js <input> [output] [options]');
  console.log('Options:');
  console.log(`  --height <1440|2160>  Minimum target resolution (default ${DEFAULT_HEIGHT}). Never downscales.`);
  console.log(`  --crf <n>             H.264 CRF, lower is better (default ${DEFAULT_CRF}).`);
  console.log(`  --preset <name>       x264 preset (default ${DEFAULT_PRESET}). Use medium for faster encodes.`);
  console.log('  --out <file>          Output path (default: <input>-youtube-<output height>p.mp4).');
  console.log('  --dry-run             Print the plan and commands without encoding.');
  console.log('Example: npm run video:youtube -- workspace/media/demo-final.mp4 --height 1440');
}

function parseArgs(argv) {
  const opts = { height: DEFAULT_HEIGHT, crf: DEFAULT_CRF, preset: DEFAULT_PRESET };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') return { help: true };
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--height' || arg === '--res') opts.height = Number(argv[(i += 1)]);
    else if (arg.startsWith('--height=')) opts.height = Number(arg.slice('--height='.length));
    else if (arg === '--crf') opts.crf = Number(argv[(i += 1)]);
    else if (arg.startsWith('--crf=')) opts.crf = Number(arg.slice('--crf='.length));
    else if (arg === '--preset') opts.preset = String(argv[(i += 1)] || '');
    else if (arg.startsWith('--preset=')) opts.preset = arg.slice('--preset='.length);
    else if (arg === '--out' || arg === '-o') opts.output = argv[(i += 1)];
    else if (arg.startsWith('--out=')) opts.output = arg.slice('--out='.length);
    else if (!opts.input) opts.input = arg;
    else if (!opts.output) opts.output = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (!opts.input) throw new Error('Missing input file.');
  if (!TARGETS[opts.height]) throw new Error(`--height must be 1440 or 2160 (got ${opts.height}).`);
  if (!Number.isFinite(opts.crf) || opts.crf < 0 || opts.crf > 51) {
    throw new Error('--crf must be a number from 0 to 51.');
  }
  if (!opts.preset) throw new Error('--preset must not be empty.');
  return opts;
}

function parseFraction(value) {
  if (!value || value === '0/0') return null;
  const [num, den] = String(value).split('/').map(Number);
  if (!Number.isFinite(num)) return null;
  if (den === undefined) return num || null;
  if (!den) return num || null;
  return num / den;
}

function probe(file) {
  const result = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
  );
  if (result.error) throw new Error(`ffprobe could not run: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`ffprobe failed: ${(result.stderr || '').trim()}`);
  const data = JSON.parse(result.stdout);
  const streams = data.streams || [];
  const video = streams.find((stream) => stream.codec_type === 'video');
  const audio = streams.find((stream) => stream.codec_type === 'audio');
  if (!video) throw new Error('No video stream found in input.');
  const fps = parseFraction(video.avg_frame_rate) || parseFraction(video.r_frame_rate) || 30;
  return {
    video,
    audio,
    fps,
    duration: Number(data.format?.duration) || 0,
    size: Number(data.format?.size) || 0,
    bitRate: Number(data.format?.bit_rate) || 0,
  };
}

function targetDimensions(input, targetHeight) {
  const box = TARGETS[targetHeight];
  const inWidth = Number(input.video.width);
  const inHeight = Number(input.video.height);
  if (inHeight >= box.height) {
    // Never downscale. Keep the source size (even numbers for yuv420p).
    const width = Math.max(box.width, inWidth) + (Math.max(box.width, inWidth) % 2);
    const height = inHeight + (inHeight % 2);
    return { width, height, upscaled: false };
  }
  return { width: box.width, height: box.height, upscaled: true };
}

function parseLoudnormJson(stderr) {
  const start = stderr.lastIndexOf('{');
  const end = stderr.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(stderr.slice(start, end + 1));
    const values = {
      inputI: Number(parsed.input_i),
      inputTp: Number(parsed.input_tp),
      inputLra: Number(parsed.input_lra),
      inputThresh: Number(parsed.input_thresh),
      targetOffset: Number(parsed.target_offset),
    };
    if (!Object.values(values).every(Number.isFinite)) return null;
    return values;
  } catch (_) {
    return null;
  }
}

function measureLoudness(file) {
  const filter = `loudnorm=I=${TARGET_LUFS}:TP=${TRUE_PEAK_DBTP}:LRA=${LOUDNESS_RANGE}:print_format=json`;
  const result = spawnSync(
    'ffmpeg',
    ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', filter, '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
  );
  if (result.error || result.status !== 0) return null;
  return parseLoudnormJson(result.stderr || '');
}

function quoteArg(arg) {
  if (/^[A-Za-z0-9_./:=,@%+-]+$/.test(arg)) return arg;
  return `'${arg.replace(/'/g, `'\\''`)}'`;
}

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(1).padStart(4, '0');
  return `${mins}:${secs}`;
}

function bitrateReferenceLabel(targetHeight, fps) {
  const key = targetHeight >= 2160 ? '2160p' : '1440p';
  return { key, range: fps >= 45 ? REFERENCE_MBPS[key].high : REFERENCE_MBPS[key].standard };
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    usage();
    process.exitCode = 1;
    return;
  }
  if (opts.help) {
    usage();
    return;
  }

  const input = path.resolve(opts.input);
  if (!fs.existsSync(input)) {
    console.error(`Input file not found: ${input}`);
    process.exitCode = 1;
    return;
  }

  let source;
  try {
    source = probe(input);
  } catch (err) {
    console.error(`Cannot read input: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const dims = targetDimensions(source, opts.height);
  // Name the default output from the real output height, so a source that is
  // already larger than the requested target keeps an accurate name.
  const output = opts.output
    ? path.resolve(opts.output)
    : path.join(path.dirname(input), `${path.basename(input).replace(/\.[^.]+$/, '')}-youtube-${dims.height}p.mp4`);
  if (input === output) {
    console.error('Input and output must be different files.');
    process.exitCode = 1;
    return;
  }
  const hasAudio = Boolean(source.audio);
  const gop = Math.max(1, Math.round(source.fps / 2));
  const fpsLabel = Number.isInteger(source.fps) ? String(source.fps) : source.fps.toFixed(3);
  const videoFilter = [
    `scale=${dims.width}:${dims.height}:flags=lanczos:force_original_aspect_ratio=decrease:out_color_matrix=bt709:out_range=tv`,
    `pad=${dims.width}:${dims.height}:(ow-iw)/2:(oh-ih)/2:color=black`,
    'setsar=1',
    'format=yuv420p',
  ].join(',');
  const x264Params = `keyint=${gop}:min-keyint=${gop}:scenecut=0:open-gop=0`;

  console.log(`Input:  ${input}`);
  console.log(`        ${source.video.width}x${source.video.height} ${fpsLabel} fps, ${formatDuration(source.duration)}, audio: ${hasAudio ? 'yes' : 'no'}`);
  console.log(`Output: ${output}`);
  console.log(`        ${dims.width}x${dims.height} (${dims.upscaled ? 'Lanczos upscale/pad' : 'native size kept, no downscale'}), H.264 High CRF ${opts.crf} preset ${opts.preset}, yuv420p, BT.709, GOP ${gop}, 2 B-frames`);
  if (hasAudio) {
    console.log(`Audio:  ${TARGET_LUFS} LUFS / ${TRUE_PEAK_DBTP} dBTP loudnorm (observed YouTube reference), AAC ${AUDIO_BITRATE}, ${AUDIO_RATE} Hz stereo`);
  } else {
    console.log('Audio:  none in input, output is video only.');
  }

  // Pass 1 for audio: measure the input so pass 2 can normalize linearly.
  let measured = null;
  if (hasAudio && !opts.dryRun) {
    measured = measureLoudness(input);
    if (!measured) {
      console.log('Audio analysis did not return usable numbers; using single-pass loudnorm.');
    }
  }

  const encodeArgs = [
    '-hide_banner',
    '-stats',
    '-y',
    '-i', input,
    '-map', '0:v:0',
  ];
  if (hasAudio) encodeArgs.push('-map', '0:a:0');
  encodeArgs.push(
    '-sn', '-dn',
    '-vf', videoFilter,
    '-c:v', 'libx264',
    '-preset', opts.preset,
    '-crf', String(opts.crf),
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-bf', '2',
    '-b_strategy', '0',
    '-x264-params', x264Params,
    '-color_range', 'tv',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709'
  );

  if (hasAudio) {
    let audioFilter;
    if (measured) {
      audioFilter =
        `loudnorm=I=${TARGET_LUFS}:TP=${TRUE_PEAK_DBTP}:LRA=${LOUDNESS_RANGE}` +
        `:measured_I=${measured.inputI}:measured_TP=${measured.inputTp}` +
        `:measured_LRA=${measured.inputLra}:measured_thresh=${measured.inputThresh}` +
        `:offset=${measured.targetOffset}:linear=true:print_format=summary`;
    } else {
      audioFilter = `loudnorm=I=${TARGET_LUFS}:TP=${TRUE_PEAK_DBTP}:LRA=${LOUDNESS_RANGE}`;
    }
    encodeArgs.push(
      '-af', audioFilter,
      '-ar', String(AUDIO_RATE),
      '-ac', '2',
      '-c:a', 'aac',
      '-b:a', AUDIO_BITRATE
    );
  } else {
    encodeArgs.push('-an');
  }
  encodeArgs.push('-movflags', '+faststart', '-use_editlist', '0', output);

  if (opts.dryRun) {
    if (hasAudio) {
      const pass1 = `ffmpeg -hide_banner -nostats -i ${quoteArg(input)} -vn -af "loudnorm=I=${TARGET_LUFS}:TP=${TRUE_PEAK_DBTP}:LRA=${LOUDNESS_RANGE}:print_format=json" -f null -`;
      console.log('\nPass 1 (audio analysis):');
      console.log(pass1);
    }
    console.log('\nPass 2 (encode):');
    console.log(`ffmpeg ${encodeArgs.map(quoteArg).join(' ')}`);
    return;
  }

  fs.mkdirSync(path.dirname(output), { recursive: true });
  console.log('\nEncoding...');
  const encode = spawnSync('ffmpeg', encodeArgs, { stdio: 'inherit' });
  if (encode.error) {
    console.error(`ffmpeg could not run: ${encode.error.message}`);
    process.exitCode = 1;
    return;
  }
  if (encode.status !== 0) {
    console.error(`FFmpeg failed with exit code ${encode.status}.`);
    process.exitCode = 1;
    return;
  }

  let out;
  try {
    out = probe(output);
  } catch (err) {
    console.error(`Cannot verify output: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const problems = [];
  if (out.video.codec_name !== 'h264') problems.push(`video codec is ${out.video.codec_name}`);
  if (out.video.pix_fmt !== 'yuv420p') problems.push(`pixel format is ${out.video.pix_fmt}`);
  if (Number(out.video.width) !== dims.width || Number(out.video.height) !== dims.height) {
    problems.push(`size is ${out.video.width}x${out.video.height}, expected ${dims.width}x${dims.height}`);
  }
  if (out.video.profile && String(out.video.profile).toLowerCase() !== 'high') {
    problems.push(`H.264 profile is ${out.video.profile}`);
  }
  if (out.video.color_range && !['tv', 'limited'].includes(String(out.video.color_range).toLowerCase())) {
    problems.push(`color range is ${out.video.color_range}`);
  }
  for (const [field, label] of [
    ['color_space', 'color matrix'],
    ['color_primaries', 'color primaries'],
    ['color_transfer', 'color transfer'],
  ]) {
    const value = out.video[field];
    if (value && String(value).toLowerCase() !== 'bt709') problems.push(`${label} is ${value}`);
  }
  if (hasAudio) {
    if (!out.audio) problems.push('audio stream is missing');
    else {
      if (out.audio.codec_name !== 'aac') problems.push(`audio codec is ${out.audio.codec_name}`);
      if (Number(out.audio.sample_rate) !== AUDIO_RATE) problems.push(`audio sample rate is ${out.audio.sample_rate}`);
      if (Number(out.audio.channels) !== 2) problems.push(`audio channels is ${out.audio.channels}`);
    }
  }
  const durationDiff = Math.abs(out.duration - source.duration);
  if (durationDiff > Math.max(0.75, source.duration * 0.01)) {
    problems.push(`duration is ${formatDuration(out.duration)}, input was ${formatDuration(source.duration)}`);
  }
  if (problems.length > 0) {
    console.error(`Output check failed:\n  - ${problems.join('\n  - ')}`);
    process.exitCode = 1;
    return;
  }

  const videoBps = Number(out.video.bit_rate) || 0;
  const videoMbps = videoBps / 1e6;
  const overallMbps = (Number(out.bitRate) || 0) / 1e6;
  const audioReport = out.audio
    ? `AAC ${Math.round((Number(out.audio.bit_rate) || 0) / 1000)} kbps, ${out.audio.sample_rate} Hz, ${out.audio.channels} ch`
    : 'none';
  console.log('\nVerified output:');
  console.log(`  Video: ${out.video.width}x${out.video.height}, ${out.video.codec_name} ${out.video.profile || ''} ${out.video.pix_fmt}, ${fpsLabel} fps, ${out.video.color_primaries || 'bt709'}/${out.video.color_transfer || 'bt709'}/${out.video.color_space || 'bt709'}`);
  console.log(`  Audio: ${audioReport}`);
  console.log(`  File:  ${formatDuration(out.duration)}, ${(out.size / (1024 * 1024)).toFixed(2)} MB, video ${videoMbps.toFixed(2)} Mbps (overall ${overallMbps.toFixed(2)} Mbps)`);
  const ref = bitrateReferenceLabel(dims.height >= 2160 ? 2160 : 1440, out.fps);
  const refText = ref.range[0] === ref.range[1] ? `${ref.range[0]} Mbps` : `${ref.range[0]}-${ref.range[1]} Mbps`;
  console.log(`  YouTube reference for ${ref.key} at ${out.fps >= 45 ? 'high' : 'standard'} frame rate: ${refText}. YouTube sets no bitrate limit; CRF keeps quality constant.`);

  if (out.audio) {
    const finalLoud = measureLoudness(output);
    if (finalLoud) {
      console.log(`  Loudness check: ${finalLoud.inputI.toFixed(1)} LUFS integrated, ${finalLoud.inputTp.toFixed(1)} dBTP true peak (target ${TARGET_LUFS} LUFS, at most ${TRUE_PEAK_DBTP} dBTP).`);
    }
  }
  console.log('\nUpload this file directly. Always upload as Unlisted and mark "No, it\'s not made for kids."');
}

try {
  main();
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
