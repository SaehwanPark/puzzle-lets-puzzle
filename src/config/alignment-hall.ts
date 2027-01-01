import type { Attribute, EnemyGimmick, EnemyPhaseTransition } from '../domain/types';
import { bonus, evolve, pulse, zoneGrowth, type CampaignZone } from './campaign';

const absorb = (attr: Attribute, remainingTurns: number): EnemyGimmick => ({
  kind: 'ATTRIBUTE_ABSORB',
  attr,
  remainingTurns,
});

const combos = (threshold: number, remainingTurns: number): EnemyGimmick => ({
  kind: 'COMBO_ABSORB',
  threshold,
  remainingTurns,
});

const reverse = (
  hpRatioThreshold: number,
  ...gimmicksReplace: EnemyGimmick[]
): EnemyPhaseTransition => ({ id: 'align', hpRatioThreshold, attrChange: 'dark', gimmicksReplace });

function wheel(intervalMs: number, pair = false) {
  const upper = { row: 1, col: 4 };
  return {
    id: 'refraction',
    turnsUntilApply: 1,
    hazard: {
      kind: 'roulette',
      coords: pair ? [upper, { row: 3, col: 1 }] : [upper],
      intervalMs,
      remainingTurns: 2,
    },
  } as const;
}

// 80F swaps out resolve at the same threshold at which it stops protecting.
// The combo check gets one complete move, then the announced void takes over.
const pivot = 0.65;
const stand = { kind: 'RESOLVE', minHpRatio: pivot } as const;
const [gentle, steady, exact] = pulse([24, 74, 106]);

export const alignmentHall: CampaignZone = {
  zone: { index: 8, name: '흑백 정렬실', theme: 'alignment', backdrop: 'alignment' },
  scenes: [
    {
      id: 'daybreak',
      title: '백색의 안내기',
      badge: 'rest',
      reward: bonus,
      briefing:
        '펼친 백익은 빛입니다. 암 공격이 두 배로 들어가요. 익숙한 공격색과 함께 맞춰 보세요.',
      enemies: [
        {
          name: '백익 안내기',
          figure: 'wing',
          attr: 'light',
          hp: [940, 2190, 3240],
          hits: [
            [3, 4],
            [7, 3],
            [10, 3],
          ],
        },
      ],
    },
    {
      id: 'contrast',
      title: '흑백의 두 길',
      reward: bonus,
      briefing:
        '가로로 펼친 백익은 빛, 세로로 선 흑침은 암입니다. 빛과 암은 서로에게 두 배예요. 빠른 쪽과 큰 한 방 중 어느 쪽을 막을까요?',
      enemies: [
        {
          name: '백익',
          figure: 'wing',
          attr: 'light',
          hp: [1290, 3590, 4890],
          hits: [
            [5, 3],
            [21, 3],
            [32, 3],
          ],
        },
        {
          name: '흑침',
          figure: 'needle',
          attr: 'dark',
          hp: [520, 1420, 2110],
          hits: [
            [1, 1],
            [6, 1],
            [9, 1],
          ],
        },
      ],
    },
    {
      id: 'invert',
      title: '반전의 중계',
      reward: bonus,
      briefing: {
        easy: '적 HP가 65% 이하가 되면 암으로 바뀝니다. 기체의 긴 축과 약점이 함께 바뀌어요.',
        normal:
          '처음 한 턴은 암을 흡수합니다. 암으로 바뀌면 이번에는 빛을 한 턴 흡수해요. 다른 공격색도 남기세요.',
        hard: '처음에는 암을, 축이 서면 빛을 두 턴씩 흡수합니다. 약점을 그대로 치기 전에 남은 턴을 보세요.',
      },
      enemies: [
        {
          name: '반전 중계기',
          figure: 'axis',
          attr: 'light',
          hp: [1760, 6810, 10200],
          hits: [
            [4, 3],
            [14, 2],
            [20, 2],
          ],
          gimmicks: { normal: [absorb('dark', 1)], hard: [absorb('dark', 2)] },
          shift: {
            easy: reverse(pivot),
            normal: reverse(pivot, absorb('light', 1)),
            hard: reverse(pivot, absorb('light', 2)),
          },
        },
      ],
    },
    {
      id: 'partition',
      title: '정렬 방벽',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '앞에서는 작은 공격, 축이 서면 두 묶음을 노려 보세요. 어느 쪽도 막히지 않습니다.',
        normal:
          '첫 턴에는 작은 타격도 유리합니다. HP 80% 이하로 바뀌면 무효가 끝나고 두 턴 동안 2콤보부터 통합니다.',
        hard: '작게 깎거나 3×3으로 뚫으세요. HP 80% 이하로 바뀌면 무효 대신 두 턴 동안 3콤보부터 통합니다.',
      },
      enemies: [
        {
          name: '분리판',
          figure: 'axis',
          attr: 'light',
          hp: [2140, 7880, 10800],
          hits: [
            [5, 3],
            [17, 2],
            [24, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'DAMAGE_VOID', threshold: 2450, remainingTurns: 1 }],
            hard: [{ kind: 'DAMAGE_VOID', threshold: 1950, remainingTurns: 2 }],
          },
          shift: {
            easy: reverse(0.8),
            normal: reverse(0.8, combos(1, 2)),
            hard: reverse(0.8, combos(2, 2)),
          },
        },
      ],
    },
    {
      id: 'echo',
      title: '흑백의 반향',
      badge: 'mid_boss',
      reward: zoneGrowth,
      briefing: {
        easy: '회복과 공격을 같이 맞춰 보세요. 강타를 견디고 나면 여유가 생깁니다.',
        normal:
          '처음 두 턴은 2콤보부터 통합니다. 하트를 섞어 강타에 대비하거나 차지가 끝나기 전에 끊으세요.',
        hard: '두 턴은 3콤보부터 통합니다. 강타를 끊을 공격과 버틸 회복 중 어느 쪽을 먼저 준비할까요?',
      },
      enemies: [
        {
          name: '흑침 반향기',
          figure: 'needle',
          attr: 'dark',
          hp: [3320, 10800, 16300],
          hits: [
            [6, 1],
            [14, 1],
            [22, 1],
          ],
          cycle: pulse([22, 66, 98]),
          gimmicks: { normal: [combos(1, 2)], hard: [combos(2, 2)] },
        },
      ],
    },
    {
      id: 'still',
      title: '빈 정렬판',
      badge: 'rest',
      reward: bonus,
      briefing:
        '같은 암 속성입니다. 방금 익힌 공격을 짧게 다시 쓰고 다음 편대에 남길 스킬을 살펴보세요.',
      enemies: [
        {
          name: '흑침',
          figure: 'needle',
          attr: 'dark',
          hp: [810, 1750, 2490],
          hits: [
            [3, 4],
            [6, 4],
            [9, 4],
          ],
        },
      ],
    },
    {
      id: 'escort',
      title: '교차 호위',
      reward: bonus,
      briefing: {
        easy: '오른쪽 백익이 왼쪽 흑침의 방어를 높입니다. 장벽부터 끊거나 흑침의 큰 공격부터 막아 보세요.',
        normal:
          '백익이 흑침을 지키고, 흑침은 빛을 흡수합니다. 먼저 칠 표적에 따라 공격색을 골라 보세요.',
        hard: '각자 약점 색을 잠시 흡수합니다. 표적과 남은 턴을 읽고 다른 색으로 치거나 흡수 무효를 쓰세요.',
      },
      enemies: [
        {
          name: '흡광 흑침',
          figure: 'needle',
          attr: 'dark',
          hp: [1790, 4790, 7120],
          hits: [
            [5, 2],
            [24, 2],
            [36, 2],
          ],
          gimmicks: { normal: [absorb('light', 2)], hard: [absorb('light', 3)] },
        },
        {
          name: '호위 백익',
          figure: 'wing',
          attr: 'light',
          hp: [720, 2130, 3280],
          hits: [
            [1, 1],
            [5, 1],
            [7, 1],
          ],
          guard: { to: 'a', bonus: [12, 240, 350], turns: [1, 2, 3] },
          gimmicks: { hard: [absorb('dark', 1)] },
        },
      ],
    },
    {
      id: 'refraction',
      title: '극성 검문',
      reward: bonus,
      briefing: {
        easy: '드롭은 그대로 여섯 색입니다. 빛에 강한 색을 찾아 다른 공격과 이어 보세요.',
        normal:
          '룰렛이 한 턴 뒤 오른쪽에 생겨요. 지금 쓸 드롭을 꺼내 두거나 다음 턴에 원하는 색을 기다리세요.',
        hard: '두 칸이 한 턴 뒤 여섯 색을 순환합니다. 필요한 색을 빌리거나 표시 밖으로 길을 잡으세요.',
      },
      enemies: [
        {
          name: '분광 백익',
          figure: 'wing',
          attr: 'light',
          hp: [1820, 6720, 9520],
          hits: [
            [4, 3],
            [15, 2],
            [22, 2],
          ],
          obstacles: {
            normal: { warnings: [wheel(1200)] },
            hard: { warnings: [wheel(900, true)] },
          },
        },
      ],
    },
    {
      id: 'afterimage',
      title: '천칭의 잔향',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '강타 전에 공격과 하트를 함께 맞춰 보세요. 맞아도 강타로는 쓰러지지 않아요.',
        normal:
          '근성을 벗기고 강타 전에 마무리할까요? 하트 세로줄로 추가타를 넣거나 경감 후 반격해도 됩니다.',
        hard: '근성 아래로 나눠 치거나 하트 세로줄을 노리세요. 강타를 버틸 때는 다음 전투에 남길 스킬도 봐 두세요.',
      },
      enemies: [
        {
          name: '백익 추',
          figure: 'wing',
          attr: 'light',
          hp: [2430, 7970, 11300],
          hits: [
            [4, 1],
            [12, 1],
            [18, 1],
          ],
          cycle: pulse([18, 54, 85]),
          gimmicks: {
            normal: [{ kind: 'RESOLVE', minHpRatio: 0.65 }],
            hard: [{ kind: 'RESOLVE', minHpRatio: 0.5 }],
          },
        },
      ],
    },
    {
      id: 'equinox',
      title: '흑백의 중심체',
      badge: 'boss',
      reward: evolve,
      briefing: {
        easy: '가로로 길면 빛, 세로로 서면 암입니다. 강타 뒤 세 턴 동안 익숙한 공격으로 반격하세요.',
        normal:
          '축이 서면 근성이 풀립니다. 첫 턴은 2콤보부터, 그다음 한 턴은 큰 타격 무효입니다. 강타 시계는 따로 보세요.',
        hard: '축이 서면 근성이 풀립니다. 첫 턴은 3콤보부터, 그다음 두 턴은 큰 타격 무효입니다. 강타 전 HP를 확인하세요.',
      },
      enemies: [
        {
          name: '흑백의 중심체',
          figure: 'axis',
          attr: 'light',
          hp: [4800, 14500, 21000],
          hits: [
            [7, 1],
            [15, 1],
            [19, 1],
          ],
          cycle: [
            gentle,
            { ...steady, chargeTurns: 1, openingTurns: 3 },
            { ...exact, chargeTurns: 1, openingTurns: 3 },
          ],
          gimmicks: { normal: [stand], hard: [stand] },
          shift: {
            easy: reverse(pivot),
            normal: {
              ...reverse(pivot, combos(1, 1)),
              voidAfterTurn: { kind: 'DAMAGE_VOID', threshold: 2450, remainingTurns: 1 },
            },
            hard: {
              ...reverse(pivot, combos(2, 1)),
              voidAfterTurn: { kind: 'DAMAGE_VOID', threshold: 1950, remainingTurns: 2 },
            },
          },
        },
      ],
    },
  ],
};
