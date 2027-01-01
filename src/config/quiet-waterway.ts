import type { HazardSpec } from '../domain/types';
import { bonus, evolve, pulse, zoneGrowth, type CampaignZone } from './campaign';

// [PROVISIONAL] On both board sizes the centre lane stays open for the return trip.
// Poison is paid per entry or landing. Neither the outer detour nor a skill is required.
const shallows = [
  { row: 1, col: 2 },
  { row: 3, col: 3 },
];
const bank = [
  { row: 0, col: 2 },
  { row: 3, col: 0 },
];
function poison(coords: readonly { row: number; col: number }[], stepDamage: number): HazardSpec {
  return { kind: 'poison', coords, stepDamage, remainingTurns: 2 };
}
const mist = {
  kind: 'cloud',
  coords: [
    { row: 1, col: 2 },
    { row: 1, col: 3 },
    { row: 2, col: 3 },
  ],
  remainingTurns: 2,
} as const;
const stop = { kind: 'RESOLVE', minHpRatio: 0.5 } as const;
const valve = {
  kind: 'lock',
  coords: [
    { row: 2, col: 2 },
    { row: 2, col: 3 },
  ],
  lockHp: 1,
} as const;

export const quietWaterway: CampaignZone = {
  zone: { index: 4, name: '고요한 수맥', theme: 'waterway', backdrop: 'waterway' },
  scenes: [
    {
      id: 'source',
      title: '첫 물살',
      reward: bonus,
      restHeal: 0.5,
      badge: 'rest',
      briefing: '짧은 경로로 두 묶음을 노려 보세요. 공격색이 모자라면 변환 스킬로 이어 보세요.',
      enemies: [
        {
          name: '수로 전령',
          figure: 'skimmer',
          attr: 'wood',
          hp: [1200, 3200, 4800],
          hits: [
            [3, 4],
            [8, 3],
            [12, 3],
          ],
        },
      ],
    },
    {
      id: 'shallows',
      title: '징검돌',
      reward: bonus,
      briefing: {
        easy: '한 칸을 건너뛰고 싶다면 Space를 누른 채 움직여 빈 길에 내려 보세요.',
        normal: '독에 들어갈 때마다 HP −4. 돌아가거나 Space로 건너세요. 붓질로 지울 수도 있어요.',
        hard: '독에 들어갈 때마다 HP −8. 돌아가거나 붓질로 지우세요. 부유 중에도 착지는 주의하세요.',
      },
      enemies: [
        {
          name: '침수 관제체',
          figure: 'rotor',
          attr: 'dark',
          hp: [1750, 5900, 9100],
          hits: [
            [5, 3],
            [13, 2],
            [18, 2],
          ],
          obstacles: {
            normal: { initial: [poison(shallows, 4)] },
            hard: { initial: [poison([...shallows, { row: 1, col: 4 }, { row: 3, col: 1 }], 8)] },
          },
        },
      ],
    },
    {
      id: 'ripples',
      title: '세 갈래 물결',
      reward: bonus,
      briefing:
        '왼쪽 잔물결은 매턴 공격합니다. 먼저 겨누거나 공격색 다섯 칸 이상을 한 묶음으로 지워 보세요.',
      enemies: [
        {
          name: '잔물결',
          figure: 'skimmer',
          attr: 'light',
          hp: [480, 1550, 2350],
          hits: [
            [2, 1],
            [7, 1],
            [10, 1],
          ],
        },
        {
          name: '너울벽',
          figure: 'gate',
          attr: 'wood',
          hp: [1450, 4200, 6600],
          hits: [
            [6, 3],
            [16, 3],
            [26, 3],
          ],
        },
        {
          name: '역류',
          figure: 'skimmer',
          attr: 'water',
          hp: [750, 2100, 3300],
          hits: [
            [3, 2],
            [10, 2],
            [16, 2],
          ],
        },
      ],
    },
    {
      id: 'sieve',
      title: '여과실',
      reward: zoneGrowth,
      badge: 'mid_boss',
      briefing:
        '평타 뒤 차지에 맞춰 몰아치거나 HP를 비축하세요. 승리하면 이번 구역의 공격 강화 기회입니다.',
      enemies: [
        {
          name: '여과 장치',
          figure: 'sluice',
          attr: 'light',
          hp: [3950, 12000, 20400],
          hits: [
            [7, 1],
            [16, 1],
            [23, 1],
          ],
          cycle: pulse([23, 57, 98]),
        },
      ],
    },
    {
      id: 'still-pool',
      title: '고른 수면',
      reward: bonus,
      restHeal: 0.5,
      badge: 'rest',
      briefing: '짧게 끝내도 정비할 수 있습니다. 다음에 쓸 유닛은 지금 보관함에서 쉬게 해 보세요.',
      enemies: [
        {
          name: '수면 표식',
          figure: 'skimmer',
          attr: 'wood',
          hp: [800, 2300, 3400],
          hits: [
            [3, 4],
            [6, 4],
            [9, 4],
          ],
        },
      ],
    },
    {
      id: 'mist',
      title: '물안개',
      reward: bonus,
      briefing: {
        easy: '옮길 드롭을 잡기 전에 가로와 세로로 하나씩 맞출 길을 찾아보세요.',
        normal: '구름은 칸에 머뭅니다. 잡기 전에 커서를 옮겨 주변 3×3 안의 색을 살펴보세요.',
        hard: '구름 아래 색은 커서 주변 3×3에서 보입니다. 드롭을 옮겨도 구름은 남습니다.',
      },
      enemies: [
        {
          name: '수맥의 수정체',
          figure: 'courier',
          attr: 'dark',
          hp: [1700, 5600, 8900],
          hits: [
            [5, 3],
            [12, 3],
            [17, 2],
          ],
          obstacles: {
            normal: { initial: [mist] },
            hard: {
              initial: [
                {
                  ...mist,
                  coords: [
                    ...mist.coords,
                    { row: 2, col: 2 },
                    { row: 3, col: 2 },
                    { row: 3, col: 3 },
                  ],
                },
              ],
            },
          },
        },
      ],
    },
    {
      id: 'breakwater',
      title: '벼랑 수로',
      reward: bonus,
      badge: 'elite',
      briefing: {
        easy: '회복을 한 묶음 섞고 공격을 이어 보세요.',
        normal:
          '외곽 독은 한 걸음에 HP −5. 근성을 넘기려면 회복 세로 한 줄 또는 다음 공격을 준비하세요.',
        hard: '외곽 독은 한 걸음에 HP −9. 가운데 길에서 회복 세로 한 줄을 만들거나 두 번에 나눠 치세요.',
      },
      enemies: [
        {
          name: '수문 차단기',
          figure: 'gate',
          attr: 'water',
          hp: [2400, 8200, 12100],
          hits: [
            [6, 3],
            [15, 2],
            [22, 2],
          ],
          gimmicks: { normal: [stop], hard: [stop] },
          obstacles: {
            normal: { initial: [poison(bank, 5)] },
            hard: { initial: [poison([...bank, { row: 0, col: 4 }, { row: 1, col: 0 }], 9)] },
          },
        },
      ],
    },
    {
      id: 'inlet',
      title: '갈림 수문',
      reward: bonus,
      briefing: {
        easy: '어느 쪽을 먼저 칠까요? 네 칸 직선으로 두 적을 함께 노릴 수도 있습니다.',
        normal: '오른쪽은 2턴 뒤 변환을 막는 잠금, 왼쪽은 큰 평타입니다. 먼저 막을 쪽을 고르세요.',
        hard: '오른쪽은 1턴 뒤 잠금, 왼쪽은 2턴 뒤 큰 평타입니다. 표적과 분산을 함께 고르세요.',
      },
      enemies: [
        {
          name: '쇄파기',
          figure: 'skimmer',
          attr: 'dark',
          hp: [1700, 5200, 8200],
          hits: [
            [8, 3],
            [23, 2],
            [35, 2],
          ],
        },
        {
          name: '유량 제어기',
          figure: 'rotor',
          attr: 'wood',
          hp: [1050, 3550, 5200],
          hits: [
            [4, 2],
            [9, 2],
            [13, 2],
          ],
          obstacles: {
            normal: { warnings: [{ id: 'valve', turnsUntilApply: 2, hazard: valve }] },
            hard: {
              warnings: [
                {
                  id: 'valve',
                  turnsUntilApply: 1,
                  hazard: {
                    ...valve,
                    coords: [...valve.coords, { row: 1, col: 2 }, { row: 3, col: 3 }],
                  },
                },
              ],
            },
          },
        },
      ],
    },
    {
      id: 'forebay',
      title: '얕은 수문',
      reward: bonus,
      badge: 'rest',
      restHeal: 0.5,
      briefing:
        '다음은 물속성 수문 거신입니다. 약점을 칠 나무 공격이나 강타에 쓸 스킬을 준비하세요.',
      enemies: [
        {
          name: '수로 표식',
          figure: 'skimmer',
          attr: 'wood',
          hp: [800, 2550, 3600],
          hits: [
            [3, 4],
            [6, 4],
            [9, 4],
          ],
        },
      ],
    },
    {
      id: 'floodgate',
      title: '물길이 열릴 때',
      reward: evolve,
      badge: 'boss',
      briefing: {
        easy: '강타 뒤 3턴은 반격이 없습니다. 아껴 둔 색과 스킬로 몰아쳐 보세요.',
        normal:
          '강타 전에 나무로 약점을 치거나 회복과 경감으로 버티세요. 이후 2턴은 반격이 없습니다.',
        hard: '차지 중 격파하거나 지연·회복·경감으로 버티세요. 강타 뒤 공세 기회는 한 턴입니다.',
      },
      enemies: [
        {
          name: '수문 거신',
          figure: 'sluice',
          attr: 'water',
          hp: [5950, 16100, 24200],
          defense: [5, 35, 60],
          hits: [
            [8, 1],
            [17, 1],
            [23, 1],
          ],
          cycle: pulse([28, 78, 110]),
        },
      ],
    },
  ],
};
