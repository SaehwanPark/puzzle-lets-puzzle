/* global process */
import path from 'node:path';
import { runnerImport } from 'vite';

const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--json')) throw new Error('Usage: pnpm run sim:campaign [--json]');
const { module } = await runnerImport(path.resolve('src/sim/campaign/report.ts'));
const audit = module.campaignAudit();
process.stdout.write(
  `${args.includes('--json') ? JSON.stringify(audit) : module.formatAudit(audit)}\n`,
);
