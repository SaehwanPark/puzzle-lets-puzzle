import { nextInt } from '../../domain/rng';
import type { RunBonusOption } from '../../domain/run/run-types';
import type { PartyUnit } from '../../domain/types';
import {
  isCounterUnitForFloor,
  scoreDraftSynergy,
  scoreLeaderForFloor,
  scoreUnitAgainstFloor,
} from './run-counter-eval';
import type {
  RunPolicy,
  RunPolicyContext,
  RunPolicyId,
  ScoutSwapPlan,
} from './run-policy-types';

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

const SCOUT_COUNTER_SWAP_POLICY: RunPolicy = {
  id: 'SCOUT_COUNTER_SWAP',
  label: '정찰 카운터 스왑',
  description: '다음 층·5F 보스 예고 카운터 우선 영입, HP 55%↓ 회복, 매 층 카운터 스왑+유리 리더',
  pickDraft(candidates, ctx) {
    return pickDraftByScore(candidates, ctx, 'max');
  },
  pickBonus(options, ctx) {
    return hpRatio(ctx) <= 0.55
      ? findBonusId(options, 'HEAL_RATIO')
      : findBonusId(options, 'RUN_ATK_BOOST');
  },
  planScoutLoadout(preview, activeUnits, benchUnits, ctx) {
    const restedSet = new Set(ctx.state.restedUnitIds);
    const unitScore = (unit: PartyUnit): number => {
      const base = scoreUnitAgainstFloor(unit, preview);
      const restBonus = restedSet.has(unit.id) ? 0.6 : 0;
      const cdPenalty = Math.min(2, ctx.state.unitCooldowns[unit.id] ?? 0) * 0.25;
      return base + restBonus - cdPenalty;
    };

    const swaps: ScoutSwapPlan[] = [];
    const simulatedActive = [...activeUnits];
    const usedBench = new Set<string>();

    // Iteratively replace the weakest active slot if a strictly better bench unit exists.
    for (let step = 0; step < simulatedActive.length; step += 1) {
      let weakestSlot = -1;
      let weakestScore = Infinity;
      for (let slot = 0; slot < simulatedActive.length; slot += 1) {
        const unit = simulatedActive[slot];
        if (!unit) continue;
        const s = unitScore(unit);
        if (s < weakestScore) {
          weakestScore = s;
          weakestSlot = slot;
        }
      }

      let bestBench: PartyUnit | undefined;
      let bestBenchScore = weakestScore + 0.05;
      for (const candidate of benchUnits) {
        if (usedBench.has(candidate.id)) continue;
        const s = unitScore(candidate);
        if (s > bestBenchScore) {
          bestBenchScore = s;
          bestBench = candidate;
        }
      }

      if (weakestSlot === -1 || !bestBench) break;
      swaps.push({ activeSlotIndex: weakestSlot, benchUnitId: bestBench.id });
      usedBench.add(bestBench.id);
      simulatedActive[weakestSlot] = bestBench;
    }

    let bestLeaderSlot = ctx.state.leaderSlotIndex;
    let bestLeaderScore = -Infinity;
    const ratio = hpRatio(ctx);
    for (let slot = 0; slot < simulatedActive.length; slot += 1) {
      const unit = simulatedActive[slot];
      if (!unit) continue;
      const ls = scoreLeaderForFloor(unit, simulatedActive, preview, ratio);
      if (ls > bestLeaderScore) {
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
