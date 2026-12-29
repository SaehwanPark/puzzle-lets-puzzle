Slice 2 전체(속성·모양·실시간 지속 스킬·전투 기믹·보드 물리 방해·리더 스킬·밸런스 하네스)를 한 PR에 넣으면 도메인 변경과 캔버스 연출이 과도하게 얽혀 리뷰가 어려워집니다. **`[Gemini 제안]` Slice 2를 3개의 수직 슬라이스(2a → 2b → 2c)로 분할**하고, 각 단계가 브라우저에서 끝단까지 플레이 가능하도록 구성합니다.

---

## 1. Slice 2 수직 슬라이스 분할 및 순서 `[Gemini 제안]`

| 순서 | 슬라이스 | 핵심 범위 (브라우저 E2E 플레이 가능) | 제외 범위 |
| --- | --- | --- | --- |
| **1순위** | **Slice 2a**<br>전투 규칙 · 실시간 지속 스킬 · 전투 기믹 코어 | 5속성+상성, 임시 4유닛(주/부속성), 6종 모양 판정, 이동 중 지속 스킬(`붓질`·`슬로우` 등), 전투형 적 기믹 4종(콤보 흡수·대미지 무효·속성 흡수·근성), 좌측 하단 카드 대미지 카운트업, 적 기믹 뱃지·예고·프리셋 전환 바 | 보드 물리 방해(잠금·테이프·구름·독·레이저), 리더 스킬, 다수 적, 헤드리스 밸런스 하네스 |
| **2순위** | **Slice 2b**<br>보드 공간 방해 기믹 & 양손 조작 파훼 | 보드 셀/경계 방해(잠금·테이프/고압선·구름/암흑·독 경로), 양손 파훼(`Space` 점프·우클릭 회전 파쇄·L자 잠금해제·십자 암흑정화), 보드 위 예고 장판 렌더링, 적 지연/방해정지 스킬 | 리더 스킬, 덱 스왑, 층 등반 |
| **3순위** | **Slice 2c**<br>리더 훅 & 헤드리스 계약 밸런스 하네스 | 리더 스킬 평가 파이프라인(슬롯 위치는 설정값으로 미정 유지), 계단식 저점 배수 검증, Node.js 헤드리스 조합 시뮬레이션 하네스(소프트락·저점 붕괴 자동 검출) | UI 프레임워크, 3D 렌더러, 런 메타 루프(Slice 3) |

**분할 근거:** 2a에서 **전투 수학·모양 판정·지속 버프·해결 파이프라인·카드 카운트업**이라는 뼈대를 먼저 고정하면, 2b의 보드 방해 기믹은 이미 판정된 `ShapeTag`와 `MOVING` 훅에 끼워 넣기만 하면 되고, 2c의 하네스는 2a+2b의 순수 리듀서를 그대로 호출해 검증할 수 있습니다.

---

## 2. Slice 2a 구현 명세 (코딩 에이전트 착수용)

### 2-1. 포함 / 제외 범위

* **포함:**
* 5속성(`fire`, `water`, `wood`, `light`, `dark`) 상성 및 임시 4인 파티(주/부속성 + 각 1개 실시간 액티브 스킬).
* 6종 모양 판정(`two_way`, `row`, `l_shape`, `cross`, `square_3x3`, `vertical_heal`).
* *2a에서의 효과:* `two_way`(배수 + 방어 관통), `row`(해당 속성 파티 화력 증폭), `l_shape`(방어막 부여), `cross`(강한 단타 배수), `square_3x3`(대미지 무효 관통), `vertical_heal`(근성 돌파 고정 추가타). *(잠금 해제·암흑 정화·2체 타격은 2b/이후 훅으로 예약)*


* 이동 중 지속되는 실시간 스킬 메커니즘(`ActiveBuff`: 예 — 궤적 속성 덧칠 `BRUSH_PAINT`, 타이머 감속 `TIME_SCALE`, 흡수 무효 `BYPASS_ABSORB`, 턴 방어막 `SHIELD`).
* 전투형 적 기믹 4종(`COMBO_ABSORB`, `DAMAGE_VOID`, `ATTRIBUTE_ABSORB`, `RESOLVE`) + 테스트용 적 프리셋 4종 전환기(최소 DOM 바).
* 좌측 하단 파티 카드 대미지 카운트업 연출, 우측 보드 모양 완성 이펙트, 적 기믹 뱃지·호버 툴팁·만화 말풍선 리액션.


* **제외:** 보드 위 물리 방해 기믹, 리더 스킬, 덱 교체·층 진행·3중 택1, React/Svelte·Three.js/PixiJS 도입.

### 2-2. 기존 도메인 확장 (`src/domain/`)

기존 모듈 구조를 유지하며 작은 순수 파일 3개(`attributes.ts`, `shapes.ts`, `resolution.ts`)를 추가하고, `types.ts`·`skills.ts`·`turn.ts`·`reducer.ts`를 확장합니다.

```ts
// src/domain/types.ts 확장안 (기존 OrbColor는 Attribute | 'heal'로 분리)
export type Attribute = 'fire' | 'water' | 'wood' | 'light' | 'dark';
export type OrbColor = Attribute | 'heal';

export type ShapeTag =
  | 'two_way'
  | 'row'
  | 'l_shape'
  | 'cross'
  | 'square_3x3'
  | 'vertical_heal';

export interface PartyUnit {
  readonly id: string;
  readonly name: string;
  readonly mainAttr: Attribute;
  readonly subAttr: Attribute | null;
  readonly baseAtk: number;
  readonly baseRcv: number;
  readonly skill: UnitSkillDef;
}

// 이동 중/턴 중 지속되는 실시간 효과 [Gemini 제안]
export type ActiveBuff =
  | { readonly kind: 'BRUSH_PAINT'; readonly targetColor: OrbColor; readonly remainingMs: number }
  | { readonly kind: 'TIME_SCALE'; readonly factor: number; readonly remainingMs: number }
  | { readonly kind: 'BYPASS_ABSORB'; readonly remainingTurns: number }
  | { readonly kind: 'ATK_MULTIPLIER'; readonly factor: number; readonly remainingTurns: number }
  | { readonly kind: 'SHIELD'; readonly reductionRate: number; readonly remainingTurns: number };

// 전투형 적 기믹 (모든 흡수 기믹은 영구 소프트락 방지를 위해 remainingTurns 보유) [Gemini 제안]
export type EnemyGimmick =
  | { readonly kind: 'COMBO_ABSORB'; readonly threshold: number; readonly remainingTurns: number }
  | { readonly kind: 'DAMAGE_VOID'; readonly threshold: number; readonly remainingTurns: number | null }
  | { readonly kind: 'ATTRIBUTE_ABSORB'; readonly attr: Attribute; readonly remainingTurns: number }
  | { readonly kind: 'RESOLVE'; readonly minHpRatio: number };

export interface MatchedCluster {
  readonly color: OrbColor;
  readonly cells: readonly GridCoord[];
  readonly shapes: readonly ShapeTag[];
}

export interface AttackPacket {
  readonly unitId: string;
  readonly slotIndex: number;
  readonly isSub: boolean;
  readonly attr: Attribute;
  readonly rawDamage: number;
  readonly finalDamage: number;
  readonly piercedVoid: boolean;
  readonly defensePierceRate: number;
  readonly targetMode: 'single' | 'two_way' | 'all'; // 다수 적 확장 예약
  readonly outcome: 'hit' | 'voided' | 'absorbed';
}

```

**리듀서 (`reduce(state, intent, config)`) 확장 포인트:**

1. **`TICK(dtMs)`:** `MOVING` 중 `ActiveBuff`의 `remainingMs`는 실제 `dtMs`만큼 차감하고 만료 버프를 제거합니다. 보드 턴 타이머만 `TIME_SCALE.factor`를 곱해 차감합니다. *(슬로우 중에도 슬로우 지속시간 자체가 느려지는 무한 버그 방지)*
2. **`MOVE_CURSOR` (스왑 발생 시):** `BRUSH_PAINT` 버프가 활성 상태면, 커서가 지나간 직전 칸(또는 교환된 상대 칸 — `provisional.ts`에서 지정)의 색을 `targetColor`로 불변 교체하고 `ORB_PAINTED` 이벤트를 발행합니다.
3. **`TRIGGER_SKILL_SLOT(slotIndex)`:** 해당 유닛 쿨타임이 0일 때 즉시 효과 적용 및/또는 `activeBuffs`에 추가합니다. *(타이머 시작 조건은 `config.timerStartTriggers` 플래그로 유지)*
4. **`RESOLVING` 진입:** 순수 함수 `resolveTurn(state, config)`를 호출해 아래 6단계 파이프라인을 결정론적으로 실행하고, 어댑터가 순차 재생할 수 있는 도메인 이벤트(`COMBO_RESOLVED`, `UNIT_COUNTUP_STEP`, `ATTACK_PACKET_RESOLVED`, `FOLLOW_UP_RESOLVED`, `ENEMY_SPEECH`)를 발행합니다.

### 2-3. 턴 종료 후 해결 파이프라인 순서 (Deterministic Order) `[Gemini 제안]`

```text
[1] 매칭 클러스터 추출 & 모양 판정 (matching.ts → shapes.ts)
    ↓  각 클러스터에 ShapeTag[] 부착, 콤보 순번(1..N) 부여
[2] 턴 전역 보정치 집계 (resolution.ts)
    ↓  totalCombos, 클린 피니시 배수, 속성별 row 수, l_shape 방어막,
       속성별 square_3x3 발동 여부, vertical_heal 추가타 발동 여부, 총 회복량
[3] 유닛별 주/부속성 공격 패킷 생성 (카드 카운트업 데이터 산출)
    ↓  각 콤보를 순회하며 색이 일치하는 유닛의 main/sub 대미지 누적
       • 콤보별 단계 스냅샷(UNIT_COUNTUP_STEP) 생성 → UI 카운트업과 멜로디 동기화
       • 최종 패킷에 콤보 배수 · 클린 피니시 · 횡강 · 활성 공격 버프 곱셈
       • subAttr 대미지 배율은 config.subAttrRate 적용 (주/부 동속성·이속성 구분)
[4] 아군 회복 및 방어막 선적용
    ↓  총 회복량 적용(maxHp 상한), l_shape 방어막을 activeBuffs에 등록
[5] 적 기믹 평가 및 순차 타격 (패드 정석 순서: 주속성 0→3, 이후 부속성 0→3)
    ↓  턴 시작 시점 적 HP 스냅샷(enemyHpAtTurnStart) 기준으로 RESOLVE 무장 여부 확정
       • 각 AttackPacket마다: 상성 → 방어력(2Way 관통 반영) → 기믹 우선순위 판정 → 적 HP 갱신
       • RESOLVE 무장 상태면 일반 패킷으로 적 HP가 1 미만으로 내려가지 않도록 클램프
[6] 고정 추가타(vertical_heal) 적용 & 턴 정리
    ↓  모든 일반 패킷 종료 후 고정 추가타 실행 (방어력·근성 클램프 무시 → HP 1 적 마무리)
       • 턴 단위 버프/기믹 remainingTurns 1 감소, 쿨타임 1 감소
       • 적 HP가 0 이하이면 VICTORY, 아니면 ENEMY_ACTING 전이

```

---

## 3. 경계 사례(Edge Cases) 및 공정성 방지책 `[Gemini 제안]`

### 3-1. 겹치는 모양 판정 규칙 (`shapes.ts`)

기존 `matching.ts`는 인접한 같은 색 매칭 칸을 하나의 클러스터로 병합하므로, 붓질 스킬이나 대형 매칭 시 복잡한 도형이 생깁니다. 이를 정확 위상(Exact)과 포함 구조(Containment)로 이원화해 모호함을 없앱니다.

* **정확 위상 3종 (칸 수와 위상이 정확히 일치할 때만 인정):**
* `two_way`: 정확히 4칸 연결.
* `l_shape`: 정확히 5칸이며, 한 꼭짓점에서 직교하는 두 변이 각각 3칸(꺾인 3+3).
* `cross`: 정확히 5칸이며, 중심 1칸이 상하좌우 4개 인접 칸을 모두 가짐.
* *이유:* `two_way`(4칸)와 `l_shape`/`cross`(5칸)는 칸 수로 배타적이고, `l_shape`과 `cross`는 위상적으로 겹칠 수 없습니다. 6칸 이상 큰 덩어리에서 의도치 않게 `two_way`나 `cross`가 오발동하는 것을 막습니다.


* **포함 구조 3종 (클러스터 내부에 해당 기하 구조가 포함되면 인정 — 설정으로 엄격 모드 전환 가능):**
* `square_3x3`: 클러스터 내에 3×3 정사각형(9칸)이 완전히 포함됨.
* `row`: 클러스터 내에 어느 한 행의 `0`부터 `cols - 1`까지 전 열이 포함됨.
* `vertical_heal`: 색이 `heal`이고, 어느 한 열의 `0`부터 `rows - 1`까지 전 행이 포함됨.
* *이유:* 실시간 마우스 조작과 `BRUSH_PAINT` 환경에서 3×3 옆에 같은 색 드롭 1개가 우연히 붙었다고 무효관통이 실패하면 극심한 스트레스가 됩니다. 기본값은 `shapeOverlapMode: 'containment'`로 두고, `square_3x3`과 `row`가 동시에 포함되면 둘 다 인정하되 배수 상한은 설정으로 제어합니다.



### 3-2. 흡수 · 무효 · 근성 충돌 시 우선순위 계약

각 `AttackPacket`은 반드시 아래 우선순위로 단일 결과를 판정합니다.

1. **스킬 무효화 (`BYPASS_ABSORB`):** 활성이면 해당 턴의 `COMBO_ABSORB`와 `ATTRIBUTE_ABSORB` 판정을 건너뜁니다.
2. **흡수 우선 (`COMBO_ABSORB` 또는 `ATTRIBUTE_ABSORB`):** 조건에 걸리면 `outcome: 'absorbed'`로 확정(적 HP 회복, `maxHp` 상한). **대미지가 무효 임계치를 넘었거나 `square_3x3` 관통이 켜져 있어도 흡수가 무효보다 우선**합니다.
3. **대미지 무효 (`DAMAGE_VOID`):** 흡수되지 않았고 `rawDamage`가 `threshold` 이상이며 `piercedVoid`가 거짓이면 `outcome: 'voided'`(대미지 0). `piercedVoid`가 참이면 통과.
4. **근성 클램프 (`RESOLVE`):** 턴 시작 시 적 HP 비율이 `minHpRatio` 이상이었다면, 일반 `hit` 패킷 누적 결과가 1 미만으로 내려갈 때 HP를 `1`로 고정합니다.
5. **흡수 후 근성 + 추가타 상호작용:** 앞선 패킷이 적을 HP 1까지 깎고 뒤쪽 부속성 패킷이 흡수되어 적 HP가 다시 올라갔다면, 마지막 고정 추가타는 그 회복된 HP에서 차감됩니다. *(패드 특유의 "흡수 속성을 왼쪽 슬롯에 두고 마무리 딜러를 오른쪽에 배치하는" 덱 전략이 자연스럽게 성립)*
6. **고정 추가타(`vertical_heal`)의 기믹 취급:** 고정 추가타는 **방어력·대미지 무효·근성 클램프를 무시**합니다. *(속성·콤보 흡수에도 무속성 고정 타격으로 영향을 받지 않게 두면 추가타의 가독성과 쾌감이 높음 — 설정값으로 제어)*

### 3-3. ‘불합리하게 약하거나 막히는 상황’ 방지책

아직 덱 스왑(Slice 3)이 없는 2a는 물론, 향후 로그라이트 전체에서 소프트락을 원천 차단하는 도메인 규칙 4가지를 2a부터 박아 넣습니다.

1. **모양 해법의 파티 공용화:** `square_3x3`(해당 속성 전체 관통)과 `vertical_heal`(파티 공용 추가타)은 특정 유닛 전용 각성이 아니라 **보드 조작만으로 누구나 발동 가능한 공용 규칙**으로 둡니다. 카운터 유닛이 없어도 손실력으로 돌파 가능합니다.
2. **흡수 기믹의 유한 턴 계약:** `ATTRIBUTE_ABSORB`와 `COMBO_ABSORB` 타입에 `remainingTurns: number`(양의 정수, `null` 불가)를 강제해 영구 소프트락을 타입 수준에서 차단합니다.
3. **임계치의 100% 수치 공개:** `DAMAGE_VOID`의 `threshold`와 `RESOLVE`의 `minHpRatio`를 적 UI에 정확히 표기해, 3×3이 없어도 콤보 조절로 무효선 미만 딜을 넣거나 근성선 아래로 안전하게 깎는 전술 선택이 가능하게 합니다.
4. **리필 시 회복·색상 극단 결손 완화(임시 설정):** 보드 리필 후 회복 드롭이 최소 기준치(예: 3개) 미만이면 지정 확률 보정을 두는 훅을 `provisional.ts`에 열어두어, 근성/생존 국면에서 보드 억까를 줄입니다.

---

## 4. 저인지부하 UI(좌: 적 / 우: 퍼즐), 계약 테스트, 완료 기준

### 4-1. 현재 Canvas 2D + 최소 DOM 화면 확장 원칙

**핵심 원칙:** 8초 `MOVING` 중에는 시선이 **우측 보드**를 벗어나지 않게 하고, `IDLE`·`RESOLVING` 중에만 **좌측 전장** 정보를 읽게 합니다.

* **좌측 상단 (적 존):**
* **HP바 통합 표기:** 바 좌측에 적 속성 색상 배지, 바 위에 **근성 임계 눈금(세로 핀 + 방패 마크)** 직접 표시.
* **기믹 뱃지(최대 3개, 아이콘+숫자):** 예 — `[6C↓ 흡수 2T]`, `[500↑ 무효]`, `[물 흡수 2T]`, `[근성 50%]`. 마우스 호버 시 최소 DOM 1줄 툴팁으로 파훼법 안내 *(예: "3×3 정사각형으로 관통 또는 500 미만으로 타격")*.
* **만화 말풍선:** 기믹 발동·파훼 시 `ENEMY_SPEECH` 이벤트로 즉시 반응 *(예: 무효관통 시 "방벽이 깨졌어?!", 근성 발동 시 "아직 안 쓰러진다!")*.


* **좌측 하단 (파티 독 — 4장 카드):**
* `Q / W / E / R` 키캡, 주/부속성 2색 분할 표시, 쿨타임 숫자, 지속 스킬 남은 시간 바.
* **`RESOLVING` 카운트업:** `COMBO_RESOLVED` 음계와 동기화해 각 카드 바로 위에 주속성(큰 숫자) + 부속성(작은 숫자)이 단계별로 튀어 오르며 증폭. 최종 타격 시 적 쪽으로 간결한 속성 투사체 발사 (`voided`는 회색 `0` + 튕김, `absorbed`는 초록 `+수치`로 적 HP바에 흡수).


* **우측 (퍼즐 보드):**
* `BRUSH_PAINT` 활성 시 든 드롭 주위에 해당 속성 링 표시(왼쪽을 안 봐도 버프 유지 인지).
* `RESOLVING` 시 각 클러스터 터질 때 모양별 기하학 외곽선 플래시(3×3 황금 사각, 횡강 가로선, 세로 회복 빔 등) + 짧은 태그(`3×3 관통`, `2Way`, `L 방어막`).


* **상단 최소 테스트 바 (DOM, 임시):** 적 프리셋 전환 버튼 4개(`기본` / `콤보 흡수` / `대미지 무효` / `속성 흡수+근성`) + `재시작`.

### 4-2. 최소 계약 테스트 (`Vitest`, 순수 도메인 전용)

픽셀 좌표·렌더링·오디오 구현은 테스트하지 않고, 함수 계약 4개 파일만 작성합니다.

1. **`attributes.test.ts`:** 5속성 상성 순환(`불 → 나무 → 물 → 불`, `빛 ↔ 어둠`)의 유·불리·무상성 대칭 계약.
2. **`shapes.test.ts`:** 6종 모양의 정탐(True Positive)과 오탐 방지(6칸 덩어리가 `two_way`/`cross`로 오인되지 않음), `containment` vs `strict` 설정에 따른 3×3·횡강 겹침 계약.
3. **`resolution.test.ts`:** 주속성(0→3) 후 부속성(0→3) 순차 타격, 우선순위(스킬 무효화 → 흡수 → 무효 → 근성 → 고정 추가타), `square_3x3`의 무효 관통(흡수는 못 뚫음), `vertical_heal`의 근성 마무리, 동일 입력/시드 결정론.
4. **`duration-skills.test.ts`:** `BRUSH_PAINT` 이동 중 색 변환 및 `dtMs` 만료, `TIME_SCALE`이 턴 타이머만 감속하고 버프 지속시간은 정상 차감하는 계약, 스킬 발동 후 보드 오브 ID/개수 보존 불변식.

### 4-3. Slice 2a 완료 기준 (DoD)

* 브라우저에서 임시 4유닛 파티로 4종 적 프리셋(콤보 흡수·대미지 무효·속성 흡수·근성)을 각각 대응 모양/스킬로 돌파해 승리 및 패배까지 끝단 플레이 가능.
* `RESOLVING` 구간에서 콤보 멜로디, 보드 모양 플래시, 좌측 카드 대미지 카운트업, 적 피격/흡수/무효 연출과 말풍선이 이벤트 순서대로 어긋남 없이 재생.
* `src/domain/` 내 브라우저/DOM/Canvas/Audio import 0건, `tsc --noEmit` 통과, 계약 테스트 4종 전부 통과.
* 모든 임시 수치·파티·적 프리셋·모양 겹침 정책이 `src/config/provisional.ts`에만 존재.
* **WIP PR 절차:** Commit 1(도메인 타입·`provisional.ts`·포트 이벤트 확장) 직후 WIP PR 오픈 → Commit 2(순수 도메인 + 계약 테스트) → Commit 3(Canvas 2D 카운트업/모양/기믹 UI + 적 프리셋 바 + 오디오 효과음 연동).

---

## 5. 미확정 사항 격리 및 착수 전 사용자 확인 항목

### 5-1. 미루고 `src/config/provisional.ts`에 격리하는 항목

* **미확정 기술 스택:** React/Svelte, Three.js/PixiJS/Blender는 일절 도입하지 않습니다(현 Vanilla Canvas 2D + 최소 DOM 유지).
* **교체 가능한 임시 설정값 (`provisional.ts`):**
* `attrMultipliers`: `{ advantage: 2.0, disadvantage: 0.5, neutral: 1.0 }`
* `subAttrRate`: `{ differentAttr: 0.3, sameAttr: 0.1 }`
* `shapeMultipliers` 및 `lShapeShieldRate`, `twoWayDefensePierceRate`, `verticalHealFixedDamage`
* `shapeOverlapMode`: `'containment' | 'strict'` *(기본 `'containment'`)*
* `voidPierceScope`: `'attribute' | 'party'` *(기본 `'attribute'`)*
* `provisionalParty`: 4기 임시 유닛(예: 불/빛 붓질, 나무/불 시간연장·감속, 물/어둠 흡수무효, 빛/나무 회복생성·방어막)
* `enemyPresets`: 4종 전투 기믹 검증용 적 데이터
* 기존 임시값 유지: 6×5 보드, 8초 타이머, `timerStartTriggers`, 낙차 비활성화 및 잔여 매칭 제거 규칙.



### 5-2. 구현 착수 전 사용자 확인이 필요한 결정

**착수를 막는 하드 블로커는 없습니다.** 아래 2가지는 `[Gemini 제안]` 기본값으로 Slice 2a WIP PR을 먼저 올린 뒤, 실제 플레이 감각을 보고 바꾸더라도 비용이 거의 없습니다. 다만 도메인 규칙 방향을 미리 고정하고 싶다면 착수 전에 확인해 주세요.

1. **공용 모양 규칙 채택 여부 (`[Gemini 제안]` 기본값: 파티 공용)**
* 3×3 무효관통과 세로 회복 추가타를 특정 유닛의 보유 각성이 아니라 “보드에서 모양을 완성하면 누구나 발동(3×3은 해당 속성 전체 관통, 세로 회복은 파티 공용 추가타)”으로 둘지, 아니면 원작 퍼드처럼 특정 유닛에만 부여할지.


2. **큰 덩어리에서의 3×3·횡강 판정 (`[Gemini 제안]` 기본값: 포함 판정 `'containment'`)**
* 3×3 정사각형 옆에 같은 색 드롭이 1개 더 붙어도 무효관통을 인정할지, 원작 퍼드처럼 정확히 9칸일 때만 인정할지.
Slice 2a 착수 이후 바로 이어서 준비할 수 있는 설계 작업입니다:
- Slice 2b(보드 물리 방해 기믹과 양손 파훼) 상세 설계 미리 작성하기
- Slice 2c 헤드리스 계약 밸런스 하네스 설계하기
- Slice 2a 임시 4유닛과 적 프리셋 4종의 구체적 수치 시트 만들기
