import { version } from '../../../package.json';
import { DIFFICULTY_IDS } from '../../config/session-options';
import { DEFAULT_RUN_ROUTE } from '../../config/run-routes';
import { auditRun, game, TURN_LIMIT, type AuditRun } from './campaign';
import type { CampaignTurn } from './observe';
import { AUDIT_SEEDS } from '../run/run-audit';

const samples = [
  ['ONE_SWAP', 0],
  ['ENTRY', 0],
  ['ENTRY', 2],
  ['ENTRY', 3],
  ['PUZZLE', 0],
  ['TACTICAL', 0],
] as const;
type Floor = AuditRun['floors'][number];

function totals(floors: Floor[]) {
  const turns = floors.flatMap((f) => f.turns);
  const count = (test: (t: CampaignTurn) => boolean) => turns.filter(test).length;
  const sum = (value: (t: CampaignTurn) => number) => turns.reduce((n, t) => n + value(t), 0);
  const low = turns.filter((t) => t.direct.length === 1 || t.direct.length === 2);
  const lowAttack = low.filter((t) => t.attackMatches > 0 && t.skyfall === 0);
  return {
    turns: turns.length,
    zero: count((t) => !t.direct.length),
    one: count((t) => t.direct.length === 1),
    two: count((t) => t.direct.length === 2),
    threePlus: count((t) => t.direct.length >= 3),
    skyfall: sum((t) => t.skyfall),
    bonus: sum((t) => t.bonus),
    lowAttack: lowAttack.length,
    lowPositive: lowAttack.filter((t) => t.damage > 0).length,
    active: lowAttack.filter((t) => t.tier !== 'none').length,
    lowDamage: lowAttack.reduce((n, t) => n + t.damage, 0),
    mainShort: count((t) => t.mainCount < 3),
    fireShort: count((t) => t.fire < 3),
    qCasts: count((t) => t.skill === 'Q'),
    qFire: count((t) => t.skill === 'Q' && t.direct.includes('fire')),
    fireGap: count((t) => t.fire < 3 && !t.brushMs && (t.cd[0] ?? 0) > 0),
    heartShort: count((t) => t.hearts < 3),
    damage: sum((t) => t.damage),
    withoutTemper: sum((t) => t.withoutTemper),
    koWithTemperOnly: count((t) => t.damage === t.enemyHp && t.withoutTemper < t.enemyHp),
    worseWithTemper: count((t) => t.damage < t.withoutTemper),
    overkill: sum((t) => t.overkill),
    minHp: Math.min(...turns.map((t) => t.hpAfter)),
    lost: sum((t) => t.lost),
    poisonLoss: sum((t) => t.poisonLoss),
    poisonCleansed: sum((t) => t.poisonCleansed),
    cloudTurns: count((t) => t.clouds > 0),
    heal: sum((t) => t.heal),
    floorHeal: floors.reduce((n, f) => n + f.floorHeal, 0),
    lethalForecast: count((t) => t.forecastLoss >= t.hp),
    heavyDue: sum((t) => t.heavyDue),
    heavyHits: sum((t) => t.incoming.filter((a) => a.action === 'heavy').length),
    spread: count((t) => t.spread.length > 0),
    absorb: count((t) => t.absorbed),
    void: count((t) => t.voided),
    locked: count((t) => t.locks > 0),
    maxWaves: Math.max(...turns.map((t) => t.waves)),
    waveCap: count((t) => t.waves >= game.board.rows * game.board.cols),
    residual: count((t) => t.residual > 0),
  };
}

export function summarize(runs: readonly AuditRun[]) {
  if (!runs.length) throw new Error('Missing audit sample');
  const floors = runs.flatMap((r) => r.floors);
  const byFloor = [...new Set(floors.map((f) => f.floor))].map((floor) => {
    const entered = floors.filter((f) => f.floor === floor);
    return {
      floor,
      reached: entered.length,
      defeat: entered.filter((f) => f.outcome === 'DEFEAT').length,
      limit: entered.filter((f) => f.outcome === 'LIMIT').length,
      ...totals(entered),
    };
  });
  return {
    cleared: runs.filter((r) => r.outcome === 'RUN_VICTORY').length,
    ...totals(floors),
    byFloor,
  };
}

export function campaignAudit() {
  const groups = DIFFICULTY_IDS.flatMap((difficulty) =>
    samples.map(([profile, slot]) => {
      const runs = AUDIT_SEEDS.map((seed) => auditRun(difficulty, seed, profile, slot));
      const leader = runs[0]?.floors[0]?.party[slot];
      return { difficulty, profile, leader, summary: summarize(runs), runs };
    }),
  );
  return {
    version,
    route: DEFAULT_RUN_ROUTE,
    board: game.board,
    turnDurationMs: game.turnDurationMs,
    skyfall: game.skyfall,
    minHeal: game.minHealOrbsAfterRefill,
    turnLimit: TURN_LIMIT,
    seeds: AUDIT_SEEDS,
    groups,
  };
}

export function formatAudit(audit: ReturnType<typeof campaignAudit>) {
  const { board, turnDurationMs, skyfall, seeds, turnLimit } = audit;
  return [
    `v${audit.version} · ${audit.route} · ${board.rows}×${board.cols} · ${turnDurationMs / 1000}s · 낙차 ${skyfall ? 'ON' : 'OFF'} · 시드 ${seeds.join('/')}`,
    `완주 ✓ / 패배 층 / 층당 ${turnLimit}턴 관측 중단 * · 피해와 회복은 실제 HP 기준`,
    '난이도 정책 리더 | 시드별 결과 | 턴 | 직접 0/1/2/3+ | 피격/독 손실/매치 회복/층간 회복 | 강타 피격/예고 | 연쇄 상한/잔여',
    ...audit.groups.map(({ difficulty, profile, leader, summary: s, runs }) => {
      const results = runs.map((r) =>
        r.outcome === 'RUN_VICTORY'
          ? '✓'
          : String(r.floors.at(-1)?.floor) + (r.outcome === 'LIMIT' ? '*' : ''),
      );
      return [
        `${difficulty} ${profile} ${leader}`,
        results.join('/'),
        s.turns,
        [s.zero, s.one, s.two, s.threePlus].join('/'),
        [s.lost, s.poisonLoss, s.heal, s.floorHeal].join('/'),
        [s.heavyHits, s.heavyDue].join('/'),
        [s.waveCap, s.residual].join('/'),
      ].join(' | ');
    }),
    '--json으로 정책별 도달자와 시드별 입력·보상·정산 기록을 확인하세요.',
  ].join('\n');
}
