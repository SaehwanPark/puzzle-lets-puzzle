import { PROVISIONAL_CONFIG } from '../config/provisional';
import { formatBalanceReport, formatMultiSeedBalanceReport } from './report';
import { runBalanceMatrix, runMultiSeedBalance } from './runner';
import type { ExecutionProfile } from './types';

export interface CliResult {
  readonly exitCode: number;
  readonly output: string;
}

function parseSingleSeed(args: readonly string[]): number | null {
  const idx = args.indexOf('--seed');
  if (idx === -1) return null;
  const raw = args[idx + 1];
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseMultiSeeds(args: readonly string[]): readonly number[] | null {
  const idx = args.indexOf('--seeds');
  if (idx === -1) return null;
  const raw = args[idx + 1];
  if (!raw) return null;
  const parsed = raw
    .split(',')
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((n) => Number.isFinite(n));
  return parsed.length > 0 ? parsed : null;
}

function parseProfileFilter(args: readonly string[]): readonly ExecutionProfile[] | undefined {
  const idx = args.indexOf('--profile');
  if (idx === -1) return undefined;
  const raw = args[idx + 1];
  if (raw === 'FLOOR' || raw === 'BASELINE' || raw === 'SKILLED') {
    return [raw];
  }
  return undefined;
}

function stringifyReport(report: unknown): string {
  return JSON.stringify(
    report,
    (_key, value: unknown) => (value === Infinity ? 'Infinity' : value),
    2,
  );
}

export function runBalanceCli(args: readonly string[]): CliResult {
  const singleSeed = parseSingleSeed(args);
  const explicitSeeds = parseMultiSeeds(args);
  const profiles = parseProfileFilter(args);
  const jsonOnly = args.includes('--json');

  if (singleSeed !== null && explicitSeeds === null) {
    const report = runBalanceMatrix(PROVISIONAL_CONFIG, {
      seed: singleSeed,
      thresholds: PROVISIONAL_CONFIG.balanceThresholds,
      ...(profiles ? { profiles } : {}),
    });
    return {
      exitCode: report.summary.hardGatesPassed ? 0 : 1,
      output: jsonOnly ? stringifyReport(report) : formatBalanceReport(report),
    };
  }

  const seeds = explicitSeeds ?? PROVISIONAL_CONFIG.balanceSeeds;
  const report = runMultiSeedBalance(PROVISIONAL_CONFIG, {
    seeds,
    thresholds: PROVISIONAL_CONFIG.balanceThresholds,
    ...(profiles ? { profiles } : {}),
  });
  return {
    exitCode: report.summary.hardGatesPassed ? 0 : 1,
    output: jsonOnly ? stringifyReport(report) : formatMultiSeedBalanceReport(report),
  };
}
