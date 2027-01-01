import type { EnemyPhaseTransition, HazardSpec } from '../domain/types';
import { bonus, evolve, pulse, recruit, zoneGrowth, type CampaignZone } from './campaign';

// [PROVISIONAL] Same actors on three settings. Easy keeps the changing affinity,
// not the defense checks. All blind spots and wheels leave a clear central line.
const veil = {
  kind: 'dark',
  coords: [
    { row: 1, col: 1 },
    { row: 3, col: 4 },
  ],
  durationTurns: 2,
} as const;
const wheel = {
  kind: 'roulette',
  coords: [{ row: 1, col: 4 }],
  remainingTurns: 2,
  intervalMs: 1200,
} as const;
const shutter: HazardSpec = { kind: 'lock', coords: [{ row: 3, col: 1 }], lockHp: 1 };
const resolve = { kind: 'RESOLVE', minHpRatio: 0.5 } as const;

function refraction(threshold: number): EnemyPhaseTransition {
  return {
    id: 'refraction',
    hpRatioThreshold: 0.5,
    gimmicksReplace: [{ kind: 'COMBO_ABSORB', threshold, remainingTurns: 1 }],
  };
}

function eclipse(turns: number): EnemyPhaseTransition {
  return {
    id: 'eclipse',
    hpRatioThreshold: 0.5,
    attrChange: 'dark',
    gimmicksReplace: turns
      ? [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: turns }]
      : [],
  };
}

export const balanceSpire: CampaignZone = {
  zone: { index: 3, name: '천칭 첨탑', theme: 'spire', backdrop: 'spire' },
  scenes: [
    {
      id: 'herald',
      title: '상승 기류',
      reward: recruit,
      briefing: '구역을 넘었습니다. 새로 진화한 유닛을 시험해 보세요.',
      enemies: [
        {
          name: '부유 전령',
          figure: 'courier',
          attr: 'light',
          hp: [1350, 3500, 5100],
          hits: [
            [4, 4],
            [10, 3],
            [15, 3],
          ],
        },
      ],
    },
    {
      id: 'echo',
      title: '되돌아오는 불꽃',
      reward: bonus,
      briefing: {
        normal: '첫 턴에 불을 흡수합니다. 다른 색으로 공격하거나 흡수 무효를 써 보세요.',
        hard: '불을 2턴 흡수합니다. 다른 색으로 치거나 흡수 무효를 쓰세요. 평타는 2턴마다 옵니다.',
      },
      enemies: [
        {
          name: '반향의 수정체',
          figure: 'courier',
          attr: 'wood',
          hp: [1800, 4900, 8100],
          hits: [
            [6, 3],
            [13, 2],
            [18, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 1 }],
            hard: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 }],
          },
        },
      ],
    },
    {
      id: 'sisters',
      title: '자매 프리즘',
      reward: recruit,
      briefing: '빛과 암은 서로 약점입니다. 먼저 칠 적을 고르거나 공격색 네 칸을 일렬로 이으세요.',
      enemies: [
        {
          name: '새벽 프리즘',
          figure: 'courier',
          attr: 'light',
          hp: [950, 2850, 4450],
          hits: [
            [3, 2],
            [8, 2],
            [13, 2],
          ],
        },
        {
          name: '저녁 프리즘',
          figure: 'courier',
          attr: 'dark',
          hp: [1400, 3900, 5900],
          hits: [
            [7, 3],
            [17, 3],
            [24, 3],
          ],
        },
      ],
    },
    {
      id: 'veils',
      title: '그늘의 경계',
      reward: bonus,
      briefing: {
        normal: '초암흑 두 칸은 2턴 동안 색이 가려집니다. 십자로 정화할 수 있습니다.',
        hard: '초암흑 네 칸입니다. 십자를 맞춰 정화하거나 보이는 드롭부터 쓰세요.',
      },
      enemies: [
        {
          name: '암막 감시자',
          figure: 'rotor',
          attr: 'dark',
          hp: [2200, 6300, 9600],
          hits: [
            [7, 3],
            [14, 2],
            [19, 2],
          ],
          obstacles: {
            normal: { initial: [veil] },
            hard: {
              initial: [
                {
                  ...veil,
                  durationTurns: 3,
                  coords: [...veil.coords, { row: 3, col: 1 }, { row: 1, col: 4 }],
                },
              ],
            },
          },
        },
      ],
    },
    {
      id: 'weighhouse',
      title: '남은 한 눈금',
      badge: 'mid_boss',
      reward: zoneGrowth,
      briefing: {
        easy: '강타를 견디면 공격할 틈이 옵니다. 승리 후 이 구역의 유일한 공격 강화 기회가 있습니다.',
        normal: '근성에는 세로 회복 추가타나 다음 턴 마무리. 평타 뒤 강타에 대비하세요.',
        hard: '근성으로 남은 1 HP도 강타합니다. 세로 회복 추가타, 보호막이나 지연을 준비하세요.',
      },
      enemies: [
        {
          name: '천칭의 문',
          figure: 'gate',
          attr: 'water',
          hp: [4150, 11700, 19500],
          hits: [
            [8, 1],
            [16, 1],
            [20, 1],
          ],
          cycle: pulse([24, 58, 104]),
          gimmicks: { normal: [resolve], hard: [resolve] },
        },
      ],
    },
    {
      id: 'afterimage',
      title: '비어 있는 저울판',
      badge: 'rest',
      reward: recruit,
      restHeal: 0.5,
      briefing: '승리하면 최대 HP의 50%를 회복합니다. 다음 편대에 쓸 유닛을 쉬게 해 보세요.',
      enemies: [
        {
          name: '부유 잔영',
          figure: 'courier',
          attr: 'dark',
          hp: [1050, 2450, 3800],
          hits: [
            [3, 4],
            [6, 4],
            [9, 4],
          ],
        },
      ],
    },
    {
      id: 'outposts',
      title: '두 초소',
      reward: bonus,
      briefing: {
        easy: '빛은 자주, 암은 더 세게 칩니다. 먼저 막을 공격을 고르세요.',
        normal: '빛 초소가 잠금을 예고합니다. 암 초소는 3턴 뒤 큰 평타를 칩니다.',
        hard: '빛은 1턴 뒤 잠금, 암은 2턴 뒤 초암흑을 놓습니다. 예고한 적을 먼저 쓰러뜨리세요.',
      },
      enemies: [
        {
          name: '빛 초소',
          figure: 'courier',
          attr: 'light',
          hp: [1050, 3250, 5300],
          hits: [
            [3, 2],
            [10, 2],
            [14, 2],
          ],
          obstacles: {
            normal: { warnings: [{ id: 'shutter', turnsUntilApply: 2, hazard: shutter }] },
            hard: { warnings: [{ id: 'shutter', turnsUntilApply: 1, hazard: shutter }] },
          },
        },
        {
          name: '암 초소',
          figure: 'gate',
          attr: 'dark',
          hp: [1750, 4500, 6900],
          hits: [
            [8, 3],
            [18, 3],
            [27, 3],
          ],
          obstacles: { hard: { warnings: [{ id: 'eaves', turnsUntilApply: 2, hazard: veil }] } },
        },
      ],
    },
    {
      id: 'facet',
      title: '굴절각',
      reward: recruit,
      briefing: {
        normal: '첫 턴 큰 타격은 무효입니다. 작은 타격을 나누거나 3×3으로 관통하세요.',
        hard: '큰 타격은 2턴 무효입니다. 공격색 3×3으로 관통하거나 작은 타격을 주며 다음 공격을 준비하세요.',
      },
      enemies: [
        {
          name: '굴절 중계체',
          figure: 'courier',
          attr: 'fire',
          hp: [2450, 6800, 10900],
          hits: [
            [6, 3],
            [13, 2],
            [19, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'DAMAGE_VOID', threshold: 1450, remainingTurns: 1 }],
            hard: [{ kind: 'DAMAGE_VOID', threshold: 1100, remainingTurns: 2 }],
          },
        },
      ],
    },
    {
      id: 'meridian',
      title: '반쪽의 그림자',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '다음 층은 천칭 모놀리스입니다. 회복과 스킬 대기를 살피세요.',
        normal: '룰렛 한 칸. 적 HP가 절반 이하로 남으면 다음 1턴은 3콤보 이상으로 공격하세요.',
        hard: '룰렛 두 칸. 적 HP가 절반 이하로 남으면 다음 1턴은 4콤보 이상을 노리세요.',
      },
      enemies: [
        {
          name: '첨탑 관문',
          figure: 'gate',
          attr: 'light',
          hp: [2700, 8300, 13700],
          hits: [
            [7, 3],
            [16, 2],
            [24, 2],
          ],
          obstacles: {
            normal: { initial: [wheel] },
            hard: {
              initial: [
                { ...wheel, intervalMs: 900, coords: [...wheel.coords, { row: 3, col: 1 }] },
              ],
            },
          },
          shift: { normal: refraction(2), hard: refraction(3) },
        },
      ],
    },
    {
      id: 'equinox',
      title: '기울어진 천칭',
      badge: 'boss',
      reward: evolve,
      briefing: {
        easy: 'HP가 절반 이하로 남으면 빛에서 암으로 바뀝니다. 강타 뒤에는 3턴 동안 반격이 없습니다.',
        normal:
          'HP가 절반 이하로 남으면 빛에서 암으로 바뀌고 불을 1턴 흡수합니다. 강타 시점은 그대로입니다.',
        hard: 'HP 절반 이하에서 빛→암, 근성→불 흡수 2턴으로 바뀝니다. 강타 시점은 그대로입니다.',
      },
      enemies: [
        {
          name: '천칭 모놀리스',
          figure: 'balance',
          attr: 'light',
          hp: [6300, 17900, 29800],
          defense: [6, 35, 65],
          hits: [
            [9, 1],
            [18, 1],
            [21, 1],
          ],
          cycle: pulse([26, 76, 112]),
          gimmicks: { hard: [resolve] },
          shift: { easy: eclipse(0), normal: eclipse(1), hard: eclipse(2) },
        },
      ],
    },
  ],
};
