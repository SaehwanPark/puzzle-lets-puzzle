/* global process, console */
import path from 'node:path';
import { runnerImport } from 'vite';

const entry = path.resolve(process.cwd(), 'src/sim/run/cli-run.ts');
const { module } = await runnerImport(entry);
const result = module.runSimCli(process.argv.slice(2));
process.stdout.write(`${result.output}\n`);
if (result.exitCode !== 0) {
  process.exitCode = result.exitCode;
  console.error(`\n[sim:run] 하드 게이트 미달 항목이 있습니다 (exitCode=${result.exitCode}).`);
}
