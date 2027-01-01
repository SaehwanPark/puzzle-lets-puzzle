import { focusEnemy } from '../../domain/encounter';
import { hasCloudAt, hasTapeAt } from '../../domain/hazards';
import { activeBrushPaint } from '../../domain/resolution';
import { RUN_PARTY_PRESET_ID } from '../../domain/run/run-battle-bridge';
import type { GameState, PartyUnit } from '../../domain/types';

function visibleColors(state: GameState) {
  let fire = 0;
  let water = 0;
  for (const [row, cells] of state.board.cells.entries()) {
    for (const [col, orb] of cells.entries()) {
      const at = { row, col };
      if (orb.blindTurns > 0 || hasCloudAt(state.hazards, at) || hasTapeAt(state.hazards, at)) {
        continue;
      }
      if (orb.color === 'fire') fire++;
      if (orb.color === 'water') water++;
    }
  }
  return { fire, water };
}

/** A stopped-clock cue. Never read hidden colors or predict a match or refill. */
export function starterSupplyHint(state: GameState, party: readonly PartyUnit[]): string | null {
  if (state.partyPresetId !== RUN_PARTY_PRESET_ID || state.phase.kind !== 'IDLE') {
    return null;
  }
  const painter = party.find(
    (u) => u.skill.effect.kind === 'BRUSH_PAINT' && u.skill.effect.targetColor === 'fire',
  );
  if (!painter) return null;
  const cd = state.skills.find((s) => s.slotIndex === painter.slotIndex)?.remainingCooldown;
  if (cd === undefined) return null;
  const key = painter.skill.keyLabel;
  const brush = activeBrushPaint(state.activeBuffs);
  if (brush) {
    if (brush.sourceSlot !== painter.slotIndex) return null;
    const tenths = Math.floor(brush.remainingMs / 100);
    const left = tenths ? `${tenths / 10}초 남음` : '0.1초 미만';
    return `불 붓질 ${left} · ${key} 재사용 ${cd ? `${cd}턴 뒤` : '가능'}`;
  }
  // Keep the counter decision with the player on absorb, void and resolve floors.
  if (state.encounter.enemies.some((e) => e.hp > 0 && e.gimmicks.length > 0)) return null;
  const wave = party.find((u) => u.leaderSkill?.tiers.some((tier) => tier.chargeBrushSubs));
  const leadsRow = state.leaderSlotIndex === wave?.slotIndex;
  if (leadsRow && cd === 0) {
    return `${key} ${painter.name} · 가로로 칠하고 줄 끝에서 한 칸 꺾으세요`;
  }
  if (!leadsRow && state.leaderSlotIndex !== painter.slotIndex) return null;
  const { fire, water } = visibleColors(state);
  if (fire >= 3) return null;
  if (cd === 0) return `${key} ${painter.name} · 불이 부족하면 가로로 세 칸 칠하세요`;
  const wait = `${key} 붓질 ${cd}턴 뒤`;
  if (wave && focusEnemy(state).attr === 'fire' && water >= 3) {
    if (leadsRow) return `물 3개로 약점 공격 · ${wait}`;
    return `${wait} · ${wave.name}을 리더로 바꿔 물 3개를 노려 보세요`;
  }
  return `${wait} · 다른 공격색 두 묶음을 노려 보세요`;
}
