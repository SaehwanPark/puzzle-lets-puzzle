import type { AttackCycle, HazardSpec } from '../domain/types';
import { bonus, evolve, recruit, type Actor, type CampaignZone } from './campaign';

// [PROVISIONAL] Fixed lenses over the same ten layouts. Tuples run easy, normal, hard.
// A staggered trio spends one pressure budget, while the two bosses share a charge.
function pulse(damage: readonly [number, number, number]): [AttackCycle, AttackCycle, AttackCycle] {
  return [
    { chargeTurns: 3, heavyDamage: damage[0], openingTurns: 3, heavyLeavesOneHp: true },
    { chargeTurns: 2, heavyDamage: damage[1], openingTurns: 2, heavyLeavesOneHp: false },
    { chargeTurns: 2, heavyDamage: damage[2], openingTurns: 1, heavyLeavesOneHp: false },
  ];
}

const lock: HazardSpec = {
  kind: 'lock',
  coords: [
    { row: 1, col: 2 },
    { row: 3, col: 3 },
  ],
  lockHp: 1,
};
const rail = { a: { row: 1, col: 0 }, b: { row: 1, col: 1 } };
const spur = { a: { row: 3, col: 4 }, b: { row: 4, col: 4 } };
const roulette = {
  kind: 'roulette',
  coords: [{ row: 2, col: 1 }],
  remainingTurns: 2,
  intervalMs: 1200,
} as const;

const relay: Actor = {
  name: '장벽 중계체',
  figure: 'gate',
  attr: 'light',
  hp: [1550, 4200, 8500],
  defense: [0, 20, 40],
  hits: [
    [2, 1],
    [4, 1],
    [6, 1],
  ],
  cycle: pulse([5, 10, 16]),
  guard: { to: 'b', bonus: [25, 160, 340], turns: [1, 2, 3] },
  obstacles: { hard: { warnings: [{ id: 'trip', turnsUntilApply: 2, hazard: lock }] } },
};
const colossus: Actor = {
  name: '과부하 거상',
  figure: 'pendulum',
  attr: 'wood',
  hp: [4350, 11800, 22100],
  defense: [5, 32, 60],
  hits: [
    [6, 1],
    [12, 1],
    [14, 1],
  ],
  // With both enemies alive on hard, the first normal hit leaves 100 HP.
  // A three-heart heal reaches 118 before the telegraphed 16 + 100.
  cycle: pulse([19, 54, 100]),
};

export const engineRoom: CampaignZone = {
  zone: { index: 2, name: '정밀 기관실', theme: 'machinery', backdrop: 'engine' },
  scenes: [
    {
      id: 'switchboard',
      title: '다시 켜진 회로',
      reward: recruit,
      briefing: '새 구역입니다. 진화한 유닛과 남은 스킬 대기를 확인하세요.',
      enemies: [
        {
          name: '회로 중계체',
          figure: 'rotor',
          attr: 'fire',
          hp: [1250, 2750, 4250],
          hits: [
            [4, 4],
            [9, 3],
            [12, 3],
          ],
        },
      ],
    },
    {
      id: 'fastener',
      title: '위상 봉인',
      reward: bonus,
      briefing: {
        normal:
          '잠긴 드롭은 붓질로 바뀌지 않습니다. 우클릭으로 2×2를 돌리거나 L자로 잠금을 푸세요.',
        hard: '잠금 세 칸입니다. 2×2 회전으로 모으거나 L자를 만들어 변환을 준비하세요.',
      },
      enemies: [
        {
          name: '위상 봉인체',
          figure: 'patrol',
          attr: 'dark',
          hp: [1650, 4300, 6900],
          hits: [
            [6, 3],
            [13, 2],
            [17, 2],
          ],
          obstacles: {
            normal: { initial: [lock] },
            hard: { initial: [{ ...lock, coords: [...lock.coords, { row: 2, col: 4 }] }] },
          },
        },
      ],
    },
    {
      id: 'rotors',
      title: '교차 회전',
      reward: recruit,
      briefing: '왼쪽부터 2·3·4턴마다 공격합니다. 공격색 5개를 연결해 셋을 함께 노리세요.',
      enemies: [
        {
          name: '선행기',
          figure: 'patrol',
          attr: 'fire',
          hp: [490, 1100, 1800],
          hits: [
            [3, 2],
            [6, 2],
            [9, 2],
          ],
        },
        {
          name: '주 회전체',
          figure: 'rotor',
          attr: 'water',
          hp: [930, 2200, 3800],
          hits: [
            [5, 3],
            [10, 3],
            [16, 3],
          ],
        },
        {
          name: '후행기',
          figure: 'patrol',
          attr: 'wood',
          hp: [680, 1500, 2600],
          hits: [
            [6, 4],
            [12, 4],
            [19, 4],
          ],
        },
      ],
    },
    {
      id: 'high-voltage',
      title: '고압 격벽',
      badge: 'elite',
      reward: bonus,
      briefing: {
        normal: '왼쪽 끝 전선을 피하거나 Space를 누른 채 건너세요.',
        hard: '가장자리의 두 전선은 3턴 뒤 사라집니다. 중앙을 쓰거나 Space로 부유하세요.',
      },
      enemies: [
        {
          name: '고압 격벽',
          figure: 'gate',
          attr: 'light',
          hp: [2100, 6300, 9800],
          defense: [10, 35, 65],
          hits: [
            [8, 3],
            [14, 2],
            [21, 2],
          ],
          obstacles: {
            normal: { initial: [{ kind: 'wire', edges: [rail], remainingTurns: 2 }] },
            hard: { initial: [{ kind: 'wire', edges: [rail, spur], remainingTurns: 3 }] },
          },
        },
      ],
    },
    {
      id: 'orrery',
      title: '황동 천체의',
      badge: 'mid_boss',
      reward: bonus,
      briefing: {
        easy: '평타 뒤 강타를 준비합니다. 회복 드롭과 보호막을 남겨 보세요.',
        normal: '큰 타격 무효는 한 턴입니다. 3×3 정사각형으로 관통하거나 다음 턴을 준비하세요.',
        hard: '무효는 2턴입니다. 3×3으로 관통하거나 방벽이 풀린 뒤 강타에 대처하세요.',
      },
      enemies: [
        {
          name: '황동 천체의',
          figure: 'pendulum',
          attr: 'dark',
          hp: [3650, 9350, 15900],
          hits: [
            [7, 1],
            [14, 1],
            [18, 1],
          ],
          cycle: pulse([22, 44, 82]),
          gimmicks: {
            normal: [{ kind: 'DAMAGE_VOID', threshold: 1150, remainingTurns: 1 }],
            hard: [{ kind: 'DAMAGE_VOID', threshold: 800, remainingTurns: 2 }],
          },
        },
      ],
    },
    {
      id: 'coolant',
      title: '쉬는 기관실',
      badge: 'rest',
      reward: recruit,
      restHeal: 0.5,
      briefing:
        '승리하면 최대 HP의 50%를 회복합니다. 준비가 필요한 유닛은 보관함에서 쉬게 해 보세요.',
      enemies: [
        {
          name: '냉각 중계체',
          figure: 'rotor',
          attr: 'wood',
          hp: [950, 2350, 3550],
          hits: [
            [3, 4],
            [6, 4],
            [8, 4],
          ],
        },
      ],
    },
    {
      id: 'prism',
      title: '순환 프리즘',
      reward: bonus,
      briefing: {
        normal: '룰렛은 조작 중에 색이 바뀝니다. 원하는 색이 오면 칸 밖으로 옮기세요.',
        hard: '룰렛의 색이 바뀌는 때를 보고 원하는 색을 칸 밖으로 옮겨 보세요.',
      },
      enemies: [
        {
          name: '순환 프리즘',
          figure: 'rotor',
          attr: 'water',
          hp: [1800, 4750, 7700],
          hits: [
            [6, 3],
            [12, 2],
            [17, 2],
          ],
          obstacles: {
            normal: { initial: [roulette] },
            hard: {
              initial: [
                {
                  ...roulette,
                  coords: [...roulette.coords, { row: 3, col: 4 }],
                  remainingTurns: 3,
                  intervalMs: 900,
                },
              ],
            },
          },
        },
      ],
    },
    {
      id: 'insulators',
      title: '나란한 방벽',
      reward: recruit,
      briefing: {
        easy: '프리즘은 먼저 치고 장갑기는 천천히 크게 칩니다. 먼저 막을 쪽을 고르세요.',
        normal: '왼쪽의 물 흡수와 오른쪽의 큰 타격 무효는 한 턴 뒤 사라집니다.',
        hard: '두 방벽은 2턴입니다. 물을 피해 왼쪽을 치거나 오른쪽을 3×3으로 관통하세요.',
      },
      enemies: [
        {
          name: '반사 프리즘',
          figure: 'rotor',
          attr: 'fire',
          hp: [900, 2500, 4350],
          hits: [
            [3, 2],
            [8, 2],
            [12, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'water', remainingTurns: 1 }],
            hard: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'water', remainingTurns: 2 }],
          },
        },
        {
          name: '장갑기',
          figure: 'gate',
          attr: 'light',
          hp: [1500, 4250, 7200],
          defense: [8, 40, 68],
          hits: [
            [7, 3],
            [14, 3],
            [22, 3],
          ],
          gimmicks: {
            normal: [{ kind: 'DAMAGE_VOID', threshold: 1250, remainingTurns: 1 }],
            hard: [{ kind: 'DAMAGE_VOID', threshold: 850, remainingTurns: 2 }],
          },
        },
      ],
    },
    {
      id: 'isolation',
      title: '절연 관제기',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '다음 층은 쌍보스입니다. 회복과 공격을 준비하세요.',
        normal: '두 턴 동안 3콤보 이상을 노리세요. 평타를 견디며 스킬을 준비해도 됩니다.',
        hard: '3턴 동안 4콤보 이상이 필요합니다. 흡수 무효를 쓰거나 약한 평타를 버티세요.',
      },
      enemies: [
        {
          name: '절연 관제기',
          figure: 'rotor',
          attr: 'dark',
          hp: [2350, 6000, 10400],
          hits: [
            [5, 3],
            [9, 2],
            [12, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'COMBO_ABSORB', threshold: 2, remainingTurns: 2 }],
            hard: [{ kind: 'COMBO_ABSORB', threshold: 3, remainingTurns: 3 }],
          },
        },
      ],
    },
    {
      id: 'overload',
      title: '과부하 회로',
      badge: 'boss',
      reward: evolve,
      briefing:
        '중계체부터 쓰러뜨리면 장벽이 풀립니다. 거상을 먼저 쓰러뜨리면 더 큰 강타를 막습니다.',
      enemies: [relay, colossus],
    },
  ],
};
