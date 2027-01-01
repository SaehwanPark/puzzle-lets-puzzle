/* global process */
import path from 'node:path';
import { runnerImport } from 'vite';

const args = process.argv.slice(2);
if (args.some((arg) => !['--json', '--pressure'].includes(arg))) {
  throw new Error('Usage: pnpm run sim:campaign [--pressure] [--json]');
}
const pressure = args.includes('--pressure');
const { module } = await runnerImport(
  path.resolve(pressure ? 'src/sim/campaign/pressure.ts' : 'src/sim/campaign/report.ts'),
);
const audit = pressure ? module.pressureAudit() : module.campaignAudit();
const format = pressure ? module.formatPressure : module.formatAudit;
process.stdout.write(`${args.includes('--json') ? JSON.stringify(audit) : format(audit)}\n`);
