확정된 요구사항과 미확정 가설이 섞인 상태에서 기술 스택이나 수치부터 못 박으면, 첫 플레이테스트에서 조작감이 틀어질 때 렌더러·UI·도메인을 통째로 뜯어고쳐야 합니다. 따라서 ‘최후의 책임 시점(Last Responsible Moment)’ 원칙을 적용해, 순수 TypeScript 도메인 코어 + 포트/어댑터 분리 + 무프레임워크 임시 셸로 먼저 착수하고, 플레이 가능한 빌드로 검증한 뒤 결정 게이트(Decision Gate)를 통과하는 로드맵을 제안합니다.

## 0. 전제 경계선: 확정된 제약 vs. 미확정 가설

구현 에이전트가 기존 대화의 제안을 확정 스펙으로 오해하지 않도록 경계를 먼저 고정합니다.

| 구분 | 항목 | 아키텍처 처리 방식 |
|---|---|---|
| 사용자 확정 | PC 브라우저 실시간 양손 조작 로그라이트 퍼즐 액션 / TypeScript / 층 등반 + 3중 택1 + PvZ식 보관함·출전 덱 스왑 / 퍼드 핵심(속성·스킬·적 기믹·덱빌딩) 계승 및 충돌 요소만 수정·제거 / "불합리하게 약하지 않음" 최우선 / 좌측 적(가벼운 애니 + 만화 말풍선)·우측 퍼즐 / 콤보별 멜로디 / 최상위 인디급 비주얼 목표 | 도메인 모델과 포트 인터페이스의 불변 계약(Invariant)으로 반영 |
| 미확정 (Gemini 제안 또는 질문 단계) | 2.5D(Blender .glb → Three.js) vs 2D(PixiJS) / React vs Svelte / 보드 크기(6×5 등)·15층·16기·수치 공식·리더 슬롯 규칙·보상 공백·보관함 초과·유물·히트스톱·가제·구체적 키 바인딩 | 어댑터 경계 뒤로 격리하거나 src/config/provisional.ts의 교체 가능한 임시 설정값으로만 주입 |
| 환경 사실 | 로컬에 Blender 5.3.1 CLI 설치됨 | 파이프라인 확정 전까지 의존하지 않음 (Gate B 통과 시에만 활성화) |

## 1. 미확정 선택을 미루고 시작하는 개발 순서

핵심 전략은 Hexagonal Architecture(Ports & Adapters) + Functional Core, Imperative Shell입니다.

도메인 코어 (src/domain/)는 렌더링·UI·오디오·브라우저 API를 일절 import하지 않습니다. 보드 크기, 타이머, 조작 의도(Intent), 속성, 콤보 규칙은 모두 순수 데이터와 설정 타입(ProvisionalConfig)으로 주입받습니다.

포트 (src/ports/)가 화면·입력·오디오를 추상화합니다. 코어는 매 변화마다 불변 스냅샷(GameState)과 도메인 이벤트 목록(readonly DomainEvent[])만 반환합니다.

- StageRendererPort: Canvas 2D → 추후 Three.js 2.5D 또는 PixiJS 2D로 도메인 수정 0줄로 교체 가능
- OverlayUiPort: 순수 HTML/DOM → 추후 React 또는 Svelte로 도메인 수정 0줄로 교체 가능
- AudioPort: Web Audio API 신스(콤보 멜로디)가 ComboResolved 이벤트를 구독

Slice 1~2는 Vite + TypeScript + Vanilla Canvas 2D + 최소 DOM만으로 실행합니다.

이유: 이 프로젝트의 최대 리스크는 “Three.js냐 PixiJS냐”가 아니라 “PC 마우스+키보드 양손 실시간 퍼즐이 실제로 손맛이 있는가, 퍼드 규칙과 충돌 없이 굴러가는가”입니다. 무거운 스택을 들이기 전에 손맛과 규칙을 먼저 증명합니다.

```plaintext
[Slice 1] 양손 조작 · 좌/우 화면 · 콤보 멜로디 (Vanilla Canvas 2D + DOM)
    ↓  (손맛·조작 모델 검증)
[Slice 2] 퍼드 전투 규칙(속성·모양·실시간 스킬·기믹) + 계약 밸런스 하네스
    ↓
──▶ [Decision Gate A: UI 프레임워크(React/Svelte) + 런/덱/보상 규칙 확정] ──
    ↓
[Slice 3] PvZ식 정찰·덱 스왑 · 층 등반 · 3중 택1 루프 완성
    ↓
──▶ [Decision Gate B: 2.5D(Blender+Three.js) vs 2D(PixiJS) 시각 스파이크 & 확정] ──
    ↓
[Slice 4] 프로덕션 렌더러 교체 · 적 애니/만화 말풍선 · 최상위 인디급 AV 폴리싱
    ↓
──▶ [Decision Gate C: 총 층수 · 유닛풀 · 진화/유물 · 최종 수치 정책 확정] ──
    ↓
[Slice 5] 콘텐츠 확장 · 시너지/구제 메커니즘 · "불합리한 약함 0" 검증 패스
```

## 2. 수직 슬라이스 분할 (What / How / Why / 완료 기준)

모든 슬라이스는 브라우저에서 끝단까지(입력 → 도메인 상태 전이 → 좌/우 화면 + 사운드 피드백) 직접 플레이·관찰 가능한 수직 단위로 자르며, 각 슬라이스 착수 직후(스캐폴딩 + 도메인 계약 타입 단계) WIP PR을 조기 오픈해 설계 방향을 커밋 단위로 공유합니다.

### Slice 1 — 코어 손맛 & 좌/우 전투 시드 (Core Manipulation & Audio Loop)

**무엇 (What):** 우측 퍼즐 보드에서 마우스+키보드 양손 조작으로 드롭을 실시간 이동하고, 턴 종료 시 매칭·연쇄가 판정되어 좌측 더미 적의 HP가 깎이며(간단한 바운스 + 만화 말풍선), 콤보마다 음계가 상승하는 멜로디가 울리는 단일 전투 루프.

**어떻게 (How):** 순수 함수형 src/domain/board·src/domain/turn 코어를 작성하고, Vanilla Canvas 2D 어댑터 + Web Audio 펜타토닉 멜로디 어댑터 + 최소 HTML 말풍선 오버레이로 연결. 보드 크기·타이머·키 바인딩은 전부 provisional.ts로 격리.

**왜 (Why):** 터치 포팅이 아닌 PC 양손 조작의 손맛, 좌/우 시선 흐름, 콤보 멜로디의 리듬감이라는 가장 큰 리스크를 기술 부채 0 상태로 1주 내 검증하기 위함.

**완료 기준 (DoD):**

- 브라우저에서 좌(적+말풍선) / 우(보드) 레이아웃으로 1턴 이상 연속 플레이 가능.
- 양손 조작(마우스 이동 + 보조 키 modifier + 실시간 스킬 슬롯 트리거)이 지연 없이 동작.
- 콤보 수에 따라 구분되는 멜로디와 피격 반응(적 바운스 + 말풍선 변화)이 이벤트 기반으로 동기화.
- 보드 매칭·연결 판정·턴 상태 머신의 핵심 계약 유닛테스트 통과.
- src/domain/ 내에 브라우저·DOM·Canvas import 0건 (eslint 또는 TS project reference로 강제).

### Slice 2 — 퍼드 전투 문법 & 실시간 기믹 충돌 해소 (PAD Combat Core)

**무엇 (What):** 5속성+회복, 상성, 주/부속성 대미지 계산, 퍼드형 모양 판정(4개 연결·가로줄·L자·십자·정사각형·세로 회복 등 설정 가능), 이동 중 발동하는 실시간 스킬, 그리고 퍼드 핵심 적 기믹(콤보 흡수·무효·근성·보드 방해)이 양손 조작으로 능동 파훼되는 전투 1판.

**어떻게 (How):** 모든 스킬·기믹을 순수 함수 파이프라인(Modifier / Effect Reducer)으로 모델링. 퍼드식 카드 대미지 카운트업(좌측 하단)과 적 HP바 정보(턴 카운터·속성·임계 표기)를 어댑터에 추가.

**왜 (Why):** “퍼드 룰을 거의 유지하되 새 조작과 충돌하는 부분만 고친다”는 핵심 명제를 실제 플레이로 검증하고, 조작으로 기믹을 넘기는 감각이 억지스럽지 않은지 확인하기 위함.

**완료 기준 (DoD):**

- 속성 상성·모양 보너스·적 기믹 3종 이상이 도메인 파이프라인으로 동작하고, 각각 대응 조작 또는 스킬로 돌파 가능.
- 좌측 하단 파티 슬롯 위 대미지 카운트업 및 적 상태 예고 UI가 이벤트 타임라인으로 재생.
- 대미지·기믹 판정의 결정론적 계약 테스트 통과(동일 입력/시드 → 동일 결과 100%).

### Slice 3 — PvZ식 정찰·덱 스왑 & 로그라이트 런 루프 (Roguelite Loop) — Gate A 이후

**무엇 (What):** 층 등반(시드 기반 런), 전투 전 적·기믹 정찰 화면, 보관함 ↔ 출전 덱 실시간 스왑, 일정 층 클리어 후 3중 택1 유닛 영입, 패배/클리어 후 새 런 재시작까지 이어지는 전체 메타 루프.

**어떻게 (How):** Gate A에서 확정된 UI 프레임워크(React 또는 Svelte)로 오버레이 레이어를 구축해 src/domain/run 상태와 단방향 바인딩. 전투 중에는 오버레이 리렌더를 차단해 퍼즐 프레임 드롭 방지.

**왜 (Why):** PvZ식 맞춤 덱 편성과 3중 택1이 실제로 “매 층 덱을 갈아 끼우는 재미”를 만드는지 검증하기 위함.

**완료 기준 (DoD):**

- 시작 → 정찰/덱 스왑 → 전투 → 3중 택1 영입 → 다음 층 → 런 종료까지 막힘없이 완주 가능.
- 덱 구성 변경이 다음 층 전투 스냅샷에 즉시 반영되며, 직전 층 기믹 예고와 실제 전투 기믹이 100% 일치.
- 런 전이(층 이동·드래프트·스왑 불변식: 중복 출전 금지, 보관함 제약 등) 계약 테스트 통과.

### Slice 4 — 비주얼 스파이크 & 프로덕션 렌더러 교체 (Indie-Grade Visuals) — Gate B 이후

**무엇 (What):** 임시 Canvas 2D 렌더러를 Gate B에서 확정된 프로덕션 렌더러(예: Three.js 2.5D + Blender .glb 또는 PixiJS v8 2D/2.5D)로 무중단 교체하고, 가벼운 적 애니메이션·만화 말풍선(표정/테두리 분기)·드롭 질감·이펙트·적응형 오디오를 최상위 인디 수준으로 끌어올림.

**어떻게 (How):** 먼저 1~2일짜리 비주얼 스파이크 브랜치로 적 1기 + 보드 1판의 아트 톤·성능(60fps+)·조작 정밀도(원근 오차 없음)를 실측한 뒤 본 슬라이스 착수. 기존 StageRendererPort 구현체만 교체.

**왜 (Why):** 도메인 안정화 후 비주얼에 집중 투자해야 아트 파이프라인 재작업 비용을 최소화할 수 있기 때문.

**완료 기준 (DoD):**

- src/domain/ 변경 없이 렌더러 어댑터 교체만으로 Slice 3의 전체 런이 그대로 동작.
- 마우스 입력 지연 및 대각선 판정 정밀도가 Slice 1 대비 저하되지 않음.
- 적 4상태(대기·예고·피격·격파) 애니메이션 + 감정별 만화 말풍선 + 콤보 상승 연출이 60fps 이상 안정 유지.

### Slice 5 — 시너지·구제 메커니즘 & ‘불합리한 약함 0’ 밸런스 패스 — Gate C 이후

**무엇 (What):** 확정된 총 층수·유닛풀·성장(진화/강화 등) 콘텐츠를 채우고, 최악의 드래프트 조합에서도 클리어 가능한 밸런스를 정량·정성으로 검증.

**어떻게 (How):** 순수 TS 도메인을 Node.js에서 헤드리스로 돌리는 조합 시뮬레이션 하네스(랜덤/최악 드래프트 덱 vs 층별 기믹 체크)를 구축해 저점 붕괴 조합을 수치로 검출·조정.

**왜 (Why):** 사용자의 밸런스 최우선 기준(“어떤 조합에서도 불합리하게 약하지 않게”)을 감이 아니라 도메인 계약과 데이터로 보증하기 위함.

**완료 기준 (DoD):**

- 모든 스타터 및 저시너지 조합이 보스 기믹에 완전 봉쇄(Soft-lock)되지 않음을 헤드리스 시뮬레이션으로 검증.
- 전체 런 완주 플레이테스트에서 데드락·불합리한 즉사 구간 0건.

## 3. 첫 번째 슬라이스(Slice 1) 구현 착수 명세

구현 에이전트가 puzzle-lets-puzzle 저장소에서 바로 브랜치를 따고 WIP PR을 열 수 있는 수준으로 구체화합니다. 단, 미정 항목은 전부 [PROVISIONAL]로 격리해 추후 1개 파일 수정으로 바꿀 수 있게 설계합니다.

### 3-1. 저장소 구조 및 의존성 방향 규칙

```
puzzle-lets-puzzle/
├── package.json                  # Vite + TypeScript + Vitest (UI/3D 프레임워크 없음)
├── tsconfig.json                 # strict: true, noUncheckedIndexedAccess: true
└── src/
    ├── config/
    │   └── provisional.ts        # [PROVISIONAL] 보드 크기, 타이머, 키맵, 더미 적 수치 전부 격리
    ├── domain/                   # 순수 TS + 함수형 (DOM/Canvas/Audio import 절대 금지)
    │   ├── types.ts              # Branded IDs, GridCoord, Orb, ControlIntent, DomainEvent
    │   ├── rng.ts                # 결정론적 PRNG (Mulberry32 등 순수 상태 반환형)
    │   ├── board.ts              # 보드 생성, 스왑/부유/회전 순수 변환, 연결 컴포넌트 매칭
    │   ├── turn.ts               # 턴 상태 머신 (Idle -> Aiming -> Moving -> Resolving -> EnemyTurn)
    │   └── reducer.ts            # (state, action, config) => { state, events } 단일 진입점
    ├── ports/                    # 외부 세계와의 계약 인터페이스
    │   ├── renderer.ts           # StageRendererPort (render(state, frameDt), onEvents(events))
    │   ├── audio.ts              # AudioPort (handleEvents(events))
    │   └── input.ts              # InputTranslator (Browser Event -> ControlIntent)
    ├── adapters/                 # Slice 1용 가벼운 교체형 구현체
    │   ├── canvas2d/             # 좌측 적(바운스) + 우측 보드 + 커서 HUD 렌더러
    │   ├── dom/                  # 좌측 적 만화 말풍선 + 임시 디버그/조작 안내 바
    │   ├── input/                # PointerEvent(getCoalescedEvents) + Keyboard -> ControlIntent
    │   └── webAudio/             # Web Audio API 콤보 상승 멜로디 + 스왑/완료 SFX
    └── main.ts                   # Composition Root (임시 설정 조립 & RAF 루프)
```

의존성 규칙: adapters → ports → domain ← config. domain은 오직 자신과 표준 TypeScript 타입만 참조합니다.

### 3-2. 핵심 도메인 타입 & 순수 함수 계약 (Type-Driven)

미정 사항을 타입에 하드코딩하지 않도록 유연한 대수적 데이터 타입(ADT)으로 정의합니다.

```typescript
// src/domain/types.ts

export type OrbColor = 'fire' | 'water' | 'wood' | 'light' | 'dark' | 'heal';

export interface GridCoord {
  readonly row: number;
  readonly col: number;
}

export interface BoardDimensions {
  readonly rows: number; // [PROVISIONAL] 예: 5 (config에서 주입, 코어는 임의 크기 지원)
  readonly cols: number; // [PROVISIONAL] 예: 6
}

export interface Orb {
  readonly id: string;
  readonly color: OrbColor;
  readonly enhanced: boolean;
}

// 키보드/마우스 물리 입력을 도메인 의도(Intent)로 추상화 → 키 바인딩 변경과 분리
export type ControlIntent =
  | { readonly type: 'GRAB_OR_RELEASE'; readonly at: GridCoord }
  | { readonly type: 'MOVE_CURSOR'; readonly at: GridCoord; readonly diagonalLock: boolean; readonly phaseHover: boolean }
  | { readonly type: 'AUX_ROTATE_2X2'; readonly anchor: GridCoord } // [PROVISIONAL] 보조 액션 실험용
  | { readonly type: 'TRIGGER_SKILL_SLOT'; readonly slotIndex: number }
  | { readonly type: 'TICK'; readonly dtMs: number };

export type TurnPhase =
  | { readonly kind: 'IDLE' }
  | { readonly kind: 'HOLDING'; readonly held: GridCoord; readonly startedTimer: boolean }
  | { readonly kind: 'MOVING'; readonly held: GridCoord; readonly remainingMs: number; readonly hoverGauge: number }
  | { readonly kind: 'RESOLVING' }
  | { readonly kind: 'ENEMY_ACTING' };

export interface MatchCluster {
  readonly color: OrbColor;
  readonly cells: readonly GridCoord[];
}

// 어댑터(렌더러, 말풍선, 콤보 멜로디)가 구독하는 순수 도메인 이벤트
export type DomainEvent =
  | { readonly type: 'ORB_SWAPPED'; readonly from: GridCoord; readonly to: GridCoord }
  | { readonly type: 'PHASE_LANDED'; readonly from: GridCoord; readonly to: GridCoord }
  | { readonly type: 'TURN_ENDED'; readonly cleanFinish: boolean; readonly remainingMs: number }
  | { readonly type: 'COMBO_RESOLVED'; readonly comboIndex: number; readonly cluster: MatchCluster }
  | { readonly type: 'ENEMY_DAMAGED'; readonly amount: number; readonly totalCombos: number }
  | { readonly type: 'ENEMY_SPEECH'; readonly tone: 'normal' | 'alert' | 'hurt'; readonly textKey: string };

export interface TransitionResult<S> {
  readonly state: S;
  readonly events: readonly DomainEvent[];
}
```

### 3-3. Slice 1 임시 설정 파일 (src/config/provisional.ts)

미정 수치를 코드 곳곳에 흩뿌리지 않고 한 곳에 모아 “실험용 임시값”임을 주석과 타입으로 명시합니다.

- board: { rows: 5, cols: 6 } (임시값 — 7×6 확장 가능 구조)
- turnDurationMs: 8000 (임시값 — 첫 이동 전까지는 타이머 정지)
- grabMode: 'toggle' | 'hold' (임시값 기본 'toggle', 화면 상단 작은 토글로 두 손맛을 바로 비교 가능하게 제공)
- skyfall: false (임시값 — 낙차 없는 순수 보드 판정 기준, 플래그로 전환 가능)
- keyBindings: { diagonalLock: 'Shift', phaseHover: 'Space', rotate: 'RightClick', skills: ['KeyQ', 'KeyW', 'KeyE', 'KeyR'] } (임시값 — 전부 교체 가능)
- dummyEnemy: { maxHp: 1000, attackIntervalTurns: 2, attackDamage: 15 } (Slice 1 더미 적)

### 3-4. 계약 기반 유닛테스트 범위 (과도하게 쓰지 않기)

구현 세부(내부 루프, 픽셀 좌표, 오디오 노드 호출 횟수)는 테스트하지 않습니다. 도메인 불변식(Contract) 5가지만 Vitest로 작성합니다.

- 초기 보드 불변식: createInitialBoard(dims, seed)는 지정된 크기를 가지며, 초기 상태에서 즉시 터지는 3매치가 없고, 같은 시드면 완전히 동일한 보드를 반환한다.
- 이동/교환 보존 불변식: 일반 스왑과 부유 착지 후 보드의 모든 Orb.id 집합은 손실·중복 없이 정확히 보존된다.
- 대각선 잠금 계약: diagonalLock: true일 때 직교 인접 칸 이동은 무시되고 대각선 인접 칸만 교환된다.
- 매칭/연결 판정 계약: 가로·세로 3개 이상 연결된 동일 색상은 정확히 하나의 MatchCluster로 병합(L자·T자·십자 포함)되며, 2개 이하는 매칭되지 않는다.
- 턴 종료 및 타이머 계약: 드롭을 잡기만(HOLDING) 했을 때는 TICK으로 타이머가 줄지 않으며, 첫 이동 후 시간이 0이 되거나 수동 해제 시 RESOLVING으로 전이하고 COMBO_RESOLVED 이벤트가 1부터 순차 인덱스로 발행된다.

### 3-5. 구현 에이전트 작업 순서 & 조기 WIP PR 전략

1. Commit 1 (스캐폴딩 + WIP PR 오픈): Vite + TS + Vitest 초기화, 폴더 구조, domain/types.ts, ports/*, config/provisional.ts 작성 → 이 시점에 Draft / WIP PR 즉시 오픈 (PR 본문에 확정 사항 vs [PROVISIONAL] 목록 명시).
2. Commit 2 (순수 도메인 + 계약 테스트): rng.ts, board.ts, turn.ts, reducer.ts 구현 및 5개 계약 테스트 통과 확인.
3. Commit 3 (입력 & 좌/우 Canvas 2D 어댑터): getCoalescedEvents() 기반 마우스 입력 + 우측 보드 드롭 렌더링 + 좌측 더미 적(호흡/피격 바운스) + DOM 만화 말풍선 연결.
4. Commit 4 (콤보 멜로디 Web Audio 어댑터): COMBO_RESOLVED(comboIndex)에 연동되는 상승 음계 멜로디 + 이동/클린 피니시 SFX 연결 → WIP 해제 및 플레이테스트 리뷰 요청.

## 4. 사용자 확인이 꼭 필요한 결정 목록 (Decision Gates)

모든 결정을 지금 당장 내릴 필요는 없습니다. 언제 결정해야 병목이 없는지 시점별로 분리했습니다.

### A. Slice 1 착수 직전 또는 WIP PR 리뷰 중 확인하면 좋은 항목 (경량)

- 기본 조작 가설 우선순위: 클릭 토글 잡기 + Shift 대각선 + Space 부유 + 우클릭 회전을 Slice 1 실험 기본값으로 둘지, 아니면 다른 왼손 조작 조합을 먼저 시험하고 싶은지 (어차피 provisional.ts와 ControlIntent로 분리되므로, WIP PR을 직접 만져본 뒤 바꿔도 비용이 거의 없습니다).
- 패키지 매니저: 저장소에 이미 정해진 도구(pnpm / npm / bun)가 있는지.

### B. Slice 3(로그라이트 메타 루프) 진입 전 필수 확정 — Decision Gate A

- UI 프레임워크 선택: React vs Svelte (또는 순수 DOM 유지). PvZ식 드래그·스왑 덱 편성과 3중 택1, 툴팁 UI가 본격적으로 들어가기 직전에 확정해야 재작업이 없습니다.
- 덱·보관함·리더 핵심 규칙:
  - 출전 슬롯 수(예: 4칸)와 리더 슬롯 유무(맨 왼쪽 고정 vs 별도 지정 vs 리더 스킬 없음)
  - 보관함 상한 유무 및 초과 시 처리(교체/폐기/무제한)
  - 3중 택1 유닛 영입 주기(매 층 vs 특정 층) 및 영입이 없는 층의 보상 공백 채우기(강화·회복·진화·유물 중 무엇을 둘지)

### C. Slice 4(비주얼 프로덕션) 진입 전 필수 확정 — Decision Gate B

- 렌더링 파이프라인 선택: 2.5D 실시간(Blender 5.3.1 CLI .glb → Three.js) vs 2.5D 프리렌더/노멀맵(Blender → PixiJS) vs 순수 2D(PixiJS + Spine/Rive).
- 아키텍트 권고: Slice 3 완료 후 바로 본 개발에 들어가지 말고, 2일짜리 소형 스파이크로 Three.js 2.5D(직교 카메라 + 보석 부유) 화면을 직접 띄워보고 최종 승인하는 것을 권장합니다.

### D. Slice 5(콘텐츠 & 밸런스) 진입 전 필수 확정 — Decision Gate C

- 런 볼륨 & 성장 축: 총 층수, 기본 보드 크기(및 7×6 확장 기믹 채택 여부), 목표 유닛풀 규모, 진화 분기 및 유물 시스템 채택 여부.
- 전투 감각 세부 규칙: 낙차 콤보(Skyfall) 기본 ON/OFF, 히트스톱 적용 여부, 가제(프로젝트명).

이 로드맵대로 가면 미확정 스택(Three.js/PixiJS, React/Svelte)이나 수치 논쟁으로 한 줄도 못 쓰는 상태를 피하고, 오늘 당장 puzzle-lets-puzzle에 Slice 1 WIP PR을 열어 PC 양손 퍼즐의 손맛과 좌/우 화면·콤보 멜로디부터 실물로 검증할 수 있습니다.

Slice 1 착수나 의사결정 정리를 위해 바로 이어갈 수 있는 작업입니다:
- Slice 1 구현 에이전트용 작업 지시서(Issue/PR 템플릿 포함) 작성하기
- Gate A·B·C 결정을 돕는 간결한 의사결정 기록(ADR) 초안 만들기
- Slice 2의 퍼드 기믹·속성·실시간 스킬 도메인 모델 미리 설계하기
