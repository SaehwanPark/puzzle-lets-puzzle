import type { AttackCycle } from '../domain/types';
import { bonus, evolve, zoneGrowth, type Actor, type CampaignZone } from './campaign';

// Each actor has its own schedule. The inside car fires first. Both spend
// at least two full turns open together if neither is delayed or defeated.
function beat(
  chargeTurns: number,
  heavyDamage: number,
  openingTurns: number,
  easy = false,
): AttackCycle {
  return { chargeTurns, heavyDamage, openingTurns, heavyLeavesOneHp: easy };
}

const inner: Actor = {
  name: '내궤 중계기',
  attr: 'light',
  figure: 'yoke',
  hp: [1360, 4550, 6330],
  hits: [
    [2, 1],
    [7, 1],
    [11, 1],
  ],
  guard: { to: 'b', bonus: [12, 210, 290], turns: [1, 2, 3] },
  cycle: [beat(3, 8, 4, true), beat(1, 28, 3), beat(1, 43, 3)],
};
const outer: Actor = {
  name: '외궤 중계기',
  attr: 'fire',
  figure: 'lance',
  hp: [2350, 6750, 9400],
  hits: [
    [3, 1],
    [9, 1],
    [13, 1],
  ],
  guard: { to: 'a', bonus: [15, 140, 230], turns: [1, 2, 2] },
  cycle: [beat(4, 16, 3, true), beat(2, 55, 2), beat(2, 78, 2)],
};

// One announced outlet on the right. Preserve the colour by breaking the
// supplier, or let the wheel arrive and borrow its next colour. No new drop.
const outlet = { row: 1, col: 4 };
function feed(intervalMs: number, second = false) {
  return {
    id: 'outlet',
    turnsUntilApply: 1,
    hazard: {
      kind: 'roulette',
      coords: second ? [outlet, { row: 3, col: 4 }] : [outlet],
      intervalMs,
      remainingTurns: 1,
    },
  } as const;
}
const wire = { a: { row: 1, col: 1 }, b: { row: 1, col: 2 } };
const spur = { a: { row: 3, col: 0 }, b: { row: 3, col: 1 } };
const contact = { kind: 'wire', edges: [wire], remainingTurns: 1 } as const;

export const twinOrbit: CampaignZone = {
  zone: { index: 7, name: '쌍궤 회랑', theme: 'orbit', backdrop: 'orbit' },
  scenes: [
    {
      id: 'launch',
      title: '궤도 시동기',
      badge: 'rest',
      reward: bonus,
      briefing: '짧은 길로 공격색을 이어 보세요. 다음 편대에 쓸 스킬을 남겨도 좋습니다.',
      enemies: [
        {
          name: '시동기',
          attr: 'wood',
          figure: 'skiff',
          hp: [1150, 2850, 4450],
          hits: [
            [3, 4],
            [7, 3],
            [10, 3],
          ],
        },
      ],
    },
    {
      id: 'offset',
      title: '엇갈린 포격',
      reward: bonus,
      briefing:
        '왼쪽은 매 턴, 오른쪽은 세 턴마다 칩니다. 이번에 막을 피해와 다음 공격을 함께 보세요.',
      enemies: [
        {
          name: '속사정',
          attr: 'dark',
          figure: 'skiff',
          hp: [550, 1490, 2290],
          hits: [
            [1, 1],
            [6, 1],
            [8, 1],
          ],
        },
        {
          name: '장포정',
          attr: 'fire',
          figure: 'lance',
          hp: [1650, 3510, 4970],
          hits: [
            [5, 3],
            [21, 3],
            [30, 3],
          ],
        },
      ],
    },
    {
      id: 'convoy',
      title: '세 갈래 호위대',
      reward: bonus,
      briefing:
        '직선 넷은 표적과 다른 적 중 맨 왼쪽을, 다섯 이상은 모두를 때립니다. 장벽도 살펴보세요.',
      enemies: [
        {
          name: '선도정',
          attr: 'light',
          figure: 'skiff',
          hp: [460, 1220, 1860],
          hits: [
            [1, 1],
            [5, 1],
            [8, 1],
          ],
        },
        {
          name: '호위정',
          attr: 'water',
          figure: 'yoke',
          hp: [810, 1810, 2690],
          hits: [
            [2, 2],
            [8, 2],
            [12, 2],
          ],
          guard: { to: 'c', bonus: [10, 115, 220], turns: [1, 2, 2] },
        },
        {
          name: '포격정',
          attr: 'wood',
          figure: 'lance',
          hp: [1400, 3090, 4480],
          hits: [
            [4, 3],
            [19, 3],
            [30, 3],
          ],
        },
      ],
    },
    {
      id: 'anchor',
      title: '궤도 요충',
      reward: bonus,
      briefing: {
        easy: '다음 전투에 쓸 회복과 공격을 함께 연습해 보세요.',
        normal:
          '근성으로 HP가 1 남아도 다음 턴에 끝낼 수 있어요. 하트 세로줄로 추가타도 노려 보세요.',
        hard: '하트 세로줄과 공격을 함께 맞추거나, 근성이 풀리도록 두 번에 나눠 치세요.',
      },
      enemies: [
        {
          name: '정지닻',
          attr: 'dark',
          figure: 'yoke',
          hp: [1900, 5320, 8230],
          hits: [
            [4, 3],
            [16, 2],
            [24, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'RESOLVE', minHpRatio: 0.5 }],
            hard: [{ kind: 'RESOLVE', minHpRatio: 0.35 }],
          },
        },
      ],
    },
    {
      id: 'coupling',
      title: '두 중계기의 교차',
      badge: 'mid_boss',
      reward: zoneGrowth,
      briefing:
        '둘이 잠시 서로를 보호합니다. 한쪽을 끊거나 두 강타에 맞춰 회복하세요. 공세 창은 각자 열립니다.',
      enemies: [inner, outer],
    },
    {
      id: 'drift',
      title: '관성 주행',
      badge: 'rest',
      reward: bonus,
      briefing:
        '처음의 짧은 공격을 다시 써 보세요. 편대를 앞두고 대기 중인 스킬과 체력을 비교하세요.',
      enemies: [
        {
          name: '순항정',
          attr: 'wood',
          figure: 'skiff',
          hp: [810, 1720, 2580],
          hits: [
            [3, 4],
            [6, 4],
            [9, 4],
          ],
        },
      ],
    },
    {
      id: 'transfer',
      title: '급전 분기점',
      reward: bonus,
      briefing: {
        easy: '가운데가 오른쪽을 지킵니다. 왼쪽 잔공격과 오른쪽의 큰 공격 중 무엇을 먼저 막을까요?',
        normal:
          '왼쪽을 잡으면 룰렛 예고가 취소됩니다. 남겨서 색을 빌리거나, 가운데 장벽부터 풀어 보세요.',
        hard: '공급정이 남으면 오른쪽에 한 턴 룰렛이 생깁니다. 두 번째 턴의 포격과 장벽을 함께 보세요.',
      },
      enemies: [
        {
          name: '공급정',
          attr: 'light',
          figure: 'skiff',
          hp: [540, 1760, 2650],
          hits: [
            [1, 1],
            [4, 1],
            [6, 1],
          ],
          obstacles: { normal: { warnings: [feed(1200)] }, hard: { warnings: [feed(900)] } },
        },
        {
          name: '차폐정',
          attr: 'water',
          figure: 'yoke',
          hp: [850, 2280, 3570],
          hits: [
            [2, 3],
            [9, 3],
            [14, 3],
          ],
          guard: { to: 'c', bonus: [15, 290, 410], turns: [1, 2, 3] },
        },
        {
          name: '파쇄정',
          attr: 'wood',
          figure: 'lance',
          hp: [1580, 3980, 5630],
          hits: [
            [4, 2],
            [23, 2],
            [36, 2],
          ],
        },
      ],
    },
    {
      id: 'switchyard',
      title: '궤도 차단기',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '짧게 돌아가거나 Space로 건너뛰며 원하는 드롭을 제자리에 남겨 보세요.',
        normal:
          '왼쪽 전선은 우회하거나 부유로 건너세요. 전선이 사라진 뒤 오른쪽에 룰렛이 생깁니다.',
        hard: '전선은 첫 턴 왼쪽 두 곳입니다. 사라지면 오른쪽 두 칸에서 한 턴 색이 바뀝니다.',
      },
      enemies: [
        {
          name: '차단기',
          attr: 'fire',
          figure: 'yoke',
          hp: [2040, 6820, 9800],
          hits: [
            [4, 3],
            [14, 2],
            [22, 2],
          ],
          obstacles: {
            normal: { initial: [contact], warnings: [feed(1200)] },
            hard: { initial: [{ ...contact, edges: [wire, spur] }], warnings: [feed(900, true)] },
          },
        },
      ],
    },
    {
      id: 'lookout',
      title: '멀고 가까운 감시기',
      reward: bonus,
      briefing: '오른쪽만 차지합니다. 강타가 끝나도 왼쪽이 칠 수 있으니 두 시계를 따로 읽으세요.',
      enemies: [
        {
          name: '근접 감시기',
          attr: 'dark',
          figure: 'skiff',
          hp: [690, 1790, 2730],
          hits: [
            [1, 2],
            [6, 2],
            [9, 2],
          ],
        },
        {
          name: '원격 감시기',
          attr: 'fire',
          figure: 'lance',
          hp: [2010, 6940, 10050],
          hits: [
            [4, 1],
            [12, 1],
            [17, 1],
          ],
          cycle: [beat(3, 19, 3, true), beat(2, 54, 3), beat(2, 80, 2)],
        },
      ],
    },
    {
      id: 'conjunction',
      title: '쌍궤의 주기체',
      badge: 'boss',
      reward: evolve,
      briefing: {
        easy: '안쪽은 장벽과 빠른 강타, 바깥쪽은 큰 한 방입니다. 연속 강타를 넘기면 둘 다 쉽니다.',
        normal:
          '내궤의 장벽을 깨거나 외궤의 근성을 먼저 벗기세요. 두 강타가 지나면 함께 쉬는 시간이 있습니다.',
        hard: '외궤는 근성과 큰 한 방, 내궤는 장벽과 빠른 강타입니다. 공세 창이 겹칠 때를 노려 보세요.',
      },
      enemies: [
        {
          name: '내궤 수호기',
          attr: 'water',
          figure: 'yoke',
          hp: [1590, 5200, 7370],
          hits: [
            [3, 1],
            [7, 1],
            [9, 1],
          ],
          guard: { to: 'b', bonus: [18, 325, 460], turns: [1, 2, 3] },
          cycle: [beat(3, 8, 4, true), beat(1, 26, 3), beat(1, 39, 3)],
        },
        {
          name: '외궤 관통기',
          attr: 'wood',
          figure: 'lance',
          hp: [3310, 9300, 13480],
          hits: [
            [4, 1],
            [11, 1],
            [15, 1],
          ],
          gimmicks: {
            normal: [{ kind: 'RESOLVE', minHpRatio: 0.7 }],
            hard: [{ kind: 'RESOLVE', minHpRatio: 0.5 }],
          },
          cycle: [beat(4, 23, 3, true), beat(2, 74, 3), beat(2, 101, 2)],
        },
      ],
    },
  ],
};
