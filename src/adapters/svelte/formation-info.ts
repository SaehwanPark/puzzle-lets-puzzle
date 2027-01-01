import type { AttackPacket, EnemyGimmick, GameState, OwnedTelegraph } from '../../domain/types';
import type { RecentHit } from './bridge.svelte';
import { HAZARD_SUMMARY_META } from './formatters';

export function hpChange(delta: number) {
  return (delta > 0 ? '+' : delta < 0 ? '−' : '') + Math.abs(delta).toLocaleString();
}

/** A split packet's raw amount tests void. Only a signed, capped delta changes HP. */
export function strikeResult(p: AttackPacket) {
  if (p.outcome === 'absorbed')
    return p.hpDelta ? `흡수 HP ${hpChange(p.hpDelta)}` : '흡수 · 최대 HP';
  if (p.outcome === 'voided') return `무효 0 (분배 ${p.rawDamage})`;
  return [
    p.guardedBy && `장벽 +${p.guardedBy.defenseBonus}`,
    p.voidBroken && '3×3 관통',
    hpChange(p.hpDelta),
    p.resolveTriggered && '근성',
    p.overkill && `초과 ${p.overkill.toLocaleString()} 소멸`,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function defenseHint(g: EnemyGimmick, bypass: boolean, hpRatio: number) {
  switch (g.kind) {
    case 'DAMAGE_VOID':
      return '3×3 관통';
    case 'RESOLVE':
      return hpRatio >= g.minHpRatio ? '회복 세로줄' : '발동 범위 밖';
    case 'ATTRIBUTE_ABSORB':
      return bypass ? '무시 중' : '다른 색 / 흡수 무효';
    case 'COMBO_ABSORB':
      return bypass ? '무시 중' : `${g.threshold + 1}콤보 이상`;
  }
}

export function warningText(t: OwnedTelegraph) {
  return `${HAZARD_SUMMARY_META[t.hazard.kind].label} 예고 · ${t.turnsUntilApply}턴`;
}

/** The original caster no longer controls these cells. Show separate durations when they differ. */
export function sharedBoardStatus({ board, hazards }: Pick<GameState, 'board' | 'hazards'>) {
  const orbs = board.cells.flat();
  const locks = orbs.filter((orb) => orb.lockHp > 0).length;
  const timers = [
    ...orbs.filter((orb) => orb.blindTurns > 0).map((orb) => `초암흑 ${orb.blindTurns}턴`),
    ...Object.values(hazards.cloudByCell),
    ...Object.values(hazards.poisonByCell),
    ...Object.values(hazards.tapeByCell),
    ...Object.values(hazards.rouletteByCell),
    ...Object.values(hazards.wireByEdge),
  ];
  const labels = new Set(
    timers.map((h) =>
      typeof h === 'string' ? h : `${HAZARD_SUMMARY_META[h.kind].label} ${h.remainingTurns}턴`,
    ),
  );
  if (locks) labels.add(`잠금 ${locks}칸`);
  return [...labels].join(' · ');
}

export function formationRecap(recent: readonly RecentHit[], id: string) {
  const changes: string[] = [];
  const effects: string[] = [];
  const packets = recent
    .filter((e) => e.type === 'ATTACK_PACKET_RESOLVED')
    .map((e) => e.packet)
    .filter((p) => p.targetId === id);
  const absorbed = packets.filter((p) => p.outcome === 'absorbed');
  const voided = packets.filter((p) => p.outcome === 'voided').length;
  const overkill = packets.reduce((sum, p) => sum + p.overkill, 0);
  if (absorbed.length) {
    const restored = absorbed.reduce((sum, p) => sum + p.hpDelta, 0);
    effects.push(restored ? `흡수 +${restored.toLocaleString()}` : '흡수 · 최대 HP');
  }
  if (voided) effects.push(`무효 ${voided}회`);
  const supported = packets.filter((p) => p.guardedBy).length;
  if (supported) effects.push(`장벽 적용 ${supported}타`);
  if (packets.some((p) => p.voidBroken)) effects.push('3×3 관통');
  if (packets.some((p) => p.resolveTriggered)) effects.push('근성 발동');
  for (const e of recent) {
    if (e.type === 'ATTACK_PACKET_RESOLVED' || e.enemyId !== id) continue;
    if (e.type === 'ENEMY_ATTACKED') changes.push(`내 HP −${e.damage}`);
    if (e.type === 'ENEMY_DAMAGED') changes.push(`적 HP −${e.amount.toLocaleString()}`);
    if (e.type === 'FOLLOW_UP_RESOLVED') changes.push('추가타');
    if (e.type === 'HAZARD_APPLIED')
      effects.push(`${HAZARD_SUMMARY_META[e.hazard.kind].label} 발생`);
    if (e.type === 'HAZARD_CANCELLED')
      effects.push(`${HAZARD_SUMMARY_META[e.telegraph.hazard.kind].label} 예고 취소`);
  }
  const gain =
    packets.reduce((sum, p) => sum + p.hpDelta, 0) -
    recent.reduce(
      (sum, e) => (e.type === 'FOLLOW_UP_RESOLVED' && e.enemyId === id ? sum + e.amount : sum),
      0,
    );
  if (gain > 0) changes.unshift(`적 HP +${gain.toLocaleString()}`);
  if (overkill) effects.push(`초과 ${overkill.toLocaleString()} 소멸`);
  return { changes: changes.join(' · '), effects: effects.join(' · ') };
}
