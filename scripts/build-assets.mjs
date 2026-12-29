/* global process, console */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const rawDir = path.join(os.tmpdir(), 'puzzle-lets-puzzle-glb-raw');
const outDir = path.resolve('public/assets/models');
fs.rmSync(rawDir, { recursive: true, force: true });
fs.mkdirSync(rawDir, { recursive: true });

console.log(`[build-assets] Running Blender CLI -> ${rawDir}`);
const blender = spawnSync(
  'blender',
  ['--background', '--python', 'tools/blender/build_all.py', '--', '--out-dir', rawDir],
  { stdio: 'inherit' },
);
if (blender.status !== 0) {
  process.exit(blender.status ?? 1);
}

console.log(`[build-assets] Compressing GLBs -> ${outDir}`);
const compress = spawnSync(
  process.execPath,
  ['scripts/compress-glbs.mjs', '--in', rawDir, '--out', outDir],
  { stdio: 'inherit' },
);
if (compress.status !== 0) {
  process.exit(compress.status ?? 1);
}

fs.rmSync(rawDir, { recursive: true, force: true });
console.log('[build-assets] Done.');
