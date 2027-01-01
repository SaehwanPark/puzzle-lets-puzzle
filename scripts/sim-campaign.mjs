/* global process */
import path from 'node:path';
import { runnerImport } from 'vite';

const args = process.argv.slice(2);
const pressure = args.includes('--pressure');
const growth = args.includes('--growth');
if (
  (growth && pressure) ||
  args.some((arg) => !['--json', '--pressure', '--growth'].includes(arg))
) {
  throw new Error('Usage: pnpm run sim:campaign [--pressure | --growth] [--json]');
}
const mode = growth ? 'growth' : pressure ? 'pressure' : 'report';
const { module } = await runnerImport(path.resolve('src/sim/campaign/' + mode + '.ts'));
const audit = growth
  ? module.growthAudit()
  : pressure
    ? module.pressureAudit()
    : module.campaignAudit();
const format = growth ? module.formatGrowth : pressure ? module.formatPressure : module.formatAudit;
process.stdout.write(`${args.includes('--json') ? JSON.stringify(audit) : format(audit)}\n`);
