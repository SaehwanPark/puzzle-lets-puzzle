# Changelog

버전 형식은 `a.b.c`를 따른다. 상세 규칙은 [docs/conventions/workflow-and-versioning.md](docs/conventions/workflow-and-versioning.md)를 본다.

- 코드베이스·런타임 수정 없음: 버전 변화 없음
- 수직 슬라이스 1개 완료: `c++`
- 엔드유저 기준 의미 있는 행동·경험 변화: `b++` (`c=0`)
- 메이저 릴리즈 변경: `a++` (`b=0`, `c=0`)

## `0.0.2` — 2026-12-29 (Slice 2a 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-slice2-answer.md`) 기반의 전투 규칙·지속 스킬·전투형 적 기믹 수직 슬라이스다. 합의된 전체 개발 로드맵이나 `[사용자 결정]`이 아니며, 모든 수치·임시 4유닛 파티·적 프리셋·모양 규칙은 `src/config/provisional.ts`에 `[PROVISIONAL]`로 격리했다. 기존 Slice 1 임시 규칙(`startTimerOnBoardMutation: true`, `skyfall: false`, `skyfallOffGravityMatchPolicy: 'clear-without-score'`)도 임시 상태로 유지한다.

- 순수 TypeScript 도메인 확장 (`src/domain/`, 브라우저/외부 import 0건):
  - `attributes.ts`: 5속성(`fire`, `water`, `wood`, `light`, `dark`) + 회복 상성 순환(`불 → 목 → 물 → 불`, `빛 ↔ 암`)
  - `shapes.ts`: 6종 모양 판정(`two_way`, `row`, `l_shape`, `cross`, `square_3x3`, `vertical_heal`). 기본값 `[PROVISIONAL]`: `two_way`/`l_shape`/`cross`는 정확 위상, `square_3x3`/`row`/`vertical_heal`은 `shapeOverlapMode: 'containment'` 포함 판정
  - `resolution.ts`: 결정론적 6단계 해결 파이프라인(모양 태깅 → 전역 보정 → 주/부속성 카운트업 스냅샷/패킷 → 회복·방어막 선적용 → 주 0→3 / 부 0→3 기믹 우선순위 평가(`BYPASS_ABSORB` → 흡수 → 무효 → 근성) → `vertical_heal` 고정 추가타)
  - `types.ts`·`matching.ts`·`movement.ts`·`skills.ts`·`turn.ts`·`reducer.ts`: 이동 중 지속 스킬(`BRUSH_PAINT`, `TIME_SCALE`, `BYPASS_ABSORB`, `CONVERT_AND_SHIELD`), 유한 턴 흡수 기믹 만료, 실제 `dtMs` 기반 버프 만료(슬로우 중 무한 버그 방지), 리필 시 신규 드롭 최소 회복 보정 훅(`minHealOrbsAfterRefill`), 적 프리셋 전환(`SWITCH_ENEMY_PRESET`)
- `src/config/provisional.ts`: 임시 4유닛 파티(`Q/W/E/R` 주/부속성, 모든 5속성 커버), 테스트용 적 프리셋 4종(`기본`/`콤보 흡수`/`대미지 무효`/`속성 흡수+근성`), 속성 배수·부속성 계수·모양 배수·`shapeOverlapMode`·`voidPierceScope`·`brushPaintTarget` 격리.
- 어댑터 확장 (`src/adapters/`):
  - Canvas 2D: 적 속성 색조 및 기믹 아우라(무효 육각 방벽·콤보/속성 흡수 링·근성 아크), `BRUSH_PAINT` 커서 링 및 `TIME_SCALE` 타이머 테두리/하단 실시간 버프 바(질주 중 DOM 업데이트 없음), 모양 외곽선 플래시·짧은 태그, 파티 카드에서 쏘는 지연 투사체(`hit`/`voided`/`absorbed`/`follow_up`)
  - 최소 DOM: 상단 적 프리셋 4종 전환 바, 적 속성 배지·HP바 근성 눈금 핀·기믹 뱃지(최대 3개, 호버 1줄 파훼법 툴팁), 만화 말풍선 리액션, 좌측 하단 파티 카드 주/부속성 2색 분할·대미지 카운트업 팝업(`UNIT_COUNTUP_STEP` 동기화)
  - Web Audio: 모양 완성 레이어 SFX, 붓질/무효/흡수/추가타/방어막 효과음 추가
- Vitest 핵심 계약 테스트 4종 추가(`tests/{attributes,shapes,resolution,duration-skills}.test.ts`) 및 `tests/domain.contract.test.ts` 갱신(총 5파일 22테스트).

### 리뷰 반영 수정 (`0.0.2` 유지)

- `DAMAGE_VOID` 무효 판정 및 `piercedVoidAny` 관통 표시 기준을 `effectiveDamage`(상성·방어 반영값)에서 `packet.rawDamage >= damageVoid.threshold`로 수정해 `[Gemini 제안]` 명세(`docs/advisor/gemini-slice2-answer.md` 3-2절) 및 카드 표시 수치와 일치시킴(실제 타격 피해량 계산은 유지).
- `Space` 부유 착지(`PHASE_LANDED`: 부유 시작 즉시 착지, 부유 해제 착지, 게이지 소진 자동 착지, 릴리즈·시간 종료 자동 착지)로 실제 두 칸이 교환될 때도 일반 스왑과 동일하게 `BRUSH_PAINT` 덧칠 및 `ORB_PAINTED` 이벤트를 발행하도록 수정(제자리 착지·중간 통과 칸은 칠하지 않음).
- `DAMAGE_VOID` 기준 불변성·`piercedVoidAny` 및 부유 착지 `BRUSH_PAINT` 계약 테스트 추가, `AGENTS.md`의 진행 중 표현 정비.

## `0.0.1` — 2026-12-28 (Slice 1 프로토타입)

> `[Gemini 제안]` 로드맵(`docs/advisor/gemini-roadmap-proposal.md`) 기반의 첫 수직 슬라이스다. 미확정 기술 스택(Three.js, PixiJS, React, Svelte)을 고정하지 않고 임시 설정은 `src/config/provisional.ts`로 격리했다.

- 순수 TypeScript 도메인 코어 추가: `src/domain/{types,rng,board,turn,reducer}.ts`
  - `tsconfig.domain.json`(`DOM` lib 제외) 및 ESLint 규칙으로 브라우저/외부 import 차단
  - 결정론적 보드 생성(초기 3매치 없음), ID 보존 스왑/부유/2×2 회전, `Shift` 대각선 잠금, 연결 컴포넌트 매칭(L/T/십자 병합), 턴 상태 머신(첫 이동 전 타이머 정지, 클린 피니시, 순차 1-based 콤보 이벤트)
- 포트/어댑터 분리 및 임시 셸 구현:
  - `src/adapters/canvas2d/`: 적 왼쪽 · 퍼즐 오른쪽(`사용자 결정`) 레이아웃, 6속성 고유 실루엣 보석 드롭, 타이머 빛 띠, Space 부유 원호, 2×2 코너 브래킷, 탄환/파티클/플로팅 텍스트 풀
  - `src/adapters/dom/`: 이벤트 기반 만화 말풍선, 적/플레이어 HP바, 클릭 토글/드래그 홀드 전환 버튼, 음소거/재시작, 임시 Q/W/E/R 슬롯 UI
  - `src/adapters/input/`: `PointerEvent.getCoalescedEvents()` 기반 고속 포인터 보간, 우클릭 컨텍스트 메뉴 차단, `Shift`/`Space`/`QWER` 입력 번역
  - `src/adapters/webAudio/`: 펜타토닉 상승 콤보 멜로디 및 조작/타격 SFX 신스
- Vitest 핵심 도메인 계약 테스트 5종(`tests/domain.contract.test.ts`) 추가.
- 패키지 관리자를 `npm`으로 선택하고 `AGENTS.md`·`README.md`에 실제 검증/실행 명령을 기록했다.

### 리뷰 반영 수정 (`0.0.1` 유지)

- 부유 중 `hoverAnchor` 기준으로 `E` 색 변환 및 2×2 회전 좌표를 갱신해 착지 시 들고 있던 드롭을 유지.
- 임시 규칙(`startTimerOnBoardMutation: true`, `[PROVISIONAL]`): 첫 이동 전 2×2 회전·든 드롭 색 변환 등 보드를 바꾸는 첫 행동에서 타이머 시작(`IDLE` 회전 시 `held: null`로 커서 고정 방지). Turn 3 `[Gemini 제안]`(첫 교환 시작)과의 차이는 `docs/01-concept-and-controls.md`와 `docs/07-decisions-and-open-questions.md`에 임시 규칙으로 명시.
- 들고 있지 않은 상태(`IDLE`, `MOVING`+`held: null`)에서 `E` 변환 스킬이 보드 중앙을 바꾸거나 타이머를 시작하던 문제를 수정해 대상이 없을 때는 아무 변화·쿨타임 소모 없이 무시.
- 효과가 없는 스킬(`Q`/`W` 타이머 정지 상태, 부유 게이지 가득 참, 대상 없음/이미 같은 색으로 변환, 배수 `<= 1`)은 쿨타임을 소모하지 않음.
- 입력 보강: 회전 직후 같은 칸 안 미세 이동 시 되돌림 방지(`lastPointerCell`), 부유 중 창 포커스 상실(`blur`) 시 자동 착지, `window` 전역 우클릭 메뉴 차단, 보드 밖 좌클릭으로 든 드롭 놓기 허용.
- `skyfall: false`일 때 기존 드롭 색을 바꾸던 중력 매칭 해소 로직(`breakGravityMatches`)을 제거하고, 한 턴 점수·콤보는 플레이어가 짠 판의 매칭만 반영하도록 유지. 중력 후 남은 매칭은 임시 규칙(`skyfallOffGravityMatchPolicy: 'clear-without-score'`, `[PROVISIONAL]`)으로 점수·콤보 없이 제거·재보충해 다음 턴으로 새지 않게 처리(`docs/03-pad-rules.md`·`docs/07-decisions-and-open-questions.md` 반영).
- `cleanFinishBonusPerStep`을 `src/config/provisional.ts`로 이동하고 `KeyBindings` 타입을 일반화해 DOM 키 칩이 설정을 읽도록 수정.
- 재시작 시 이전 판의 시각 효과(파티클/탄환/텍스트/하이라이트/궤적/흔들림)를 초기화(`renderer.reset()`).
- 큰 파일 역할 분리: `board.ts` → `board.ts` + `matching.ts`, `reducer.ts` → `reducer.ts` + `movement.ts` + `skills.ts`, `canvasRenderer.ts` → `canvasRenderer.ts` + `effects.ts` + `drawEnemy.ts` + `drawBoard.ts`.
- 계약 테스트 8종으로 갱신 및 `docs/conventions/workflow-and-versioning.md`·`AGENTS.md`·`README.md` 표현 동기화.

## Unreleased (기준선 `0.0.0`)

설계 참조 문서(`docs/`), 저장소 규칙, 에이전트 스킬 정리 단계.
