import type { EnemyPhaseTransition } from '../domain/types';
import { bonus, evolve, pulse, zoneGrowth, type Actor, type CampaignZone } from './campaign';

// The reader always marks the same margin. The page on the left is a fixed
// cell effect. It expires before the ink attaches to the orbs on the right.
const margin = [
  { row: 0, col: 4 },
  { row: 2, col: 5 },
  { row: 3, col: 4 },
  { row: 4, col: 5 },
];
const page = {
  kind: 'cloud',
  coords: [
    { row: 1, col: 0 },
    { row: 1, col: 1 },
    { row: 2, col: 0 },
  ],
  remainingTurns: 1,
} as const;
function ink(count: number) {
  return {
    id: 'ink',
    turnsUntilApply: 1,
    hazard: { kind: 'dark', coords: margin.slice(0, count), durationTurns: 3 },
  } as const;
}
const turnPage = { id: 'page', turnsUntilApply: 1, hazard: page };

function unseal(turns: number): EnemyPhaseTransition {
  return {
    id: 'unseal',
    hpRatioThreshold: 0.6,
    attrChange: 'fire',
    gimmicksReplace: turns
      ? [{ kind: 'ATTRIBUTE_ABSORB', attr: 'water', remainingTurns: turns }]
      : [],
  };
}

const reversal: EnemyPhaseTransition = {
  id: 'negative',
  hpRatioThreshold: 0.65,
  attrChange: 'dark',
  gimmicksReplace: [],
};
const [gentle, steady, exact] = pulse([25, 72, 104]);
const archive: Actor = {
  name: '음영 기록핵',
  figure: 'indexer',
  attr: 'light',
  hp: [4800, 14500, 21000],
  hits: [
    [7, 1],
    [16, 1],
    [20, 1],
  ],
  // The first hit cues one full response turn, then three unopposed moves.
  // Skill delay still freezes A alone. Easy keeps its three-turn preparation.
  cycle: [
    gentle,
    { ...steady, chargeTurns: 1, openingTurns: 3 },
    { ...exact, chargeTurns: 1, openingTurns: 3 },
  ],
  obstacles: {
    normal: { warnings: [ink(2)] },
    hard: { warnings: [ink(4)] },
  },
  shift: {
    easy: reversal,
    normal: {
      ...reversal,
      voidAfterTurn: { kind: 'DAMAGE_VOID', threshold: 2250, remainingTurns: 1 },
    },
    hard: {
      ...reversal,
      voidAfterTurn: { kind: 'DAMAGE_VOID', threshold: 1800, remainingTurns: 2 },
    },
  },
};

export const shadowLibrary: CampaignZone = {
  zone: { index: 6, name: '음영 도서관', theme: 'library', backdrop: 'library' },
  scenes: [
    {
      id: 'shelf',
      title: '열린 서가',
      reward: bonus,
      briefing: '공격색 세 개를 짧게 연결해 보세요. 여유가 있다면 한 묶음을 더 만드세요.',
      enemies: [
        {
          name: '서가 파수기',
          figure: 'folio',
          attr: 'wood',
          hp: [1150, 3400, 4950],
          hits: [
            [3, 4],
            [8, 3],
            [12, 3],
          ],
        },
      ],
    },
    {
      id: 'ink',
      title: '먹빛 여백',
      reward: bonus,
      briefing: {
        easy: '가로와 세로로 세 개씩 겹쳐 십자를 연습해 보세요. 짧은 두 묶음도 좋습니다.',
        normal: '정산 뒤 점선 칸에 있는 드롭이 어두워져요. 이동을 기억하거나 십자로 밝혀 보세요.',
        hard: '오른쪽 점선을 먼저 보세요. 초암흑은 드롭과 이동합니다. 십자나 밝은 길을 쓰세요.',
      },
      enemies: [
        {
          name: '가림체',
          figure: 'folio',
          attr: 'water',
          hp: [1560, 5400, 7800],
          hits: [
            [4, 3],
            [12, 3],
            [16, 2],
          ],
          obstacles: { normal: { warnings: [ink(2)] }, hard: { warnings: [ink(4)] } },
        },
      ],
    },
    {
      id: 'leaves',
      title: '흩어진 책장',
      reward: bonus,
      briefing: '먼저 공격할 적과 한 번에 큰 피해를 줄 적이 다릅니다. 표적과 광역을 조합하세요.',
      enemies: [
        {
          name: '속독기',
          figure: 'folio',
          attr: 'light',
          hp: [450, 1350, 2060],
          hits: [
            [1, 1],
            [5, 1],
            [7, 1],
          ],
        },
        {
          name: '교정기',
          figure: 'folio',
          attr: 'fire',
          hp: [620, 1880, 2750],
          hits: [
            [2, 2],
            [10, 2],
            [16, 2],
          ],
        },
        {
          name: '제본기',
          figure: 'folio',
          attr: 'wood',
          hp: [880, 2590, 3960],
          hits: [
            [5, 3],
            [23, 3],
            [32, 3],
          ],
        },
      ],
    },
    {
      id: 'unseal',
      title: '뒤집힌 봉인',
      reward: bonus,
      briefing: {
        easy: '적 HP가 60% 이하가 되면 나무에서 불로 바뀝니다. 물을 남겨 볼까요?',
        normal: '처음 한 턴 불 흡수. HP 60% 이하로 바뀐 다음 턴은 물 흡수입니다.',
        hard: '불 흡수 2턴. HP 60% 이하로 전환하면 물 흡수 2턴입니다. 다른 색도 남기세요.',
      },
      enemies: [
        {
          name: '봉인문',
          figure: 'folio',
          attr: 'wood',
          hp: [2000, 7800, 11400],
          hits: [
            [5, 3],
            [14, 2],
            [20, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 1 }],
            hard: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 2 }],
          },
          shift: { easy: unseal(0), normal: unseal(1), hard: unseal(2) },
        },
      ],
    },
    {
      id: 'scribe',
      title: '고요한 기록자',
      reward: zoneGrowth,
      badge: 'mid_boss',
      briefing: {
        easy: '공격과 회복을 따로 맞춰 보세요. 강타 뒤에는 공격이 잠시 멎습니다.',
        normal: '처음 두 턴은 2콤보부터 피해를 줍니다. 회복을 섞고 흡수가 끝날 때 몰아치세요.',
        hard: '처음 두 턴은 3콤보부터 피해를 줍니다. 회복을 섞거나 차지 중 돌파하세요.',
      },
      enemies: [
        {
          name: '고요한 기록자',
          figure: 'indexer',
          attr: 'dark',
          hp: [3500, 11900, 17800],
          hits: [
            [6, 1],
            [15, 1],
            [21, 1],
          ],
          cycle: pulse([22, 66, 99]),
          gimmicks: {
            normal: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 2 }],
            hard: [{ kind: 'COMBO_ABSORB', threshold: 2, remainingTurns: 2 }],
          },
        },
      ],
    },
    {
      id: 'echo',
      title: '두 번째 열람',
      reward: bonus,
      badge: 'rest',
      briefing: '첫 서가에서 쓴 짧은 길을 다시 찾아보세요. 다음 판에 쓸 스킬도 살펴보세요.',
      enemies: [
        {
          name: '메아리 잔상',
          figure: 'folio',
          attr: 'wood',
          hp: [790, 2080, 3200],
          hits: [
            [3, 4],
            [6, 4],
            [8, 4],
          ],
        },
      ],
    },
    {
      id: 'palimpsest',
      title: '두 겹의 장막',
      reward: bonus,
      badge: 'elite',
      briefing: {
        easy: '보이는 길을 먼저 정하고, 십자를 만들거나 공격색을 둘로 나눠 보세요.',
        normal:
          '왼쪽 구름은 칸에 고정됩니다. 커서로 살펴보세요. 걷힌 뒤 오른쪽은 드롭이 어두워집니다.',
        hard: '왼쪽 구름은 칸에 고정됩니다. 걷힌 뒤엔 오른쪽 점선에 남은 드롭이 어두워져 함께 움직여요.',
      },
      enemies: [
        {
          name: '섀도우 장막',
          figure: 'folio',
          attr: 'dark',
          hp: [2050, 7350, 10100],
          hits: [
            [4, 3],
            [13, 2],
            [19, 2],
          ],
          obstacles: {
            normal: { initial: [page], warnings: [ink(2)] },
            hard: { initial: [page], warnings: [ink(4)] },
          },
        },
      ],
    },
    {
      id: 'binding',
      title: '겹친 표지',
      reward: bonus,
      briefing: '왼쪽을 쓰러뜨리면 오른쪽 장벽이 풀립니다. 오른쪽의 공격부터 끊을 수도 있습니다.',
      enemies: [
        {
          name: '제본 방패',
          figure: 'folio',
          attr: 'water',
          hp: [820, 2600, 3900],
          hits: [
            [2, 2],
            [7, 2],
            [10, 2],
          ],
          guard: { to: 'b', bonus: [20, 350, 520], turns: [1, 2, 3] },
        },
        {
          name: '절단기',
          figure: 'folio',
          attr: 'wood',
          hp: [1680, 4700, 7350],
          hits: [
            [4, 3],
            [18, 1],
            [26, 1],
          ],
        },
      ],
    },
    {
      id: 'catalogue',
      title: '마지막 색인',
      reward: bonus,
      badge: 'elite',
      briefing: {
        easy: '차지 중 적을 쓰러뜨리거나 회복을 준비하세요. 다음 층에도 강타가 옵니다.',
        normal: '점선의 구름은 한 턴 뒤, 강타는 세 번째 턴입니다. 구름 밖에서 공격을 준비하세요.',
        hard: '왼쪽 구름을 미리 살펴보세요. 오른쪽에서 차지를 끊거나 회복과 경감으로 버티세요.',
      },
      enemies: [
        {
          name: '서가 관제기',
          figure: 'indexer',
          attr: 'fire',
          hp: [2560, 8650, 13400],
          hits: [
            [5, 1],
            [12, 1],
            [16, 1],
          ],
          cycle: pulse([19, 48, 78]),
          obstacles: { normal: { warnings: [turnPage] }, hard: { warnings: [turnPage] } },
        },
      ],
    },
    {
      id: 'negative',
      title: '빛의 반전',
      reward: evolve,
      badge: 'boss',
      briefing: {
        easy: '빛에서 어둠으로 바뀌면 빛 공격이 강해집니다. 강타 뒤 긴 공세 창을 활용하세요.',
        normal: '2턴째 강타 뒤 세 턴은 반격이 없습니다. 어둠 전환 직후 한 턴은 큰 공격이 통해요.',
        hard: '2턴째 강타를 대비하세요. 전환 직후 한 턴은 큰 공격, 무효 중에는 작은 타격이나 3×3.',
      },
      enemies: [archive],
    },
  ],
};
