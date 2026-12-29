/* global process, console */
import path from 'node:path';
import { runnerImport } from 'vite';

const entry = path.resolve(process.cwd(), 'src/sim/cli.ts');
const { module } = await runnerImport(entry);
const result = module.runBalanceCli(process.argv.slice(2));
process.stdout.write(`${result.output}\n`);
if (result.exitCode !== 0) {
  process.exitCode = result.exitCode;
  console.error(`\n[sim:balance] 하드 게이트 미달 항목이 있습니다 (exitCode=${result.exitCode}).`);
}
