Slice 2b는 **드롭/셀 상태 방해**와 **이동 경로 차단·경계 방해**가 성격이 달라 한 PR에 묶으면 `movement.ts`와 캔버스 렌더링 변경이 과도해집니다. **`[Gemini 제안]` Slice 2b를 플레이 가능한 2개 수직 슬라이스(2b-1 → 2b-2)로 분할**합니다.

---

## 1. Slice 2b 수직 슬라이스 분할 및 순서 `[Gemini 제안]`

| 순서 | 슬라이스 | 브라우저 E2E 플레이 범위 | 제외 범위 |
| --- | --- | --- | --- |
| **1순위** | **Slice 2b-1**<br>

<br>셀·드롭 방해, 예약 모양 파훼 & 보드 예고 인프라 | **잠금(Lock)·초암흑(Dark)·구름(Cloud)·독(Poison)** + **보드 예고(Telegraph)** 파이프라인 + 우클릭 2×2 잠금 파쇄 + L자 잠금 해제 + 십자 암흑 정화 + 커서 3×3 구름 투시 + Space 홀드 부유 독 회피 + 붓질 독 정화 + 2b-1 테스트 적 프리셋 | 테이프, 고압 전선, 적 지연/방해정지 스킬, 리더 스킬, 덱 스왑, 층 진행 |
| **2순위** | **Slice 2b-2**<br>

<br>경로 차단·경계 방해 & 적 지연/방해정지 스킬 | **테이프(Tape)** + **고압 전선(Wire)** + Space 홀드 부유 경로 통과 및 테이프 착지 방지 스냅백 + Shift 대각선 전선 교차 판정 + **적 지연(`ENEMY_DELAY`)·방해정지(`HAZARD_PAUSE`)** 스킬 훅 + 복합 기믹 테스트 프리셋 | 리더 스킬, 헤드리스 밸런스 하네스(2c), 덱 스왑·층 진행(Slice 3) |

**분할 근거:** 2b-1은 기존 `Orb`/`Cell` 단위와 Slice 2a에서 예약해 둔 `l_shape`/`cross` 훅을 채우며 예고 파이프라인을 검증합니다. 2b-2는 이동 가부·착지 복귀·경계 교차처럼 `movement.ts`의 까다로운 엣지 케이스만 독립 리뷰할 수 있게 분리합니다.

---

## 2. 보드 방해 도메인 모델 및 파훼 규칙 `[Gemini 제안]`

방해 요소가 스왑·중력 낙하 시 어떻게 움직여야 하는지에 따라 3개 직교 레이어(드롭 부착 / 셀 고정 / 경계 고정)로 분리합니다.

### 2-1. 3계층 상태 모델

| 레이어 | 방해 종류 | 데이터 구조 | 중력/스왑 이동 | 지속 턴 |
| --- | --- | --- | --- | --- |
| **드롭 부착**<br>

<br>(`Orb` 필드) | **잠금 (`lockHp`)** | `lockHp: number` (`0`=없음, `2`=잠금, `1`=금 감) | 드롭과 함께 이동 | 매칭·파쇄까지 (또는 `lockTurns` 선택) |
| **드롭 부착**<br>

<br>(`Orb` 필드) | **초암흑 (`blindTurns`)** | `blindTurns: number` (`0`=정상, `>0`=가림) | 드롭과 함께 이동 | 유한 (`remainingTurns`, 턴마다 -1) |
| **셀 고정**<br>

<br>(`cellHazards`) | **독 경로 (`POISON`)** | `{ kind: 'poison', remainingTurns, stepDamage }` | 좌표 고정 | 유한 |
| **셀 고정**<br>

<br>(`cellHazards`) | **구름 (`CLOUD`)** | `{ kind: 'cloud', remainingTurns }` | 좌표 고정 | 유한 |
| **셀 고정**<br>

<br>(`cellHazards`) | **테이프 (`TAPE`)** *(2b-2)* | `{ kind: 'tape', remainingTurns }` | 좌표 고정 | 유한 |
| **경계 고정**<br>

<br>(`edgeHazards`) | **고압 전선 (`WIRE`)** *(2b-2)* | `{ edgeKey, a, b, remainingTurns, timePenaltyMs }` | 인접 두 셀 경계 고정 | 유한 |

> **설계 근거 — 독을 셀 고정(`POISON` 바닥)으로 두는 이유:** "지울 때 피해 대신 지나갈 때마다 피해" 규칙에서는 독이 바닥에 고정돼야 스왑으로 위치가 뒤섞이지 않아 플레이어가 우회로나 Space 부유 경로를 사전에 설계할 수 있습니다.
> **설계 근거 — 구름(셀 고정) vs 초암흑(드롭 부착):** 구름은 칸을 덮고 커서 손전등으로 투시하며, 초암흑은 드롭을 덮고 커서로 안 보이며 십자로 정화해 두 기믹의 조작 역할이 겹치지 않습니다.

### 2-2. Space 홀드 부유 및 양손 파훼 계약 (고정 점프 전제 없음)

모든 방해는 **특정 유닛 없이도 기본 양손 조작만으로 뚫을 수 있는 공용 해법**을 가집니다.

* **잠금 (`lockHp: 2 → 1 → 0`)**
* **효과:** 일반 이동·스왑·매칭은 가능하나, 색 변환 스킬(`R` 무작위 변환, `BRUSH_PAINT` 덧칠)을 거부합니다.
* **우클릭 2×2 회전 파훼:** 2×2 영역에 잠긴 드롭이 있어도 **회전은 정상 실행**되며, 회전된 4칸 내 모든 잠긴 드롭의 `lockHp`를 1 차감합니다(2회 회전 시 파쇄 + `LOCK_CRACKED` / `LOCK_BROKEN` 이벤트).
* **L자(`l_shape`) 파훼:** `RESOLVING`에서 어느 색이든 L자 1개 이상 성립 시 보드 위 모든 드롭의 `lockHp`를 `0`으로 해제합니다.


* **초암흑 (`blindTurns > 0`)**
* **효과:** 드롭의 색·문양이 가려지며, 커서로 만지거나 스왑해도 풀리지 않습니다.
* **십자(`cross`) 파훼:** `RESOLVING`에서 십자 1개당 보드 전체 모든 드롭의 `blindTurns`를 `config.crossDarkCleanseTurns`(임시 `3`턴)만큼 차감합니다(하한 `0`).


* **구름 (`CLOUD`)**
* **효과:** 해당 셀의 드롭과 하위 셀 방해(독 등)를 가립니다. 이동·회전·매칭 자체는 정상 작동합니다.
* **손전등 투시 파훼:** `HOLDING`·`MOVING` 중 현재 커서(및 `IDLE` 마우스 호버) 기준 **체비쇼프 거리 1 이내(주변 3×3)** 셀의 구름을 렌더러가 실시간 반투명 투시합니다.


* **독 경로 (`POISON`)**
* **효과:** 일반 이동(`phaseHover: false`)으로 독 셀에 진입할 때마다 즉시 아군 HP를 `stepDamage`(임시 `1`) 차감하고 `POISON_STEPPED` 발행. *(임시 기본값: `poisonLethal: false` — 독 걸음으로 HP 1 미만으로는 떨어지지 않아 부주의한 즉사 방지)*
* **Space 홀드 부유 파훼:** `phaseHover: true`로 독 셀 위를 통과할 때는 **피해 없음**. 단, **독 셀 위에서 Space를 떼고 착지하면 1회 피해** 적용.
* **붓질(`BRUSH_PAINT`) 파훼:** `BRUSH_PAINT` 활성 중 스왑 또는 부유 착지로 지나간 직전 칸을 덧칠할 때, 해당 칸의 `POISON` 셀 방해를 함께 제거합니다(`HAZARD_CLEANSED`). *(`config.brushCleansesEnteredPoison: true` 임시 기본값 — 붓질 중 밟은 독 칸도 정화하며 스텝 피해 면제)*


* **테이프 (`TAPE`, 2b-2)**
* **효과:** 테이프 셀에서는 `GRAB_OR_RELEASE` 잡기 불가, 일반 이동(`phaseHover: false`) 진입 불가, 테이프 셀이 1칸이라도 걸친 `AUX_ROTATE_2X2` 불가(각각 `ACTION_BLOCKED` 이벤트).
* **Space 홀드 부유 통과 & 착지 안전장치:** `phaseHover: true` 동안 테이프 셀 **위를 자유롭게 통과**할 수 있습니다(게이지 정상 소모).
* **테이프 위 착지/게이지 소진 처리:** `MOVING` 상태에 `lastValidHoverCell: GridCoord`(부유 시작 시 `hoverAnchor`)를 추적합니다. 부유 중 비-테이프 셀을 지날 때마다 갱신하며, **테이프 셀 위에서 Space를 떼거나 부유 게이지가 0이 되면 `lastValidHoverCell`로 탄성 복귀해 착지**합니다(`lastValidHoverCell === hoverAnchor`이면 교환 없이 복귀).


* **고압 전선 (`WIRE`, 2b-2)**
* **정규화 키:** 인접 두 셀을 행→열 오름차순으로 정렬한 `EdgeKey` (`"r1,c1|r2,c2"`).
* **일반 직교 이동:** `from → to` 경계에 `WIRE`가 있으면 **이동은 허용하되** 남은 타이머에서 `timePenaltyMs`(임시 `1500ms`) 차감 + `WIRE_ZAPPED` 발행. 남은 시간이 `0` 이하가 되면 즉시 `RESOLVING` 전이.
* **Shift 대각선 이동 교차 판정:** `(r, c) → (r+dr, c+dc)` 이동 시 해당 2×2 블록의 내부 4개 경계 중 **수직 전선 벽**(위·아래 세로 경계 모두 `WIRE`), **수평 전선 벽**(좌·우 가로 경계 모두 `WIRE`), 또는 **진출/진입 코너 L자 차단**(출발 셀의 두 내부 경계 모두 `WIRE` 또는 도착 셀의 두 내부 경계 모두 `WIRE`) 중 하나라도 성립하면 감전. 단일 1칸 전선의 끝점만 비스듬히 스치는 경우는 대각선 테크닉으로 통과 허용.
* **Space 홀드 부유 파훼:** 부유 중 경계 통과 시 **감전 없음**. 착지는 교환이지 경계 횡단이 아니므로 감전 없음.
* **우클릭 2×2 회전:** `config.wireRotationPolicy: 'allow' | 'zap' | 'block'`으로 격리(임시 기본값 `'allow'` — 전선 옆 잠금 파쇄 시 억까 방지).



### 2-3. 보드 예고(Telegraph) & 적 지연/방해정지 모델

* **`TelegraphedBoardHazard`:** `{ id, hazard: HazardSpec, turnsUntilApply: number }`.
* **예고 생명주기:** 적이 다음 보드 방해를 예고하면 보드 위에 즉시 미리보기 표시(`turnsUntilApply === 1`) → 다음 `ENEMY_ACTING`에서 `0`이 되면 실제 보드/드롭에 적용.
* **적 지연(`ENEMY_DELAY`, 2b-2):** 적에게 `delayTurns` 부여. `ENEMY_ACTING` 진입 시 `delayTurns > 0`이면 공격 카운터와 `TelegraphedBoardHazard` 카운트다운 **모두 정지**하고 `delayTurns`만 1 차감.
* **방해 정지(`HAZARD_PAUSE`, 2b-2):** `ActiveBuff`에 `{ kind: 'HAZARD_PAUSE', remainingTurns }` 추가. 활성 중 `ENEMY_ACTING`에서는 적 일반 공격은 진행하되 **보드 방해 적용과 신규 예고 생성을 1턴 동결**.

---

## 3. 기존 아키텍처 통합 계획 (파일 · 타입 · 파이프라인)

### 3-1. 파일 추가 및 수정 목록

| 파일 | 작업 | 역할 |
| --- | --- | --- |
| `src/domain/hazards.ts` | **신규** | `BoardHazards`, `EdgeKey` 정규화, `crossesWire`, 셀/경계 방해 적용·감소·정화 순수 함수 |
| `src/domain/types.ts` | 수정 | `Orb`에 `lockHp`·`blindTurns` 추가, `GameState`에 `hazards`·`telegraphedHazards`, `MOVING`에 `lastValidHoverCell`, 신규 `ActiveBuff`/`DomainEvent` 추가 |
| `src/domain/movement.ts` | 수정 | 테이프 잡기/진입/회전 차단, 부유 중 `lastValidHoverCell` 갱신·복귀, 독 스텝 피해, 전선 감전(`WIRE_ZAPPED`), 우클릭 2×2 `lockHp` 차감 |
| `src/domain/skills.ts` | 수정 | `R` 무작위 변환 시 `lockHp > 0` 드롭 제외, `BRUSH_PAINT` 잠금 거부 + 독 정화, (2b-2) `ENEMY_DELAY`·`HAZARD_PAUSE` |
| `src/domain/resolution.ts` | 수정 | 6단계 파이프라인에 L자 잠금 해제·십자 암흑 정화 삽입, 턴 종료 방해 지속시간 차감 |
| `src/domain/board.ts` | 수정 | 중력 낙하 시 `Orb` 상태(`lockHp`, `blindTurns`) 유지, 리필 드롭은 `lockHp: 0, blindTurns: 0` 생성 |
| `src/domain/turn.ts` & `reducer.ts` | 수정 | `ENEMY_ACTING` 예고 실체화·지연/정지 분기, 전선 감전으로 타이머 0 도달 시 `RESOLVING` 즉시 전이 |
| `src/config/provisional.ts` | 수정 | 방해 수치·정책 플래그·2b 테스트 적 프리셋(예: `잠금+초암흑`, `구름+독`, 2b-2 `테이프+고압전선`) 추가 |
| `src/adapters/canvas2d/*` & `dom/*` | 수정 | 방해 레이어 렌더, 커서 3×3 손전등 마스크, 예고 점선/아이콘, 피드백 애니메이션 |

### 3-2. 기존 6단계 해결 파이프라인 & 낙차 OFF 잔여 매칭 통합 순서

기존 `resolution.ts` 6단계 구조를 유지하되 **모양 정화 훅**과 **낙차 OFF 불변식**을 아래 위치에 정확히 끼워 넣습니다.

1. **`[1] 클러스터 추출 & 모양 판정`:** 기존과 동일(`l_shape`, `cross` 태그 산출).
2. **`[2] 턴 전역 보정 집계` + `[신규 2b] 보드 모양 정화 적용`:**
* `l_shape`가 1개 이상이면 보드 전체 `lockHp = 0` (`LOCKS_CLEARED_BY_L`).
* `cross`가 1개 이상이면 보드 전체 `blindTurns = max(0, blindTurns - crossCount * crossDarkCleanseTurns)` (`DARK_CLEANSED_BY_CROSS`).
* *시점 이유:* 매칭 제거 및 중력 리필 전에 정화를 확정해야 보드에 살아남은 드롭들이 깨끗한 상태로 낙하합니다.


3. **`[3]~[5] 유닛 카운트업 · 회복/방어막 · 적 타격`:** 기존 2a와 동일.
4. **`[6] 고정 추가타 · 보드 정리 · 턴 감소`:**
* **낙차 OFF 잔여 매칭 제거 불변식:**
* 매칭 제거 → 중력 낙하(`lockHp`, `blindTurns`는 살아남은 드롭을 따라 이동) → 신규 드롭 리필(`lockHp: 0, blindTurns: 0`).
* 잔여 매칭이 있으면 기존대로 색 변경·점수 없이 제거 후 재낙하/재리필.
* **`cellHazards`(`POISON`, `CLOUD`, `TAPE`)와 `edgeHazards`(`WIRE`)는 이 과정에서 좌표 변경 없이 그대로 유지.**


* 턴 종료 시 남아 있는 `blindTurns`, `cellHazards.remainingTurns`, `edgeHazards.remainingTurns`를 각각 1 감소(0이면 제거).


5. **`ENEMY_ACTING`:** `delayTurns` 및 `HAZARD_PAUSE` 확인 → 예고 만료 방해 실체화(`telegraphedHazards → hazards/orbs`) → 다음 예고 등록.

---

## 4. 낮은 인지 부하의 화면 표현 (좌: 적 / 우: 퍼즐 유지) `[Gemini 제안]`

`MOVING` 8초 동안 플레이어는 **우측 보드만 보고** 모든 공간 방해와 예고를 읽을 수 있어야 합니다.

### 우측 퍼즐 보드 레이어 순서 (아래 → 위)

1. **바닥 셀 레이어:** 체크무늬 보드 → **`POISON`** (보라·연두 거품 틴트 + 미세 펄스) → **`TAPE`** (어두운 사선 경고 테이프 띠, 가장자리 클립 표시).
2. **드롭 레이어:** 일반 6색 드롭 → **`lockHp === 2`** (드롭 하단 작은 자물쇠 + 사각 철테) / **`lockHp === 1`** (금 간 철테, "한 번 더 돌리면 깨짐"을 즉시 인지) → **`blindTurns > 0`** (검은 실루엣 구체 + 중앙 작은 남은 턴 숫자 `2`).
3. **경계 레이어:** **`WIRE`** (인접 두 셀 사이 굵은 붉은-노란 지직거리는 전선 라인 + 끝점 볼트).
4. **오버레이 레이어:** **`CLOUD`** (부드러운 회백색 구름 덩어리 + 남은 턴 숫자; 커서 주변 3×3 영역만 원형/사각 알파 마스크로 깔끔하게 걷힘).
5. **보드 예고 레이어 (`turnsUntilApply === 1`):** 방해가 아직 발동 전임을 구분하기 위해 **채도를 낮춘 점선 외곽선 + 코너 미니 아이콘**(`🔒`, `☠`, `⚡`, `☁`, `🚧`)으로만 표시해 현재 활성 방해와 시각적으로 절대 헷갈리지 않게 분리합니다.
6. **커서 & 즉각 피드백:** 부유 중 테이프 위에 커서가 올라가면 착지 과녁을 **붉은 X + 복귀 예정 칸(`lastValidHoverCell`)에 점선 링**으로 표시. 감전 시 타이머 테두리 빨간 플래시 + `-1.5s` 팝업.

### 좌측 적 & 최소 DOM 유지

* 좌측 상단 적 기믹 뱃지 옆에 **다음 턴 보드 방해 예고 칩 1개**만 간결히 병기(예: `[다음: 가로 전선 ⚡]`)하고, 적 만화 말풍선으로 예고·파훼 반응을 출력 *(예: 잠금 회전 파쇄 시 "잠금을 힘으로 비틀어 깨다니?!", 부유로 전선 통과 시 "전선 위로 날아갔어?!")*.
* 상단 임시 테스트 바에 2b 적 프리셋 버튼(및 2b-2 지연/방해정지 테스트 스킬 전환 버튼)만 추가.

---

## 5. 핵심 계약 테스트, 임시 설정값, 사용자 확인 항목

### 5-1. 최소 계약 테스트 (`Vitest`, 순수 도메인)

* **Slice 2b-1 (`hazards.test.ts` + 기존 테스트 확장):**
1. **잠금 계약:** `lockHp: 2` 드롭은 `R` 변환·`BRUSH_PAINT`에 색이 변하지 않으며, 우클릭 2×2 회전 1회로 `lockHp: 1`, 2회로 `0`(파쇄)이 된다. L자 매칭 시 보드 전체 `lockHp`가 `0`이 된다.
2. **초암흑 계약:** `blindTurns`는 드롭 이동·중력 낙하 시 드롭을 따라 이동하며, 십자 매칭 시 지정 턴만큼 차감되고 0 미만으로 내려가지 않는다.
3. **독 & 부유·붓질 계약:** 일반 이동 진입 시 HP가 차감되고(비치사 설정 시 1 하한), `phaseHover: true` 통과 시 피해 0, 독 위 착지 시 1회 피해, `BRUSH_PAINT`로 덧칠 시 독 셀이 제거된다.
4. **낙차 OFF + 예고 계약:** 잔여 매칭 제거 후 `cellHazards` 좌표는 유지되고 리필 드롭은 깨끗(`lockHp: 0, blindTurns: 0`)하다. `telegraphedHazards`는 예고 턴 경과 후 정확히 실체화된다.


* **Slice 2b-2 (`movement-hazards.test.ts`):**
5. **테이프 & 부유 스냅백 계약:** 테이프 셀 잡기·일반 진입·포함 2×2 회전이 거부된다. 부유 통과는 허용되며, 테이프 위에서 Space 해제 또는 게이지 소진 시 `lastValidHoverCell`로 복귀하고 전체 `Orb.id` 집합이 보존된다.
6. **고압 전선 계약:** 직교 일반 횡단 시 `timePenaltyMs` 차감(0 이하 시 `RESOLVING` 즉시 전이), 부유 횡단 시 차감 0, Shift 대각선 전선 벽 교차 시 차감·단일 끝점 스침 통과.
7. **지연/방해정지 계약:** `delayTurns > 0`이면 적 공격과 예고 카운트가 모두 정지하고, `HAZARD_PAUSE`는 공격은 진행하되 보드 방해 실체화만 정지한다.

### 5-2. `src/config/provisional.ts`에 격리할 임시값

* `lockMaxHp: 2`, `crossDarkCleanseTurns: 3`, `cloudPeekRadius: 1` (3×3)
* `poisonStepDamage: 1`, `poisonLethal: false`, `brushCleansesEnteredPoison: true`
* `wireTimePenaltyMs: 1500`, `wireRotationPolicy: 'allow'`
* `hazardDefaultDurations`: `{ dark: 3, cloud: 2, poison: 2, tape: 2, wire: 2 }`
* 2b 테스트용 적 프리셋 및 (2b-2) 지연/방해정지 스킬 테스트 프리셋.

### 5-3. 사용자 확인이 필요한 결정 vs 임시 기본값

구현을 막는 하드 블로커는 없으며 모두 `provisional.ts` 기본값으로 먼저 PR을 올린 뒤 조정 가능합니다. 다만 **플레이 규칙 감각에 직접 영향을 주는 4가지**는 2b-1/2b-2 머지 전 확인을 권장합니다.

| 결정 항목 | `[Gemini 제안]` 임시 기본값 | 대안 / 비고 |
| --- | --- | --- |
| **1. 잠긴 드롭의 이동 가능 여부** | 이동·스왑 가능, **색 변환만 차단** (우클릭 2회로 파쇄) | 이동 자체를 막으면 테이프와 역할이 겹치고 L자 파훼가 지나치게 어려워짐 |
| **2. 독 경로의 치사 여부 (`poisonLethal`)** | **비치사 (최소 HP 1 보전)** | `true`로 두면 이동 중 실시간 즉시 패배 가능 |
| **3. 2a 잔여 이슈: 1턴 방어막 수명 정책** | **2b에서는 기존 2a 동작 유지 (미변경)** | "다음 적 공격 1회 흡수" vs "턴 단위 유지"는 별도 확인 후 일괄 수정 권장 |
| **4. 2b-2 테스트 스킬 노출 방식** | 기존 4슬롯 파티 외에 **상단 테스트 바에 파티 프리셋(기본 / 지연+방해정지) 전환** 추가 | Slice 3 덱 스왑 전까지 임시로 2b-2 스킬을 체험하기 위한 최소 UI |

## Slice 2b 구현에 바로 들어가거나, 다음 단계를 함께 준비해 볼까요?
- Slice 2b-1 코딩 에이전트용 작업 지시서(타입·이벤트·프리셋 수치 포함) 작성하기
- 2a에서 남은 1턴 방어막 수명과 IDLE 스킬 타이머 시작 정책 정리하기
- Slice 2c(리더 스킬 훅과 헤드리스 계약 밸런스 하네스) 미리 설계하기
