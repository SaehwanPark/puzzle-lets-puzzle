import { nextInt } from '../../domain/rng';
import { resolveEvolvedUnit, type EvolutionBranchId } from '../../domain/run/run-evolution';
import type { RunBonusOption, RunState } from '../../domain/run/run-types';
import type { PartyUnit } from '../../domain/types';
import {
  extractFloorThreats,
  isCounterUnitForFloor,
  scoreDraftSynergy,
  scoreLeaderForFloor,
  scoreUnitAgainstFloor,
} from './run-counter-eval';
import type {
  EvolutionDecision,
  RunPolicy,
  RunPolicyContext,
  RunPolicyId,
  ScoutSwapPlan,
} from './run-policy-types';
import { countPartyAttributes, scoreLeaderForScout, scoreSubForScout } from './run-scout-eval';

function findBonusId(
  options: readonly RunBonusOption[],
  kind: RunBonusOption['effect']['kind'],
): string {
  return options.find((opt) => opt.effect.kind === kind)?.id ?? options[0]?.id ?? '';
}

function hpRatio(ctx: RunPolicyContext): number {
  return ctx.state.maxPlayerHp > 0 ? ctx.state.playerHp / ctx.state.maxPlayerHp : 1;
}

function pickDraftByScore(
  candidates: readonly PartyUnit[],
  ctx: RunPolicyContext,
  direction: 'max' | 'min',
): string {
  let best = candidates[0];
  let bestScore = direction === 'max' ? -Infinity : Infinity;

  for (const unit of candidates) {
    let total = scoreDraftSynergy(unit, ctx.state.roster);
    if (ctx.nextFloorPreview) {
      total += scoreUnitAgainstFloor(unit, ctx.nextFloorPreview) * 1.4;
    }
    if (ctx.bossFloorPreview) {
      total += scoreUnitAgainstFloor(unit, ctx.bossFloorPreview) * 0.9;
    }
    const isBetter = direction === 'max' ? total > bestScore : total < bestScore;
    if (isBetter) {
      bestScore = total;
      best = unit;
    } else if (total === bestScore && best && unit.id.localeCompare(best.id) < 0) {
      best = unit;
    }
  }
  return best?.id ?? candidates[0]?.id ?? '';
}

function pickEvolutionForScout(
  state: RunState,
  eligibleUnitIds: readonly string[],
  ctx: RunPolicyContext,
): EvolutionDecision | null {
  if (eligibleUnitIds.length === 0) return null;
  const targetPreview =
    ctx.nextFloorPreview ?? ctx.bossFloorPreview ?? ctx.currentFloorPreview ?? null;
  if (!targetPreview) return { unitId: eligibleUnitIds[0] ?? '', branch: 'A' };

  const ratio = hpRatio(ctx);
  const activeSet = new Set(state.activeUnitIds);
  const rosterById = new Map(state.roster.map((u) => [u.id, u]));
  const activeUnits = state.activeUnitIds
    .map((id) => rosterById.get(id))
    .filter((u): u is PartyUnit => u !== undefined);
  const currentBestLeader = activeUnits.reduce(
    (best, unit) => Math.max(best, scoreLeaderForScout(unit, activeUnits, targetPreview)),
    -Infinity,
  );
  const threats = extractFloorThreats(targetPreview);
  const hasBypassInRoster = state.roster.some((u) => u.skill.effect.kind === 'BYPASS_ABSORB');
  const hasHealShieldInRoster = state.roster.some(
    (u) => u.skill.effect.kind === 'CONVERT_AND_SHIELD' && u.skill.effect.toColor === 'heal',
  );

  let bestDecision: EvolutionDecision | null = null;
  let bestScore = -Infinity;

  for (const unitId of eligibleUnitIds) {
    const baseUnit = rosterById.get(unitId);
    if (!baseUnit) continue;
    const baseSub = scoreSubForScout(baseUnit, targetPreview, ratio);

    for (const branch of ['A', 'B'] as const satisfies readonly EvolutionBranchId[]) {
      const evolved = resolveEvolvedUnit(baseUnit, branch, ctx.evolutionCatalog);
      const evolvedSub = scoreSubForScout(evolved, targetPreview, ratio);
      const subGain = evolvedSub - baseSub;
      const leaderTrial = activeUnits.map((u) => (u.id === unitId ? evolved : u));
      const evolvedLeader = scoreLeaderForScout(evolved, leaderTrial, targetPreview);
      const leaderGain = Math.max(0, evolvedLeader - currentBestLeader);
      let gapBonus = 0;
      if (
        (threats.hasComboAbsorb || threats.absorbedAttrs.length > 0) &&
        !hasBypassInRoster &&
        evolved.skill.effect.kind === 'BYPASS_ABSORB'
      ) {
        gapBonus += 2.0;
      }
      if (
        threats.hasResolve &&
        !hasHealShieldInRoster &&
        evolved.skill.effect.kind === 'CONVERT_AND_SHIELD' &&
        evolved.skill.effect.toColor === 'heal'
      ) {
        gapBonus += 2.0;
      }
      const total =
        subGain * 1.15 + leaderGain * 1.35 + gapBonus + (activeSet.has(unitId) ? 0.25 : 0);

      if (
        total > bestScore ||
        (total === bestScore &&
          bestDecision !== null &&
          (unitId < bestDecision.unitId ||
            (unitId === bestDecision.unitId && branch < bestDecision.branch)))
      ) {
        bestScore = total;
        bestDecision = { unitId, branch };
      }
    }
  }
  return bestDecision;
}

function pickEvolutionWorst(
  state: RunState,
  eligibleUnitIds: readonly string[],
  ctx: RunPolicyContext,
): EvolutionDecision | null {
  if (eligibleUnitIds.length === 0) return null;
  const targetPreview =
    ctx.nextFloorPreview ?? ctx.bossFloorPreview ?? ctx.currentFloorPreview ?? null;
  if (!targetPreview) return { unitId: eligibleUnitIds[0] ?? '', branch: 'A' };

  const rosterById = new Map(state.roster.map((u) => [u.id, u]));
  const ratio = hpRatio(ctx);
  let worstDecision: EvolutionDecision | null = null;
  let worstScore = Infinity;

  for (const unitId of eligibleUnitIds) {
    const baseUnit = rosterById.get(unitId);
    if (!baseUnit) continue;
    for (const branch of ['A', 'B'] as const satisfies readonly EvolutionBranchId[]) {
      const evolved = resolveEvolvedUnit(baseUnit, branch, ctx.evolutionCatalog);
      const s =
        scoreUnitAgainstFloor(evolved, targetPreview) +
        scoreLeaderForFloor(evolved, state.roster.slice(0, 4), targetPreview, ratio) * 0.4;
      if (
        s < worstScore ||
        (s === worstScore &&
          worstDecision !== null &&
          (unitId < worstDecision.unitId ||
            (unitId === worstDecision.unitId && branch < worstDecision.branch)))
      ) {
        worstScore = s;
        worstDecision = { unitId, branch };
      }
    }
  }
  return worstDecision;
}

const NO_SWAP_PASSIVE_POLICY: RunPolicy = {
  id: 'NO_SWAP_PASSIVE',
  label: '무스왑 고정',
  description: '첫 후보 고정 영입, 공격 +15% 고정, 스왑 0회, 초기 4기·리더 0 고정',
  pickDraft(candidates) {
    return candidates[0]?.id ?? '';
  },
  pickBonus(options) {
    return findBonusId(options, 'RUN_ATK_BOOST');
  },
  pickEvolution(_state, eligibleUnitIds) {
    const unitId = eligibleUnitIds[0];
    return unitId ? { unitId, branch: 'A' } : null;
  },
  planScoutLoadout() {
    return { swaps: [], leaderSlotIndex: null };
  },
};

const WORST_DRAFT_NO_COUNTER_POLICY: RunPolicy = {
  id: 'WORST_DRAFT_NO_COUNTER',
  label: '최악 드래프트(비카운터)',
  description: '다음 층 기믹 카운터 회피·비시너지 우선, 불리한 보상, 정찰 카운터 미투입',
  pickDraft(candidates, ctx) {
    return pickDraftByScore(candidates, ctx, 'min');
  },
  pickBonus(options, ctx) {
    const ratio = hpRatio(ctx);
    // Unfavorable: heal when already healthy (>= 70%), ATK when critically low (<= 40%).
    if (ratio >= 0.7) return findBonusId(options, 'HEAL_RATIO');
    if (ratio <= 0.4) return findBonusId(options, 'RUN_ATK_BOOST');
    return findBonusId(options, ratio >= 0.55 ? 'HEAL_RATIO' : 'RUN_ATK_BOOST');
  },
  pickEvolution(state, eligibleUnitIds, ctx) {
    return pickEvolutionWorst(state, eligibleUnitIds, ctx);
  },
  planScoutLoadout(preview, activeUnits, benchUnits, ctx) {
    if (benchUnits.length === 0) return { swaps: [], leaderSlotIndex: null };

    const swaps: ScoutSwapPlan[] = [];
    const usedBench = new Set<string>();
    const simulatedActive = [...activeUnits];

    // Actively bench counter units when a lower-scoring non-counter is available.
    for (let slot = 0; slot < simulatedActive.length; slot += 1) {
      const active = simulatedActive[slot];
      if (!active || !isCounterUnitForFloor(active, preview)) continue;
      const activeScore = scoreUnitAgainstFloor(active, preview);
      let worstBench: PartyUnit | undefined;
      let worstBenchScore = Infinity;

      for (const candidate of benchUnits) {
        if (usedBench.has(candidate.id) || isCounterUnitForFloor(candidate, preview)) continue;
        const s = scoreUnitAgainstFloor(candidate, preview);
        if (s < activeScore && s < worstBenchScore) {
          worstBenchScore = s;
          worstBench = candidate;
        }
      }
      if (worstBench) {
        swaps.push({ activeSlotIndex: slot, benchUnitId: worstBench.id });
        usedBench.add(worstBench.id);
        simulatedActive[slot] = worstBench;
      }
    }

    let worstLeaderSlot: number | null = null;
    let worstLeaderScore = Infinity;
    const ratio = hpRatio(ctx);
    for (let slot = 0; slot < simulatedActive.length; slot += 1) {
      const unit = simulatedActive[slot];
      if (!unit) continue;
      const ls = scoreLeaderForFloor(unit, simulatedActive, preview, ratio);
      if (ls < worstLeaderScore) {
        worstLeaderScore = ls;
        worstLeaderSlot = slot;
      }
    }

    return { swaps, leaderSlotIndex: worstLeaderSlot };
  },
};

const RANDOM_DRAFT_GREEDY_POLICY: RunPolicy = {
  id: 'RANDOM_DRAFT_GREEDY',
  label: '무작위+그리디',
  description: '시드 결정론적 무작위 영입, HP 60%↓ 회복/이상 공격, 휴식 선충전 단순 스왑',
  pickDraft(candidates, ctx) {
    if (candidates.length === 0) return '';
    const seedMix = Math.imul(
      (ctx.runSeed ^ Math.imul(ctx.state.floorIndex + 1, 0x9e3779b1)) >>> 0,
      0x85ebca6b,
    );
    const step = nextInt(seedMix >>> 0, candidates.length);
    return candidates[step.value]?.id ?? candidates[0]?.id ?? '';
  },
  pickBonus(options, ctx) {
    return hpRatio(ctx) <= 0.6
      ? findBonusId(options, 'HEAL_RATIO')
      : findBonusId(options, 'RUN_ATK_BOOST');
  },
  pickEvolution(_state, eligibleUnitIds, ctx) {
    if (eligibleUnitIds.length === 0) return null;
    const seedMix = Math.imul(
      (ctx.runSeed ^ Math.imul(ctx.state.floorIndex + 1, 0x517cc1b7)) >>> 0,
      0x27d4eb2d,
    );
    const unitStep = nextInt(seedMix >>> 0, eligibleUnitIds.length);
    const branchStep = nextInt(unitStep.nextState, 2);
    const unitId = eligibleUnitIds[unitStep.value] ?? eligibleUnitIds[0];
    if (!unitId) return null;
    return { unitId, branch: branchStep.value === 0 ? 'A' : 'B' };
  },
  planScoutLoadout(_preview, activeUnits, benchUnits, ctx) {
    if (benchUnits.length === 0) return { swaps: [], leaderSlotIndex: null };
    const restedSet = new Set(ctx.state.restedUnitIds);
    const restedBench = benchUnits.filter((u) => restedSet.has(u.id));
    if (restedBench.length === 0) return { swaps: [], leaderSlotIndex: null };

    const activeByCd = activeUnits
      .map((unit, slot) => ({
        slot,
        cd: ctx.state.unitCooldowns[unit.id] ?? 0,
      }))
      .sort((a, b) => b.cd - a.cd || a.slot - b.slot);

    const swaps: ScoutSwapPlan[] = [];
    const maxSwaps = Math.min(restedBench.length, activeByCd.length);
    for (let i = 0; i < maxSwaps; i += 1) {
      const target = activeByCd[i];
      const incoming = restedBench[i];
      if (!target || !incoming || target.cd <= 0) break;
      swaps.push({ activeSlotIndex: target.slot, benchUnitId: incoming.id });
    }
    return { swaps, leaderSlotIndex: null };
  },
};

/**
 * Distinguishes tactically distinct skill variants sharing a primitive kind
 * (e.g. fire row lock-breaker vs dark 3x3 void-piercer, fire brush vs wood poison brush).
 */
function skillToolKey(unit: PartyUnit): string {
  const eff = unit.skill.effect;
  if (eff.kind === 'LINE_CONVERT') {
    return `${eff.kind}:${eff.targetMode ?? eff.orientation}`;
  }
  if (eff.kind === 'BRUSH_PAINT') {
    return `${eff.kind}:${eff.targetColor}`;
  }
  return eff.kind;
}

const SCOUT_COUNTER_SWAP_POLICY: RunPolicy = {
  id: 'SCOUT_COUNTER_SWAP',
  label: '정찰 카운터 스왑',
  description: '리더(기대 배수·저점·시너지) 유지 + 다음 층·보스 카운터 서브 스왑 분리',
  pickDraft(candidates, ctx) {
    const ratio = hpRatio(ctx);
    const existingAttrs = new Set(ctx.state.roster.map((u) => u.mainAttr));
    const ownedSkillTools = new Set(ctx.state.roster.map((u) => skillToolKey(u)));
    const draftedSkillTools = new Set(ctx.state.roster.slice(4).map((u) => skillToolKey(u)));
    const offenseCount = ctx.state.roster.filter((u) => u.roleTag === 'offense_engine').length;
    const counterCount = ctx.state.roster.filter((u) => u.roleTag === 'counter_survival').length;
    const controlCount = ctx.state.roster.filter((u) => u.roleTag === 'control_utility').length;
    const rosterById = new Map(ctx.state.roster.map((u) => [u.id, u]));
    const activeUnits = ctx.state.activeUnitIds
      .map((id) => rosterById.get(id))
      .filter((u): u is PartyUnit => u !== undefined);
    const nextPreview = ctx.nextFloorPreview;
    const currentBestLeaderScore = nextPreview
      ? activeUnits.reduce(
          (best, u) => Math.max(best, scoreLeaderForScout(u, activeUnits, nextPreview)),
          -Infinity,
        )
      : 0;
    let best = candidates[0];
    let bestScore = -Infinity;

    for (const unit of candidates) {
      let total = 0;
      if (ctx.nextFloorPreview) {
        total += scoreSubForScout(unit, ctx.nextFloorPreview, ratio) * 1.4;
        const candLeaderScore = scoreLeaderForScout(
          unit,
          [...activeUnits.slice(1), unit],
          ctx.nextFloorPreview,
        );
        const leaderGain = Math.max(0, candLeaderScore - currentBestLeaderScore);
        total += leaderGain * 0.65;
      }
      if (ctx.bossFloorPreview) {
        total += scoreSubForScout(unit, ctx.bossFloorPreview, ratio) * 0.55;
      }
      // Small attribute/skill-toolbox tie-breaks, role-tag balance, and duplicate-draft penalty.
      const toolKey = skillToolKey(unit);
      if (!existingAttrs.has(unit.mainAttr)) total += 0.45;
      if (unit.subAttr !== null) total += 0.2;
      if (!ownedSkillTools.has(toolKey)) total += 0.3;
      if (unit.roleTag === 'offense_engine' && offenseCount < counterCount) total += 1.0;
      else if (unit.roleTag === 'counter_survival' && counterCount < offenseCount) total += 1.0;
      else if (unit.roleTag === 'control_utility' && controlCount === 0) total += 0.5;
      if (draftedSkillTools.has(toolKey)) total -= 0.8;

      if (total > bestScore) {
        bestScore = total;
        best = unit;
      } else if (total === bestScore && best && unit.id.localeCompare(best.id) < 0) {
        best = unit;
      }
    }
    return best?.id ?? candidates[0]?.id ?? '';
  },
  pickBonus(options, ctx) {
    return hpRatio(ctx) <= 0.55
      ? findBonusId(options, 'HEAL_RATIO')
      : findBonusId(options, 'RUN_ATK_BOOST');
  },
  pickEvolution(state, eligibleUnitIds, ctx) {
    return pickEvolutionForScout(state, eligibleUnitIds, ctx);
  },
  planScoutLoadout(preview, activeUnits, benchUnits, ctx) {
    const ratio = hpRatio(ctx);
    const restedSet = new Set(ctx.state.restedUnitIds);
    const subScore = (unit: PartyUnit): number => {
      const base = scoreSubForScout(unit, preview, ratio);
      const cd = Math.min(3, ctx.state.unitCooldowns[unit.id] ?? 0);
      const restBonus = restedSet.has(unit.id) ? 0.65 : 0;
      return base + restBonus - cd * 0.4;
    };

    const swaps: ScoutSwapPlan[] = [];
    const simulatedActive = [...activeUnits];
    const usedBench = new Set<string>();

    // Step 1: Select and protect the leader slot strictly by leader output/floor/synergy.
    let protectedLeaderSlot = Math.max(
      0,
      Math.min(simulatedActive.length - 1, ctx.state.leaderSlotIndex),
    );
    let currentLeaderScore = -Infinity;
    for (let slot = 0; slot < simulatedActive.length; slot += 1) {
      const unit = simulatedActive[slot];
      if (!unit) continue;
      const ls = scoreLeaderForScout(unit, simulatedActive, preview);
      if (ls > currentLeaderScore) {
        currentLeaderScore = ls;
        protectedLeaderSlot = slot;
      }
    }

    // Only promote a bench unit to leader when it switches to a meaningfully stronger leader profile.
    // Avoid churning identical leader archetypes just for minor tie-breaks.
    const currentLeaderArchetype = simulatedActive[protectedLeaderSlot]?.leaderSkill?.id ?? null;
    let bestLeaderBench: PartyUnit | undefined;
    let bestLeaderBenchScore = currentLeaderScore + 0.8;
    for (const candidate of benchUnits) {
      if (candidate.leaderSkill?.id === currentLeaderArchetype) continue;
      const trialActive = [...simulatedActive];
      trialActive[protectedLeaderSlot] = candidate;
      const ls = scoreLeaderForScout(candidate, trialActive, preview);
      if (ls > bestLeaderBenchScore) {
        bestLeaderBenchScore = ls;
        bestLeaderBench = candidate;
      }
    }
    if (bestLeaderBench) {
      swaps.push({ activeSlotIndex: protectedLeaderSlot, benchUnitId: bestLeaderBench.id });
      usedBench.add(bestLeaderBench.id);
      simulatedActive[protectedLeaderSlot] = bestLeaderBench;
    }

    const activeLeader = simulatedActive[protectedLeaderSlot];
    const isMulticolorLeader =
      activeLeader?.leaderSkill?.tiers.some((t) => t.condition.kind === 'MIN_COLORS') ?? false;

    // Step 2: Swap floor gimmick counters strictly into non-leader (sub) slots,
    // preserving total attribute coverage (main + sub) for multicolor leaders.
    const evalActiveSwapGain = (slot: number, candidate: PartyUnit): number => {
      const cur = simulatedActive[slot];
      if (!cur) return -Infinity;
      let delta = subScore(candidate) - subScore(cur);
      if (isMulticolorLeader) {
        const beforeColors = countPartyAttributes(simulatedActive);
        const trial = [...simulatedActive];
        trial[slot] = candidate;
        const afterColors = countPartyAttributes(trial);
        if (afterColors < beforeColors) {
          delta -= (beforeColors - afterColors) * 0.9;
        } else if (afterColors > beforeColors) {
          delta += (afterColors - beforeColors) * 0.6;
        }
      }
      return delta;
    };

    for (let step = 0; step < simulatedActive.length - 1; step += 1) {
      let bestSwapSlot = -1;
      let bestSwapBench: PartyUnit | undefined;
      let bestGain = 0.05;

      for (let slot = 0; slot < simulatedActive.length; slot += 1) {
        if (slot === protectedLeaderSlot) continue;
        for (const candidate of benchUnits) {
          if (usedBench.has(candidate.id)) continue;
          const gain = evalActiveSwapGain(slot, candidate);
          if (gain > bestGain) {
            bestGain = gain;
            bestSwapSlot = slot;
            bestSwapBench = candidate;
          } else if (
            gain === bestGain &&
            bestSwapBench &&
            candidate.id.localeCompare(bestSwapBench.id) < 0
          ) {
            bestSwapSlot = slot;
            bestSwapBench = candidate;
          }
        }
      }

      if (bestSwapSlot === -1 || !bestSwapBench) break;
      swaps.push({ activeSlotIndex: bestSwapSlot, benchUnitId: bestSwapBench.id });
      usedBench.add(bestSwapBench.id);
      simulatedActive[bestSwapSlot] = bestSwapBench;
    }

    // Step 3: Preserve protected leader slot unless a different archetype strictly dominates.
    let bestLeaderSlot = protectedLeaderSlot;
    const protectedLeaderUnit = simulatedActive[protectedLeaderSlot];
    let bestLeaderScore = protectedLeaderUnit
      ? scoreLeaderForScout(protectedLeaderUnit, simulatedActive, preview)
      : -Infinity;
    const protectedArch = protectedLeaderUnit?.leaderSkill?.id ?? null;
    for (let slot = 0; slot < simulatedActive.length; slot += 1) {
      if (slot === protectedLeaderSlot) continue;
      const unit = simulatedActive[slot];
      if (!unit || unit.leaderSkill?.id === protectedArch) continue;
      const ls = scoreLeaderForScout(unit, simulatedActive, preview);
      if (ls > bestLeaderScore + 0.8) {
        bestLeaderScore = ls;
        bestLeaderSlot = slot;
      }
    }

    return {
      swaps,
      leaderSlotIndex: bestLeaderSlot === ctx.state.leaderSlotIndex ? null : bestLeaderSlot,
    };
  },
};

export const RUN_POLICIES: Readonly<Record<RunPolicyId, RunPolicy>> = {
  NO_SWAP_PASSIVE: NO_SWAP_PASSIVE_POLICY,
  WORST_DRAFT_NO_COUNTER: WORST_DRAFT_NO_COUNTER_POLICY,
  RANDOM_DRAFT_GREEDY: RANDOM_DRAFT_GREEDY_POLICY,
  SCOUT_COUNTER_SWAP: SCOUT_COUNTER_SWAP_POLICY,
};

export function getRunPolicy(policyId: RunPolicyId): RunPolicy {
  return RUN_POLICIES[policyId];
}
