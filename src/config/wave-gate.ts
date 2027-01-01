import type { AttackCycle, EnemyPhaseTransition, HazardSpec } from '../domain/types';
import { bonus, evolve, pulse, zoneGrowth, type CampaignZone } from './campaign';

// The middle row stays open. Both board sizes share these public coordinates.
// A normal drag may cross a wire at a time cost, but cannot start or land on tape.
function passage(twoRows: boolean): readonly HazardSpec[] {
  const rows = twoRows ? [1, 3] : [1];
  return [
    { kind: 'tape', coords: rows.map((row) => ({ row, col: 1 })), remainingTurns: 1 },
    {
      kind: 'wire',
      edges: (twoRows ? rows : [3]).map((row) => ({ a: { row, col: 4 }, b: { row, col: 5 } })),
      remainingTurns: 1,
    },
  ];
}

const pivot = 0.7;
const stand = { kind: 'RESOLVE', minHpRatio: pivot } as const;
const unbind = {
  id: 'release',
  hpRatioThreshold: pivot,
  attrChange: 'dark',
  gimmicksReplace: [],
  releaseGuard: true,
} as const;

function absorption(remainingTurns: number): EnemyPhaseTransition {
  return {
    id: 'overtone',
    hpRatioThreshold: 0.8,
    attrChange: 'fire',
    gimmicksReplace: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns }],
  };
}

// Both clocks start with a visible light strike. Separate delays can pull them
// apart. The guard has a fixed budget even if one of the clocks is delayed.
function resonance(
  damage: readonly [number, number, number],
): readonly [AttackCycle, AttackCycle, AttackCycle] {
  const [easy, normal, hard] = pulse(damage);
  return [
    easy,
    { ...normal, chargeTurns: 1, openingTurns: 3 },
    { ...hard, chargeTurns: 1, openingTurns: 3 },
  ];
}

export const waveGate: CampaignZone = {
  zone: { index: 9, name: '파동 관문', theme: 'wave', backdrop: 'wave' },
  scenes: [
    {
      id: 'arrival',
      title: '파동 전령',
      badge: 'rest',
      reward: bonus,
      briefing:
        '짧은 길로 공격색을 모아 보세요. 빠르게 끝내면 다음 전투에 쓸 스킬을 아낄 수 있어요.',
      enemies: [
        {
          name: '파동 전령',
          figure: 'reed',
          attr: 'wood',
          hp: [970, 2180, 3280],
          hits: [
            [3, 4],
            [7, 3],
            [10, 3],
          ],
        },
      ],
    },
    {
      id: 'pulse-keeper',
      title: '펄스 파수기',
      reward: bonus,
      briefing: '매 턴 가볍게 칩니다. 한 묶음씩 빠르게 잇거나 하트를 섞어 두 묶음을 노려 보세요.',
      enemies: [
        {
          name: '펄스 파수기',
          figure: 'reed',
          attr: 'fire',
          hp: [1390, 3820, 5120],
          hits: [
            [2, 1],
            [7, 1],
            [10, 1],
          ],
        },
      ],
    },
    {
      id: 'chorus',
      title: '세 갈래 파동',
      reward: bonus,
      briefing:
        '가운데가 세게 칩니다. 직선 넷으로 표적과 다른 한 기를 치거나 다섯 이상으로 모두를 노리세요.',
      enemies: [
        {
          name: '앞울림',
          figure: 'reed',
          attr: 'fire',
          hp: [460, 1280, 1770],
          hits: [
            [1, 1],
            [5, 1],
            [7, 1],
          ],
        },
        {
          name: '파동포',
          figure: 'crest',
          attr: 'light',
          hp: [1530, 3610, 4970],
          hits: [
            [5, 3],
            [23, 2],
            [36, 2],
          ],
        },
        {
          name: '뒷울림',
          figure: 'resonator',
          attr: 'dark',
          hp: [590, 1550, 2200],
          hits: [
            [2, 2],
            [9, 2],
            [12, 2],
          ],
        },
      ],
    },
    {
      id: 'overtone',
      title: '공명 균열',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '남은 HP가 80% 이하면 목에서 불로 바뀝니다. 약점을 불에서 물로 바꿔 보세요.',
        normal:
          '처음 두 턴은 2콤보부터 통합니다. HP 80% 이하면 콤보 흡수 대신 불 흡수 한 턴입니다.',
        hard: '처음 두 턴은 3콤보부터 통합니다. HP 80% 이하면 불만 두 턴 흡수합니다. 물을 남기거나 흡수를 무효로 하세요.',
      },
      enemies: [
        {
          name: '공명 분리기',
          figure: 'resonator',
          attr: 'wood',
          hp: [2080, 7780, 10600],
          hits: [
            [5, 3],
            [16, 2],
            [24, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: 2 }],
            hard: [{ kind: 'COMBO_ABSORB', threshold: 2, remainingTurns: 2 }],
          },
          shift: {
            easy: { id: 'overtone', hpRatioThreshold: 0.8, attrChange: 'fire' },
            normal: absorption(1),
            hard: absorption(2),
          },
        },
      ],
    },
    {
      id: 'damper',
      title: '파동 감쇠기',
      badge: 'mid_boss',
      reward: zoneGrowth,
      briefing: {
        easy: '강타를 받으면 세 턴 동안 적이 쉽니다. 하트와 공격을 잇고 반격해 보세요.',
        normal:
          '강타 전에 나눠 치거나 하트 세로줄로 근성을 넘으세요. 견디면 세 턴 동안 반격할 수 있어요.',
        hard: '평타 뒤 바로 강타를 준비합니다. 근성을 뚫을지, 경감과 회복으로 공세 창을 열지 정하세요.',
      },
      enemies: [
        {
          name: '파동 감쇠기',
          figure: 'crest',
          attr: 'dark',
          hp: [3440, 10300, 15400],
          hits: [
            [5, 1],
            [13, 1],
            [19, 1],
          ],
          cycle: resonance([23, 65, 96]),
          gimmicks: { normal: [stand], hard: [stand] },
        },
      ],
    },
    {
      id: 'reprise',
      title: '잔광 구간',
      badge: 'rest',
      reward: bonus,
      briefing:
        '같은 암 속성에 익숙한 공격을 다시 써 보세요. 다음 전투에 남길 HP와 스킬 대기를 살펴보세요.',
      enemies: [
        {
          name: '잔광 전령',
          figure: 'reed',
          attr: 'dark',
          hp: [840, 1730, 2480],
          hits: [
            [3, 4],
            [6, 4],
            [9, 4],
          ],
        },
      ],
    },
    {
      id: 'screen',
      title: '차폐 파동',
      reward: bonus,
      briefing: {
        easy: '왼쪽 수호기가 오른쪽을 지켜요. 수호기의 HP가 70% 이하면 장벽이 풀려요.',
        normal:
          '수호기는 첫 턴 큰 타격을 무효로 합니다. 작은 타격으로 HP를 70%까지 깎아 장벽을 풀거나 공격기를 먼저 치세요.',
        hard: '수호기는 최대 두 턴 큰 타격을 무효로 합니다. HP 70%에서 장벽과 무효가 풀려요. 공격기를 먼저 끊어도 됩니다.',
      },
      enemies: [
        {
          name: '수호기',
          figure: 'resonator',
          attr: 'light',
          hp: [840, 3100, 4400],
          hits: [
            [1, 2],
            [6, 2],
            [8, 2],
          ],
          guard: { to: 'b', bonus: [12, 320, 460], turns: [2, 2, 3] },
          shift: { easy: unbind, normal: unbind, hard: unbind },
          gimmicks: {
            normal: [{ kind: 'DAMAGE_VOID', threshold: 2400, remainingTurns: 1 }],
            hard: [{ kind: 'DAMAGE_VOID', threshold: 1950, remainingTurns: 2 }],
          },
        },
        {
          name: '공격기',
          figure: 'crest',
          attr: 'fire',
          hp: [1710, 4300, 6180],
          hits: [
            [5, 3],
            [24, 2],
            [37, 2],
          ],
        },
      ],
    },
    {
      id: 'passage',
      title: '경로의 시험',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '가운데 줄을 따라 공격해 보세요. Space로 드롭을 띄워 중간 색을 남겨도 좋아요.',
        normal:
          '첫 턴 왼쪽 테이프는 잡거나 내려놓을 수 없고 오른쪽 전선은 시간을 깎아요. 가운데로 돌거나 Space로 건너세요.',
        hard: '첫 턴 왼쪽 테이프와 오른쪽 전선을 보세요. 가운데 줄은 열려 있습니다. 부유할 때는 착지할 칸을 먼저 보세요.',
      },
      enemies: [
        {
          name: '진동 차단기',
          figure: 'resonator',
          attr: 'water',
          hp: [1920, 6840, 9550],
          hits: [
            [4, 3],
            [15, 2],
            [22, 2],
          ],
          obstacles: { normal: { initial: passage(false) }, hard: { initial: passage(true) } },
        },
      ],
    },
    {
      id: 'threshold',
      title: '최종 접근정',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '공격과 회복을 이어 보세요. 다음 관문에서는 두 적이 같은 턴에 강타를 준비합니다.',
        normal:
          '위쪽 독을 피하며 평타 뒤 강타에 대비하세요. 다음 관문에서는 강타가 두 번 겹칩니다.',
        hard: '가장자리 독과 첫 턴 빛 흡수를 살펴보세요. 지금 버티는 데 쓸 스킬과 보스전에 남길 스킬을 고르세요.',
      },
      enemies: [
        {
          name: '접근정',
          figure: 'reed',
          attr: 'dark',
          hp: [2350, 7670, 10400],
          hits: [
            [4, 1],
            [10, 1],
            [15, 1],
          ],
          cycle: resonance([17, 44, 69]),
          gimmicks: { hard: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'light', remainingTurns: 1 }] },
          obstacles: {
            normal: {
              initial: [
                { kind: 'poison', coords: [{ row: 0, col: 3 }], remainingTurns: 1, stepDamage: 5 },
              ],
            },
            hard: {
              initial: [
                {
                  kind: 'poison',
                  coords: [
                    { row: 0, col: 3 },
                    { row: 4, col: 1 },
                  ],
                  remainingTurns: 2,
                  stepDamage: 8,
                },
              ],
            },
          },
        },
      ],
    },
    {
      id: 'resonance',
      title: '파동 거신과 공명핵',
      badge: 'boss',
      reward: evolve,
      briefing: {
        easy: '공명핵 HP가 70% 이하면 거신의 장벽이 풀립니다. 두 강타를 버티면 함께 세 턴 쉬어요.',
        normal:
          '공명핵 HP 70% 이하면 거신의 장벽이 풀려요. 두 번째 턴 합동 강타를 끊거나 견디면 세 턴 동안 반격할 수 있어요.',
        hard: '공명핵은 HP 70%에서 근성과 장벽을 잃습니다. 둘째 턴 합동 강타 전 한쪽을 쓰러뜨리거나 지연·경감과 회복을 조합하세요.',
      },
      enemies: [
        {
          name: '공명핵',
          figure: 'resonator',
          attr: 'light',
          hp: [1610, 5240, 7280],
          hits: [
            [2, 1],
            [6, 1],
            [8, 1],
          ],
          cycle: resonance([8, 24, 36]),
          guard: { to: 'b', bonus: [16, 360, 520], turns: [3, 2, 2] },
          gimmicks: { normal: [stand], hard: [stand] },
          shift: { easy: unbind, normal: unbind, hard: unbind },
        },
        {
          name: '파동 거신',
          figure: 'crest',
          attr: 'fire',
          hp: [3150, 9260, 13460],
          hits: [
            [4, 1],
            [10, 1],
            [13, 1],
          ],
          cycle: resonance([21, 56, 80]),
        },
      ],
    },
  ],
};
