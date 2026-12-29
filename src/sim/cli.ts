import { PROVISIONAL_CONFIG } from '../config/provisional';
import { formatBalanceReport } from './report';
import { runBalanceMatrix } from './runner';
import type { ExecutionProfile } from './types';

export interface CliResult {
  readonly exitCode: number;
  readonly output: string;
}

function parseSeed(args: readonly string[], fallback: number): number {
  const idx = args.indexOf('--seed');
  if (idx === -1) return fallback;
  const raw = args[idx + 1];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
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

export function runBalanceCli(args: readonly string[]): CliResult {
  const seed = parseSeed(args, PROVISIONAL_CONFIG.defaultSeed);
  const profiles = parseProfileFilter(args);
  const jsonOnly = args.includes('--json');

  const report = runBalanceMatrix(PROVISIONAL_CONFIG, {
    seed,
    thresholds: PROVISIONAL_CONFIG.balanceThresholds,
    ...(profiles ? { profiles } : {}),
  });

  const output = jsonOnly
    ? JSON.stringify(report, (_key, value: unknown) => (value === Infinity ? 'Infinity' : value), 2)
    : formatBalanceReport(report);
  return {
    exitCode: report.summary.passed ? 0 : 1,
    output,
  };
}
