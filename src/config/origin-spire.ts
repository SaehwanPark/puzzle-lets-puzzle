import type { AttackCycle, EnemyGimmick, EnemyPhaseTransition, HazardSpec } from '../domain/types';
import { bonus, pulse, zoneGrowth, type CampaignZone } from './campaign';

const resolveAt = 0.6;
const stand = { kind: 'RESOLVE', minHpRatio: resolveAt } as const;
const unfold = {
  id: 'unfold',
  hpRatioThreshold: resolveAt,
  attrChange: 'dark',
  gimmicksReplace: [],
} as const;
const sever = {
  id: 'sever',
  hpRatioThreshold: 0.7,
  attrChange: 'fire',
  gimmicksReplace: [],
  releaseGuard: true,
} as const;

function readTwo(turns: number): readonly EnemyGimmick[] {
  return [{ kind: 'COMBO_ABSORB', threshold: 1, remainingTurns: turns }];
}

// The old shield is removed even if it has time left. No simultaneous gates.
function refract(turns: number): EnemyPhaseTransition {
  return {
    id: 'refract',
    hpRatioThreshold: 0.75,
    attrChange: 'wood',
    gimmicksReplace: turns
      ? [{ kind: 'ATTRIBUTE_ABSORB', attr: 'wood', remainingTurns: turns }]
      : [],
  };
}

// The same lane returns on the summit. Row 2 is open on both boards.
const tape: HazardSpec = { kind: 'tape', coords: [{ row: 1, col: 4 }], remainingTurns: 1 };
const wire: HazardSpec = {
  kind: 'wire',
  edges: [{ a: { row: 3, col: 0 }, b: { row: 3, col: 1 } }],
  remainingTurns: 1,
};
const lane = {
  normal: { initial: [tape] },
  hard: { initial: [tape, wire] },
};

function salvo(
  damage: readonly [number, number, number],
): readonly [AttackCycle, AttackCycle, AttackCycle] {
  const [easy, normal, hard] = pulse(damage);
  return [
    easy,
    { ...normal, chargeTurns: 1, openingTurns: 3 },
    { ...hard, chargeTurns: 1, openingTurns: 3 },
  ];
}

const vaultCycle = pulse([18, 53, 82]);

// v0.31 challenges keep the original warning and clock together.
export const originSpire = (normalCharge: 1 | 2): CampaignZone => ({
  zone: { index: 10, name: '근원의 첨탑', theme: 'origin', backdrop: 'origin' },
  scenes: [
    {
      id: 'threshold-wind',
      title: '입구 전령',
      badge: 'rest',
      reward: bonus,
      briefing: '잠깐 숨을 고르세요. 짧은 공격으로 길을 열고 다음 세 적에 쓸 스킬을 살펴보세요.',
      enemies: [
        {
          name: '입구 전령',
          figure: 'pinion',
          attr: 'wood',
          hp: [920, 2100, 2750],
          hits: [
            [3, 4],
            [7, 4],
            [10, 3],
          ],
        },
      ],
    },
    {
      id: 'watch',
      title: '세 문지기',
      reward: bonus,
      briefing:
        '오른쪽이 크게 칩니다. 셋으로 집중할지, 직선 넷으로 왼쪽까지 칠지, 다섯으로 모두 칠지 고르세요.',
      enemies: [
        {
          name: '앞날개',
          figure: 'pinion',
          attr: 'light',
          hp: [520, 1680, 2310],
          hits: [
            [2, 2],
            [8, 1],
            [10, 1],
          ],
        },
        {
          name: '중심추',
          figure: 'plumb',
          attr: 'fire',
          hp: [860, 2160, 3240],
          hits: [
            [3, 3],
            [11, 3],
            [17, 3],
          ],
        },
        {
          name: '망루',
          figure: 'portal',
          attr: 'dark',
          hp: [1250, 3410, 4950],
          hits: [
            [5, 3],
            [27, 2],
            [39, 2],
          ],
        },
      ],
    },
    {
      id: 'refraction-gate',
      title: '문턱의 프리즘',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '물이 목으로 바뀌면 약점도 목에서 불로 바뀝니다.',
        normal:
          '첫 턴 큰 타격은 막힙니다. 작게 치거나 3×3으로 뚫으세요. 목으로 바뀐 뒤 한 턴은 목 공격을 흡수합니다.',
        hard: '큰 타격 무효는 최대 두 턴입니다. HP 75% 이하가 되면 무효가 풀리고 목만 두 턴 흡수합니다.',
      },
      enemies: [
        {
          name: '굴절추',
          figure: 'plumb',
          attr: 'water',
          hp: [2070, 6950, 9830],
          hits: [
            [4, 3],
            [15, 2],
            [25, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'DAMAGE_VOID', threshold: 2450, remainingTurns: 1 }],
            hard: [{ kind: 'DAMAGE_VOID', threshold: 2100, remainingTurns: 2 }],
          },
          shift: { easy: refract(0), normal: refract(1), hard: refract(2) },
        },
      ],
    },
    {
      id: 'crosswind',
      title: '조작 시험기',
      reward: bonus,
      briefing: {
        easy: '같은 색을 두 묶음으로 나눠 보세요. 남기고 싶은 색은 부유로 건널 수 있어요.',
        normal: '파동 관문의 길이 좌우로 바뀌었습니다. 첫 턴 오른쪽 테이프와 왼쪽 전선을 살피세요.',
        hard: '오른쪽 테이프와 왼쪽 전선은 첫 턴만 남아요. 가운데로 돌거나 부유로 건너세요.',
      },
      enemies: [
        {
          name: '회전익',
          figure: 'pinion',
          attr: 'fire',
          hp: [1670, 5700, 8050],
          hits: [
            [4, 4],
            [14, 2],
            [20, 2],
          ],
          obstacles: { normal: { initial: [tape, wire] }, hard: { initial: [tape, wire] } },
        },
      ],
    },
    {
      id: 'spire-warden',
      title: '근원 수호자',
      badge: 'mid_boss',
      reward: zoneGrowth,
      briefing: {
        easy: '약점을 따라 하트와 공격을 이으세요. 이기면 마지막으로 이번 도전의 공격력을 높일 수 있어요.',
        normal:
          '평타 뒤 바로 강타가 옵니다. 근성을 풀어 끊거나, 하트와 경감으로 버티면 세 턴 동안 반격할 수 있어요.',
        hard: '하트 세로줄을 곁들이거나 근성을 나눠 넘으세요. 지연이나 경감으로 강타에 대비해도 좋습니다.',
      },
      enemies: [
        {
          name: '근원 수호자',
          figure: 'portal',
          attr: 'light',
          hp: [3420, 10300, 14750],
          hits: [
            [5, 1],
            [14, 1],
            [19, 1],
          ],
          cycle: salvo([26, 68, 99]),
          gimmicks: { normal: [stand], hard: [stand] },
          shift: { easy: unfold, normal: unfold, hard: unfold },
        },
      ],
    },
    {
      id: 'still-air',
      title: '침묵 회랑',
      badge: 'rest',
      reward: bonus,
      briefing:
        '수호자가 돌아선 뒤와 같은 암 속성입니다. 한 묶음으로 끝낼지 하트를 챙길지 고르세요.',
      enemies: [
        {
          name: '고요한 날개',
          figure: 'pinion',
          attr: 'dark',
          hp: [820, 1610, 2190],
          hits: [
            [3, 5],
            [6, 4],
            [8, 4],
          ],
        },
      ],
    },
    {
      id: 'twin-leaves',
      title: '선택의 문',
      reward: bonus,
      briefing: {
        easy: '오른쪽이 가운데를 지켜요. 목 속성의 오른쪽부터 칠지 다섯으로 나눠 칠지 정해 보세요.',
        normal:
          '가운데는 첫 턴 불을 흡수합니다. 오른쪽의 장벽을 먼저 풀거나 다른 색으로 가운데를 끊으세요.',
        hard: '가운데는 첫 턴 불 흡수, 오른쪽은 첫 턴 두 묶음부터 통합니다. 표적과 묶음 크기를 함께 고르세요.',
      },
      enemies: [
        {
          name: '경계익',
          figure: 'pinion',
          attr: 'water',
          hp: [490, 1320, 1780],
          hits: [
            [1, 2],
            [6, 1],
            [9, 1],
          ],
        },
        {
          name: '파쇄문',
          figure: 'portal',
          attr: 'dark',
          hp: [1580, 4460, 6280],
          hits: [
            [5, 3],
            [25, 2],
            [37, 2],
          ],
          gimmicks: {
            normal: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 1 }],
            hard: [{ kind: 'ATTRIBUTE_ABSORB', attr: 'fire', remainingTurns: 1 }],
          },
        },
        {
          name: '결속추',
          figure: 'plumb',
          attr: 'wood',
          hp: [790, 3150, 4700],
          hits: [
            [2, 3],
            [9, 3],
            [13, 3],
          ],
          guard: { to: 'b', bonus: [12, 330, 460], turns: [2, 2, 3] },
          gimmicks: { hard: readTwo(1) },
          shift: { easy: sever, normal: sever, hard: sever },
        },
      ],
    },
    {
      id: 'last-vault',
      title: '마지막 장벽',
      badge: 'elite',
      reward: bonus,
      briefing: {
        easy: '강타 뒤 세 턴을 활용하세요. 하트와 공격색을 따로 맞춰 봐요.',
        normal:
          normalCharge === 1
            ? '첫 턴은 두 묶음부터 통합니다. 평타 바로 다음 턴에 강타가 옵니다. 격파하거나 회복·경감으로 버티세요.'
            : '첫 턴은 두 묶음부터 통합니다. 평타 뒤 두 턴 안에 끝내거나 강타 전에 회복하세요.',
        hard: '처음 두 턴은 세 묶음부터 통합니다. 공격에 하트를 보태거나 흡수와 강타를 따로 넘기세요.',
      },
      enemies: [
        {
          name: '닫힌 천문',
          figure: 'portal',
          attr: 'fire',
          hp: [2590, 7380, 10200],
          hits: [
            [4, 1],
            [11, 1],
            [16, 1],
          ],
          cycle: [vaultCycle[0], { ...vaultCycle[1], chargeTurns: normalCharge }, vaultCycle[2]],
          gimmicks: {
            normal: readTwo(1),
            hard: [{ kind: 'COMBO_ABSORB', threshold: 2, remainingTurns: 2 }],
          },
        },
      ],
    },
    {
      id: 'skyline',
      title: '마지막 여백',
      badge: 'rest',
      reward: bonus,
      briefing:
        '다음은 두 적의 결전입니다. 체력과 남은 대기를 비교하고 마지막 정찰에서 편성을 확인하세요.',
      enemies: [
        {
          name: '새벽 전령',
          figure: 'pinion',
          attr: 'wood',
          hp: [860, 1520, 2110],
          hits: [
            [2, 5],
            [5, 5],
            [7, 4],
          ],
        },
      ],
    },
    {
      id: 'first-light',
      title: '근원 최종체',
      badge: 'boss',
      // All ten campaign evolutions have already been offered. Defeating the pair ends the run.
      reward: { kind: 'none' },
      briefing: {
        easy: '두 적을 쓰러뜨리면 완주입니다. 오른쪽 결속추가 장벽을 줍니다. 두 강타 뒤에는 세 턴 동안 반격하세요.',
        normal:
          '오른쪽은 첫 턴 두 묶음부터 통하고 HP 70%에서 장벽이 풀려요. 둘째 턴 강타를 끊거나 하트로 버티세요.',
        hard: '오른쪽은 두 턴 동안 두 묶음부터 통합니다. 둘째 턴 강타 전에 한쪽을 끊거나 지연·경감과 회복을 조합하세요.',
      },
      enemies: [
        {
          name: '근원 최종체',
          figure: 'zenith',
          attr: 'light',
          hp: [4210, 10300, 13800],
          hits: [
            [4, 1],
            [13, 1],
            [17, 1],
          ],
          cycle: salvo([22, 76, 90]),
          gimmicks: { normal: [stand], hard: [stand] },
          shift: { easy: unfold, normal: unfold, hard: unfold },
        },
        {
          name: '결속추',
          figure: 'plumb',
          attr: 'wood',
          hp: [1660, 3300, 6500],
          hits: [
            [2, 1],
            [7, 1],
            [9, 1],
          ],
          guard: { to: 'a', bonus: [16, 420, 530], turns: [2, 3, 3] },
          cycle: salvo([12, 28, 40]),
          gimmicks: { normal: readTwo(1), hard: readTwo(2) },
          shift: { easy: sever, normal: sever, hard: sever },
          obstacles: lane,
        },
      ],
    },
  ],
});
