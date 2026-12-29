Slice 2c는 **플레이 가능한 리더 스킬 전투 훅**과 **헤드리스 밸런스 시뮬레이션 하네스**라는 성격이 다른 두 축을 포함합니다. 한 PR에 묶으면 도메인·UI 변경과 시뮬레이션 러너·시나리오 데이터가 섞여 리뷰가 무거워지므로, **`[Gemini 제안]` 2개의 수직 슬라이스(2c-1 → 2c-2)로 분할**해 둘 다 브라우저에서 직접 확인 가능하도록 구성합니다.

---

## 1. Slice 2c 수직 슬라이스 분할 및 순서 `[Gemini 제안]`

| 순서 | 슬라이스 | 브라우저 확인 가능 범위 (E2E) | 제외 범위 |
| --- | --- | --- | --- |
| **1순위** | **Slice 2c-1**<br>

<br>리더 스킬 훅 & 계단식 저점 전투 | 설정 기반 리더 슬롯 해석(`leaderPolicy`), 4종 임시 리더 아키타입(다속성·콤보·모양+콤보가산·회복십자), 패시브 조작시간·계단식 저점 배수·가산 콤보·리더 경감 파이프라인, 좌측 하단 리더 왕관 표시 + 조건/발동 배지 + 리더 전환 테스트 | 헤드리스 일괄 시뮬레이션 러너, 층 등반, 덱 스왑, 3중 택1, React/Svelte·3D 렌더러 |
| **2순위** | **Slice 2c-2**<br>

<br>헤드리스 밸런스 하네스 & 브라우저 리플레이 로드 | Node CLI(`npm run sim:balance`)로 `(리더 × 서브 파티 × 적 프리셋 × 수행 티어)` 전 조합의 소프트락·저점 붕괴·조합 격차 자동 검증 + **실패/취약 시나리오 시드를 브라우저 테스트 바에서 바로 불러와 직접 플레이 검증**하는 최소 로더 | 자동 퍼즐 탐색 AI(MCTS/빔서치), 최종 15층/16기 콘텐츠 수치 확정 |

**분할 근거:** 2c-1에서 리더 평가 계약을 먼저 닫고 브라우저로 배수·가산 콤보·저점 감각을 확인해야, 2c-2 하네스가 안정된 도메인 API(`reduce` / `resolveTurn`)를 호출해 객관적 수치를 뽑을 수 있습니다. 또한 2c-2에 **시나리오 시드 브라우저 로더**를 붙이면, CLI에서 발견한 "가장 약한 조합"을 브라우저에서 즉시 재현해 손맛과 공정성을 눈으로 확인할 수 있습니다.

---

## 2. 리더 스킬 훅 설계 (Slice 2c-1) `[Gemini 제안]`

### 2-1. 리더 슬롯 미정 상태의 격리 전략 (`LeaderSlotPolicy`)

리더 슬롯 유무와 위치가 미정이므로, 도메인이 특정 슬롯에 종속되지 않도록 `provisional.ts`의 정책 타입으로 분리합니다.

```ts
// src/domain/types.ts 추가
export type LeaderSlotPolicy =
  | { readonly kind: 'FIXED_SLOT'; readonly slotIndex: number } // 맨 왼쪽 등 고정
  | { readonly kind: 'SELECTABLE_SLOT' }                        // IDLE에서 지정 가능
  | { readonly kind: 'NONE' };                                  // 리더 없음 비교 기준선

```

* **`[Gemini 제안]` 임시 기본값:** `{ kind: 'SELECTABLE_SLOT' }` + 초기 `leaderSlotIndex: 0`.
* Slice 3 덱 스왑 UI 없이도 `IDLE` 상태에서 좌측 하단 4장 카드 중 하나를 클릭해 리더를 바꿔가며 4종 아키타입을 바로 테스트할 수 있습니다. 추후 사용자가 "맨 왼쪽 고정"이나 "리더 없음"을 결정하면 설정 1줄만 바꾸면 됩니다.


* **신규 의도:** `ControlIntent`에 `{ readonly type: 'SELECT_LEADER_SLOT'; readonly slotIndex: number }` 추가(`IDLE` 페이즈 & `SELECTABLE_SLOT` 정책일 때만 허용).

### 2-2. 순수 함수형 리더 모델 (`src/domain/leader.ts` 신규)

임의 콜백 대신 직렬화·테스트가 쉬운 **선언적 ADT + 계단식 티어(Soft Floor)** 구조로 설계합니다.

```ts
export type LeaderCondition =
  | { readonly kind: 'MIN_COLORS'; readonly count: number; readonly includeHeal: boolean }
  | { readonly kind: 'MIN_COMBOS'; readonly count: number }
  | { readonly kind: 'ANY_SHAPE'; readonly shapes: readonly ShapeTag[]; readonly minClusterSize?: number }
  | { readonly kind: 'HEAL_MATCH'; readonly minHealCount: number; readonly requireCross: boolean };

export interface LeaderTier {
  readonly tier: 'full' | 'floor';
  readonly condition: LeaderCondition;
  readonly atkMultiplier: number;
  readonly damageReductionRate: number;
  readonly bonusCombos: number;
  readonly skillUsedBonusMultiplier?: number; // 이동/턴 중 스킬 사용 시 추가 배수
}

export interface LeaderSkillDef {
  readonly id: string;
  readonly name: string;
  readonly summary: string;
  readonly bonusMoveTimeMs: number;
  readonly tiers: readonly LeaderTier[]; // 높은 조건(full) -> 완충 조건(floor) 순 평가
}

export interface LeaderEvaluation {
  readonly leaderUnitId: string | null;
  readonly triggeredTier: 'full' | 'floor' | 'none';
  readonly atkMultiplier: number;
  readonly matchingAttrBonusRate: number; // 리더 주속성 일치 유닛 추가 보너스(임시 +20%)
  readonly damageReductionRate: number;
  readonly bonusCombos: number;
}

```

**불합리한 약함 방지 규칙 (도메인 내장):**

1. **파티 전원 배수 적용:** `atkMultiplier`는 속성과 무관하게 4기 전체에 적용하고, 리더 주속성 일치 유닛만 `matchingAttrBonusRate`(임시 `0.2`)를 얹어 비일치 카운터 서브가 무력화되는 현상을 막습니다.
2. **계단식 저점 보장 (`floor` 티어 필수):** 모든 임시 리더는 `full` 아래 완충 `floor` 티어를 둡니다.
* *임시 4아키타입 예시 (`provisional.ts`):*
* **다속성(Q):** 4색+ `3.5x` / 3색(회복 포함) `2.2x` + 스킬 사용 턴 `×1.2`
* **콤보(W):** 조작시간 `+1500ms`, 7콤+ `4.0x + 20% 경감` / 4콤+ `2.2x`
* **모양(E):** 가로 1줄 또는 3×3 `4.0x + 콤보 +2` / 아무 색 4개+ 연결 `2.2x`
* **회복(R):** 회복 십자 `4.5x + 40% 경감` / 회복 3개+ `2.2x + 20% 경감`





### 2-3. 기존 파이프라인 통합 지점

* **`src/domain/turn.ts`:** `MOVING` 진입 시 `baseTurnDurationMs + leaderPassive.bonusMoveTimeMs`로 `remainingMs` 초기화.
* **`src/domain/resolution.ts` (기존 6단계에 `[1.5]` 삽입):**
1. `[1]` 클러스터·모양 추출 (`baseCombos`).
2. **`[1.5]` `evaluateLeaderTurn(activeLeader, clusters, usedSkillThisTurn, config)` 실행** → `LEADER_EVALUATED` 이벤트 발행.
3. **`effectiveCombos = baseCombos + leaderEval.bonusCombos`** 산출. 이 값을 Step `[3]` 콤보 배수와 Step `[5]` `COMBO_ABSORB` 판정에 **동일하게** 적용합니다(횡강 리더가 콤보 흡수에 막히지 않는 핵심 훅).
4. `[3]` 각 유닛 공격 패킷에 `leaderEval.atkMultiplier * (attrMatch ? 1 + matchingAttrBonusRate : 1)` 반영.
5. `[4]` `leaderEval.damageReductionRate > 0`이면 리더 경감을 적용. 기존 방어막(`R`, `L자`)과의 합산은 `config.shieldStackMode` (`'multiplicative' | 'max'`, 임시 기본값 `'multiplicative'`)로 격리.


* **UI 표시 (좌측 하단 유지, 최소 DOM + Canvas 2D):**
* 활성 리더 카드 좌상단에 작은 왕관 마크 + 호버 시 1줄 조건 요약(`full / floor`).
* `RESOLVING` 시 카드 상단에 리더 발동 배지(`리더 ×3.5` / `저점 ×2.2` / `+2C`)를 카운트업과 함께 표시해 왜 이 대미지가 나왔는지 즉시 읽히게 함.



---

## 3. 헤드리스 밸런스 시뮬레이션 설계 (Slice 2c-2) `[Gemini 제안]`

퍼즐 탐색 AI를 만들지 않고, **`src/domain/` 순수 함수를 직접 구동하는 결정론적 시나리오 매트릭스 하네스**로 구현합니다(`src/sim/` 폴더, `npm run sim:balance`).

### 3-1. 범위와 입력 구조

1. **조합 축 (`Combinations`):**
* 임시 리더 4아키타입 + 리더 없음(`NONE` 기준선)
* 파티 프리셋: `기본 4인` / `지연·방해정지 프리셋` / **의도적 비시너지·비카운터 최악 편성**(흡수무효·지연 없음 + 리더와 속성 불일치 다수)


2. **적 & 방해 축 (`Encounters`):**
* Slice 2a/2b 전체 적 프리셋(콤보 흡수, 대미지 무효, 속성 흡수+근성, 잠금+초암흑, 구름+독, 테이프+고압선, 복합).


3. **수행 프로파일 축 (`Execution Profiles` — 고정 시드 보드 + `ControlIntent[]` 스크립트 팩):**
* **`FLOOR` (저점/실수):** 4~5콤보, 핵심 모양 1칸 미달(회복 십자 대신 3개, 3×3 미완성), 방해 1회 피격.
* **`BASELINE` (표준):** 6~7콤보, 일반 모양 1개(2Way/L자/횡강), Space 부유 1회 활용.
* **`SKILLED` (적극 파훼):** 7~8콤보 + 대응 공용 모양(3×3·세로 회복·십자) + 이동 중 실시간 스킬 연계.
* *실행 방식:* 각 턴에서 실제 `reduce(state, intent, config)`를 호출해 이동·부유·회전·스킬·해결·적 행동까지 100% 프로덕션 코드를 통과시킵니다(최대 턴 상한 `maxTurns`, 임시 `15`).



### 3-2. 측정 항목 & 통과 기준 (“불합리하게 약하지 않음”의 정량 검증)

| 검증 목표 | 측정 항목 | `[Gemini 제안]` 임시 통과 기준 (`balanceThresholds`) |
| --- | --- | --- |
| **소프트락 원천 차단** | `softLockCount`: `BASELINE` 또는 `SKILLED`에서 `maxTurns` 내 처치 불가(또는 순피해 ≤ 0 루프) 건수 | **`0건`** (비카운터 최악 편성 포함 100% 처치 가능) |
| **조합 간 격차 상한** | 동일 적·동일 수행 티어 내 `TTK Spread = maxTTK / minTTK` 및 `DPS Spread = maxDPS / minDPS` | `TTK Spread ≤ 2.0`, `DPS Spread ≤ 2.5` |
| **저점 붕괴 방지** | `FLOOR` 수행 시 리더 배수가 `1.0x`(완전 무효)로 추락하는 비율 및 `earlyDeathCount`(2턴 내 즉사) | 추락률 **`0%`**, 최소 저점 배수 **`≥ 1.8x`**, 2턴 내 즉사 **`0건`** |
| **특정 아키타입 독주 방지** | 단일 리더가 모든 적 프리셋에서 1위이면서 평균 TTK가 2위 대비 35% 이상 빠른지 여부 | 독주 경고 0건 (유닛/리더별 유리한 적이 분산됨) |

* **브라우저 연결(2c-2 E2E 확인):** CLI 실행 시 가장 느렸던(또는 실패한) 상위 3개 조합의 `{ scenarioId, seed, leaderSlotIndex, partyPreset, enemyPreset }` JSON을 출력하고, 브라우저 상단 임시 테스트 바에 **`취약 조합 로드`** 드롭다운을 두어 해당 상태를 그대로 열어 직접 플레이해 볼 수 있게 합니다.

---

## 4. 남아 있는 두 문제에 대한 아키텍트 의견 `[Gemini 제안]`

두 항목 모두 사용자 결정이 아니며, 아래와 같이 **설계 부채의 파급력**에 따라 처리를 나누는 것을 권장합니다.

### 문제 ①: 1턴 방어막이 적 비공격 턴에 사라지는 문제 (`R` 스킬, `L자`)

* **권장: Slice 2c-1에서 `config.shieldExpiryPolicy`로 명시적 옵션화해 처리.**
* **근거:** 2c-1에서 리더 경감이 추가되고 2c-2에서 생존성 시뮬레이션을 돌릴 때, 적이 2턴마다 공격하는데 1턴 방어막이 비공격 턴에 무의미하게 증발하면 L자·회복 리더의 실제 생존 가치가 반토막 나고 시뮬레이션 지표가 왜곡됩니다.
* **제안 구현:** `shieldExpiryPolicy: 'until_enemy_attack' | 'per_turn'`으로 격리.
* **`'until_enemy_attack'` (`[Gemini 제안]` 2c 임시 기본값):** 남은 턴이 `1`인 단기 방어막은 적이 실제로 공격할 때 차감·소멸(다음 1회 피격 보장). 다턴 방어막(`≥ 2`)은 기존대로 턴 차감.
* **`'per_turn'`:** 기존 2a 동작(퍼드 원작식). 이쪽을 택하면 적 턴 카운터가 1일 때만 방어막 효율이 나는 타이밍 게임성이 커집니다.



### 문제 ②: `IDLE`에서 `R` 회복 변환을 써도 타이머가 시작되지 않는 문제

* **권장: Slice 2c에서는 동작을 바꾸지 않고 현행 유지하되, 명시적 설정 플래그(`idleSkillStartsTimer: false`)로만 고정.**
* **근거:** 퍼드에서 드롭을 잡기 전에 변환 스킬을 써서 보드를 세팅하고 천천히 경로를 읽는 것은 핵심 전략 루프의 일부이며, 턴 단위 쿨타임 때문에 반복 악용도 불가능합니다. 지금 성급히 막으면 퍼드 특유의 사전 설계 재미를 해칠 위험이 크므로, Slice 3 실제 등반 플레이테스트 이후 최종 확정하는 편이 안전합니다.

*(참고: PR #4 체크리스트 미체크 상태는 런타임 코드와 무관한 문서 기록 이슈이므로 2c 범위에 섞지 않습니다.)*

---

## 5. 핵심 계약 테스트, 임시 설정값, 사용자 확인 항목

### 5-1. 최소 계약 테스트 (`Vitest`, 순수 도메인)

1. **`leader.test.ts` (2c-1):**
* `leaderPolicy` 3종(`NONE`, `FIXED_SLOT`, `SELECTABLE_SLOT`)에 따른 활성 리더 해석 및 `SELECT_LEADER_SLOT` 가드 계약.
* 계단식 저점 보장 계약(`full` 미달 시 `floor` 발동, 파티 전원 기본 배수 + 주속성 일치 추가 보너스).
* `bonusCombos`가 대미지 배수와 `COMBO_ABSORB` 판정에 동시에 적용되는 계약.
* 리더 `bonusMoveTimeMs`가 `MOVING` 진입 시 `remainingMs`에 합산되는 계약.
* `shieldExpiryPolicy` (`until_enemy_attack` vs `per_turn`) 및 `shieldStackMode` 계약.


2. **`balance-harness.test.ts` (2c-2):**
* 결정론 계약: 동일 시드·시나리오 재실행 시 완전히 동일한 측정 결과 산출.
* 검출기 음수 계약(Negative Contract): 의도적으로 영구 흡수 또는 과도한 HP를 주입한 가짜 적에서 하네스가 반드시 `softLock` 실패를 보고하는지 검증(하네스 거짓 통과 방지).



### 5-2. `src/config/provisional.ts` 격리 임시값

* `leaderPolicy: { kind: 'SELECTABLE_SLOT' }` (초기 `0`)
* `leaderMatchingAttrBonusRate: 0.2`
* `provisionalLeaders`: 4종 임시 리더 티어·배수·경감·가산 콤보 수치
* `shieldStackMode: 'multiplicative'`, `shieldExpiryPolicy: 'until_enemy_attack'`
* `idleSkillStartsTimer: false`
* `balanceThresholds`: `{ maxTurns: 15, maxTtkSpreadRatio: 2.0, maxDpsSpreadRatio: 2.5, minFloorMultiplier: 1.8 }`

### 5-3. 사용자 확인이 필요한 결정 (하드 블로커 없음)

2c-1/2c-2는 아래 임시 기본값으로 바로 착수할 수 있으며, **Slice 3(층 등반·덱 스왑) 진입 전 Gate A에서 최종 확정**하면 됩니다.

| 결정 항목 | `[Gemini 제안]` 2c 임시 기본값 | 선택지 / 확인 포인트 |
| --- | --- | --- |
| **1. 리더 슬롯 규칙** | `SELECTABLE_SLOT` (초기 슬롯 0) | 맨 왼쪽(`Q`) 고정 vs 자유 지정 vs 리더 스킬 없이 파티 패시브화 |
| **2. 1턴 방어막 수명** | `until_enemy_attack` (다음 적 공격 1회 방어) | 비공격 턴에도 1턴 경과 시 소멸(`per_turn`, 퍼드 원작식) 유지 여부 |
| **3. IDLE 스킬 타이머 시작** | `false` (현행 유지: 사전 보드 세팅 허용) | 보드가 바뀌는 스킬이면 IDLE에서도 즉시 타이머 시작(`true`) 여부 |
| **4. 밸런스 격차 기준** | `TTK ≤ 2.0x`, `DPS ≤ 2.5x`, `저점 ≥ 1.8x` | 체감 난이도와 허용 격차 폭이 의도와 맞는지 |

---

## 6. Slice 2c 시각 가이드 및 애셋 시트 필요 여부

**Slice 2c에서는 신규 시각 가이드나 애셋 시트가 필요하지 않습니다.**

* 2c는 여전히 임시 Canvas 2D + 최소 DOM 단계이며, 렌더러(Three.js 2.5D vs PixiJS 2D)와 UI 프레임워크(React vs Svelte) 결정이 Gate A/B 이후로 미뤄져 있습니다.
* 2c-1에서 늘어나는 시각 요소는 좌측 하단 리더 카드의 **왕관 심볼(기본 도형/텍스트)**, `RESOLVING` 시 **리더 배수·가산 콤보 배지**, 상단 테스트 바의 **시나리오 로더 드롭다운** 정도이므로 기존 프리미티브로 충분합니다.
* 아트 바이블과 애셋 시트는 **Gate B(렌더러 확정) 직전 비주얼 스파이크 및 Slice 4 진입 시점**에 작성하는 것이 재작업을 막는 최적 시점입니다.