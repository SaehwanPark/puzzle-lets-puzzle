/* global process, console */
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, quantize, reorder } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

function parseArgs(argv) {
  let inDir = path.resolve('public/assets/models');
  let outDir = inDir;
  let reportPath = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--in' && argv[i + 1]) {
      inDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--out' && argv[i + 1]) {
      outDir = path.resolve(argv[i + 1]);
      i += 1;
    } else if (arg === '--report' && argv[i + 1]) {
      reportPath = path.resolve(argv[i + 1]);
      i += 1;
    }
  }
  return { inDir, outDir, reportPath };
}

function listGlbs(dir) {
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.glb'))
    .sort();
}

async function main() {
  const { inDir, outDir, reportPath } = parseArgs(process.argv.slice(2));
  fs.mkdirSync(outDir, { recursive: true });
  await MeshoptEncoder.ready;

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

  const files = listGlbs(inDir);
  const rows = [];
  let totalBefore = 0;
  let totalAfter = 0;

  for (const name of files) {
    const srcPath = path.join(inDir, name);
    const dstPath = path.join(outDir, name);
    const beforeBytes = fs.statSync(srcPath).size;

    const document = await io.read(srcPath);
    // Keep node/material/clip names intact; skip join/flatten/simplify so
    // speech_anchor, *_outline, and runtime emissive material lookups stay exact.
    await document.transform(
      quantize({
        quantizePosition: 14,
        quantizeNormal: 10,
        quantizeTexcoord: 12,
        quantizeColor: 8,
        quantizeGeneric: 12,
      }),
      reorder({ encoder: MeshoptEncoder }),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    );

    const binary = await io.writeBinary(document);
    fs.writeFileSync(dstPath, binary);
    const afterBytes = binary.byteLength;
    totalBefore += beforeBytes;
    totalAfter += afterBytes;
    const savedPct = beforeBytes > 0 ? ((1 - afterBytes / beforeBytes) * 100).toFixed(1) : '0.0';
    rows.push({ name, beforeBytes, afterBytes, savedPct: Number(savedPct) });
    console.log(
      `  ${name.padEnd(32)} ${(beforeBytes / 1024).toFixed(1).padStart(7)} KB -> ${(afterBytes / 1024).toFixed(1).padStart(7)} KB  (-${savedPct}%)`,
    );
  }

  const totalPct = totalBefore > 0 ? ((1 - totalAfter / totalBefore) * 100).toFixed(1) : '0.0';
  console.log(
    `=== Compressed ${files.length} GLBs: ${(totalBefore / 1024 / 1024).toFixed(2)} MB -> ${(totalAfter / 1024 / 1024).toFixed(2)} MB (-${totalPct}%) ===`,
  );

  if (reportPath) {
    fs.mkdirSync(path.dirname(reportPath), { recursive: true });
    fs.writeFileSync(
      reportPath,
      JSON.stringify(
        { count: files.length, totalBefore, totalAfter, savedPct: Number(totalPct), rows },
        null,
        2,
      ),
    );
  }
}

main().catch((err) => {
  console.error('[compress-glbs] Failed:', err);
  process.exit(1);
});
