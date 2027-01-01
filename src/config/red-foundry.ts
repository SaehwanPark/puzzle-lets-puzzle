import { bonus, evolve, pulse, zoneGrowth, type Actor, type CampaignZone } from './campaign';

// Provisional. Reuse the same two lanes on 43F and 48F. Leave a full open
// row between them to join a line, turn a corner or paint separate groups.
const feed = [
  { row: 1, col: 2 },
  { row: 3, col: 3 },
];
const vents = [
  { row: 1, col: 4 },
  { row: 3, col: 1 },
];
const lock = { kind: 'lock', coords: feed, lockHp: 1 } as const;
const wheel = { kind: 'roulette', coords: feed, intervalMs: 1200, remainingTurns: 2 } as const;

const insulator: Actor = {
  name: '열 차단체',
  figure: 'mantle',
  attr: 'fire',
  hp: [960, 3700, 5850],
  hits: [
    [3, 2],
    [11, 2],
    [16, 2],
  ],
  gimmicks: {
    normal: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 1 }],
    hard: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 }],
  },
};
const burner: Actor = {
  name: '화력체',
  figure: 'ladle',
  attr: 'wood',
  hp: [1650, 5150, 8050],
  hits: [
    [5, 3],
    [22, 2],
    [31, 2],
  ],
};

// 20F's finite pair rule. Both charges are announced. At full health on
// hard a three-heart match between the first volley and the heavy can suffice.
const mantle: Actor = {
  name: '내화 보호기',
  figure: 'mantle',
  attr: 'wood',
  hp: [1120, 4500, 6900],
  hits: [
    [2, 1],
    [4, 1],
    [6, 1],
  ],
  cycle: pulse([5, 12, 16]),
  guard: { to: 'b', bonus: [25, 195, 350], turns: [1, 2, 3] },
};
const crucible: Actor = {
  name: '제련핵',
  figure: 'crucible',
  attr: 'fire',
  hp: [4200, 13100, 21600],
  defense: [5, 30, 55],
  hits: [
    [6, 1],
    [13, 1],
    [14, 1],
  ],
  cycle: pulse([21, 75, 97]),
};

export const redFoundry: CampaignZone = {
  zone: { index: 5, name: '적열 제련실', theme: 'foundry', backdrop: 'foundry' },
  scenes: [
    {
      id: 'stoke',
      title: '가열 초소',
      reward: bonus,
      briefing:
        '공격색을 가로 한 줄로 잇거나 두 묶음으로 나눠 보세요. 부족한 색은 변환으로 채우세요.',
      enemies: [
        {
          name: '불씨 운반기',
          figure: 'ladle',
          attr: 'wood',
          hp: [1550, 4450, 6550],
          hits: [
            [4, 4],
            [9, 3],
            [13, 3],
          ],
        },
      ],
    },
    {
      id: 'embers',
      title: '갈라지는 불씨',
      reward: bonus,
      briefing:
        '왼쪽부터 집중하거나 공격색 네 칸 직선, 다섯 칸 이상 한 묶음으로 둘을 함께 노리세요.',
      enemies: [
        {
          name: '앞불 운반기',
          figure: 'ladle',
          attr: 'light',
          hp: [670, 1850, 2950],
          hits: [
            [2, 2],
            [7, 1],
            [10, 1],
          ],
        },
        {
          name: '뒷불 운반기',
          figure: 'ladle',
          attr: 'wood',
          hp: [1120, 3150, 4900],
          hits: [
            [4, 3],
            [15, 3],
            [20, 2],
          ],
        },
      ],
    },
    {
      id: 'seal',
      title: '닫힌 급광로',
      reward: bonus,
      briefing: {
        easy: '가로로 한 줄을 잇거나 방향을 꺾어 L자로 맞춰 보세요.',
        normal:
          '잠긴 드롭은 색을 바꿀 수 없어요. 잠금을 피해 칠하거나 우클릭 회전으로 푸세요.',
        hard: '가운데 줄은 잠금이 없어요. 우클릭 회전으로 풀거나 L자로 한꺼번에 해제하세요.',
      },
      enemies: [
        {
          name: '용광로 봉인체',
          figure: 'rotor',
          attr: 'dark',
          hp: [1850, 6150, 8850],
          hits: [
            [5, 3],
            [13, 2],
            [18, 2],
          ],
          obstacles: {
            normal: { initial: [lock] },
            hard: { initial: [{ ...lock, coords: [...feed, ...vents] }] },
          },
        },
      ],
    },
    {
      id: 'anneal',
      title: '단단한 피막',
      reward: bonus,
      badge: 'elite',
      briefing: {
        easy: '짧은 공격 두 번과 큰 한 묶음 중 이번 판에 맞는 쪽을 골라 보세요.',
        normal: '첫 턴은 큰 타격이 무효입니다. 작은 공격 여럿이나 공격색 3×3을 노리세요.',
        hard: '두 턴 동안 큰 타격이 무효입니다. 작은 공격을 쌓거나 3×3을 만들어 뚫으세요.',
      },
      enemies: [
        {
          name: '제련 방패',
          figure: 'mantle',
          attr: 'light',
          hp: [2400, 6700, 9150],
          hits: [
            [6, 3],
            [14, 2],
            [20, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'DAMAGE_VOID', threshold: 2200, remainingTurns: 1 }],
            hard: [{ kind: 'DAMAGE_VOID', threshold: 1650, remainingTurns: 2 }],
          },
        },
      ],
    },
    {
      id: 'gauge',
      title: '차오르는 압력',
      reward: zoneGrowth,
      badge: 'mid_boss',
      briefing: '평타 뒤 큰 공격을 모읍니다. 차지 중 몰아치거나 회복을 섞어 공세 창을 노리세요.',
      enemies: [
        {
          name: '적열 압력계',
          figure: 'crucible',
          attr: 'dark',
          hp: [3650, 13400, 20200],
          hits: [
            [7, 1],
            [16, 1],
            [21, 1],
          ],
          cycle: pulse([22, 73, 101]),
        },
      ],
    },
    {
      // Keep one real choice after the growth reward. No second automatic heal.
      id: 'banked',
      title: '낮은 화로',
      reward: bonus,
      badge: 'rest',
      briefing: '가볍게 끝내고 회복과 정비를 살펴보세요. 다음 층 오른쪽 적은 불에 약합니다.',
      enemies: [
        {
          name: '씨불 운반기',
          figure: 'ladle',
          attr: 'wood',
          hp: [820, 2300, 3250],
          hits: [
            [3, 4],
            [6, 4],
            [8, 4],
          ],
        },
      ],
    },
    {
      id: 'baffle',
      title: '엇갈린 열기',
      reward: bonus,
      briefing: {
        easy: '오른쪽은 불에, 왼쪽은 물에 약합니다. 두 색을 함께 맞출 길도 찾아보세요.',
        normal: '첫 턴 왼쪽만 불을 흡수합니다. 물로 왼쪽을 잡거나 불을 오른쪽에 집중하세요.',
        hard: '왼쪽은 두 턴 불 흡수. 물로 먼저 잡거나 오른쪽에 불을 집중해 큰 평타를 끊으세요.',
      },
      enemies: [insulator, burner],
    },
    {
      id: 'casting',
      title: '운반 궤도',
      reward: bonus,
      briefing: {
        easy: '공격색이 부족하면 한 줄을 칠하고 다음 공격에 쓸 색도 남겨 보세요.',
        normal:
          '43층에서 잠겼던 칸이 이번엔 룰렛입니다. 원하는 색을 꺼내거나 다른 줄에 공급하세요.',
        hard: '이동 시간이 흐르면 룰렛이 돕니다. 바뀐 색을 꺼내거나 고정된 줄에 모으세요.',
      },
      enemies: [
        {
          name: '주조 회전체',
          figure: 'rotor',
          attr: 'fire',
          hp: [1800, 6450, 8500],
          hits: [
            [4, 3],
            [13, 3],
            [17, 2],
          ],
          obstacles: {
            normal: { initial: [wheel] },
            hard: { initial: [{ ...wheel, coords: [...feed, ...vents], intervalMs: 900 }] },
          },
        },
      ],
    },
    {
      id: 'press',
      title: '마지막 가압',
      reward: bonus,
      badge: 'elite',
      briefing: {
        easy: '강타가 오기 전에 물 드롭을 맞춰 보세요. 다음 층에도 불속성 제련핵이 나옵니다.',
        normal: '첫 턴 1콤보 이하는 흡수됩니다. 다음 턴부터는 차지와 내 HP를 살피세요.',
        hard: '첫 턴 2콤보 이하 흡수. 그 뒤에는 흡수가 없으니 강타 전에 공격과 회복을 나누세요.',
      },
      enemies: [
        {
          name: '압력 조절기',
          figure: 'pendulum',
          attr: 'fire',
          hp: [2750, 9350, 13800],
          hits: [
            [5, 1],
            [12, 1],
            [16, 1],
          ],
          cycle: pulse([19, 51, 79]),
          gimmicks: {
            normal: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 1 }],
            hard: [{ kind: 'COMBO_ABSORB', threshold: 2, remainingTurns: 1 }],
          },
        },
      ],
    },
    {
      id: 'smelt',
      title: '두 개의 불길',
      reward: evolve,
      badge: 'boss',
      briefing:
        '왼쪽 보호기를 쓰러뜨리면 오른쪽 장벽이 풀립니다. 제련핵의 강타를 먼저 끊어도 좋습니다.',
      enemies: [mantle, crucible],
    },
  ],
};
