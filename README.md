# 퍼즐좋아퍼즐

PC 마우스·키보드 환경에 맞춰 재해석하는 **실시간 양손 조작 로그라이트 퍼즐 액션 게임** 저장소입니다.

> **현재 상태 (`0.0.15`):** 사용자 결정(렌더러: **2.5D Blender `.glb` + Three.js WebGL2 기본**, UI 프레임워크: **Svelte 5 Runes**) 및 웹 Gemini 조언가가 제안한 Slice 4b([docs/advisor/gemini-next-after-3d-answer.md](docs/advisor/gemini-next-after-3d-answer.md) 3절, `[Gemini 제안]`)를 반영해 **`@sveltejs/vite-plugin-svelte` + Svelte 5(Runes) 오버레이 어댑터(`src/adapters/svelte/`)**를 도입하고 레거시 Vanilla DOM 오버레이(`src/adapters/dom/`)를 제거했습니다. 앱 셸/상단 바(모드 전환, 5층 진행 바 — `EVOLVE_REWARD` `4F ✓` 버그 수정, 샌드박스 프리셋, 취약 시나리오/약한 런 북마크 로더, 잡기 모드, 음소거, 재시작), 결과(`RUN_VICTORY`/`RUN_DEFEAT`), 보너스, 드래프트, A/B 진화 비교(공통 `UnitCard.svelte` 재사용), 정찰/덱 스왑(`ScoutView.svelte`/`MiniBoard.svelte`), 3D 적 머리 좌표에 투영되는 2D SVG 만화 말풍선(`SpeechBubble.svelte`, 시트 2 기준), 하단 `Q/W/E/R` 파티 카드(`PartyDock.svelte`)가 모두 Svelte로 동작합니다. `StageRendererPort`에는 선택적 `getEnemySpeechAnchor?()`만 추가했고, `MOVING` 질주 중에는 매 프레임 Svelte 상태를 갱신하지 않아 중반부 DOM 변경 0건을 확인했습니다. `src/domain/`, `src/domain/run/`, `src/config/provisional.ts`, 기존 `src/sim` 및 게이트 판정 코드는 수정하지 않았고(0줄 변경), `?renderer=2d` Canvas 2D 비교 경로와 `src/adapters/canvas2d/`는 유지(Slice 4c 제거 예정)합니다.

## 빠른 실행

```bash
npm install
npm run dev
```

검증 명령: `npm run assets:build`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run sim:balance`, `npm run sim:run`. (빌드된 `.glb`가 커밋되어 있어 Blender 없이도 `npm run build` 가능.)
게임플레이 임시 설정(보드 크기, 타이머, 타이머 시작 규칙, `idleSkillStartsTimer`, 클린 피니시 보너스 증가량, 낙차 플래그, 키 바인딩, 파티 프리셋 3종(`기본`/`지연+방해정지`/`비시너지`), 임시 리더 아키타입 4종 및 `leaderPolicy`/`shieldStackMode`/`shieldExpiryPolicy`, 적 프리셋 8종, 5속성 배수, 모양 겹침/공용 판정 규칙, 방해 수치·정책, 밸런스 통과 기준 `balanceThresholds`(`maxFloor3PlusCollapseRate` 포함) 및 취약 시나리오 스냅샷 `PROVISIONAL_VULNERABLE_SCENARIOS`, 5층 보상 배치 `provisionalFloors`(4F `evolve_choice`)·`provisionalBonusPool`·`provisionalUnitPool`(10기)·`provisionalUnitEvolutions`(10기×A/B 20종)·`PROVISIONAL_RUN_CONFIG`)은 [src/config/provisional.ts](src/config/provisional.ts)에 격리되어 있습니다. 색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터(`src/adapters/`)에 둡니다.

## 확정된 방향 (`[사용자 결정]`)

[docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md)에 근거해 사용자가 직접 정한 방향만 적습니다.

- **핵심 장르/조작**: 실시간 양손 액션형(A안) PC 브라우저 로그라이트.
- **진행/덱빌딩**: 층 등반, 일정 층마다 3중 택1 유닛 영입, 보관함-출전 덱 스왑(식물 대 좀비 참고 제안).
- **퍼즐 규칙**: 퍼즐앤드래곤의 속성·스킬·적 기믹·덱빌딩 재미를 적극 계승하되 새 조작/룰에 맞지 않는 요소는 수정·제거.
- **밸런스 우선순위**: 어떤 조합에서도 "불합리하게 약하다/힘들다"는 느낌이 들지 않도록 진화 분기·시너지 안전장치 중시.
- **화면/연출/사운드**: **적 왼쪽 · 퍼즐 오른쪽** 배치, 콤보별 멜로디 구분 사운드, 가볍게 애니메이션되는 적 + 만화풍 말풍선, 퍼드에서 검증된 UI 계승.
- **기술 방향**: TypeScript 기반, 최상위 인디 게임 수준의 비주얼 지향.
- **렌더러 / UI 프레임워크 (Slice 4a 착수 결정, 2026-12-29)**: 프로덕션 렌더러는 **2.5D — Blender `.glb` + Three.js (WebGL2 기본)**, UI 프레임워크는 **Svelte**(Slice 4a에서는 Vanilla DOM 유지, Slice 4b에서 도입). `tools/blender/` 스크립트와 빌드된 경량 `public/assets/models/*.glb` 동시 커밋. 무드보드: [docs/visual/moodboard-a-25d.png](docs/visual/moodboard-a-25d.png).

## 미확정 / 제안 단계

아래 항목은 웹 Gemini 대화에서 제안되었거나 아직 결정되지 않았으며, 확정된 사양이나 로드맵이 아닙니다.

- 가제('글라이드 스파이어') vs 저장소명('퍼즐좋아퍼즐')
- 15층 구성, 16기 유닛풀, A/B 진화 세부 효과, 6×5 → 7×6 확장, 구체 수치/쿨타임/배수
- 개발 로드맵 (합의된 전체 로드맵 없음; Slice 4b/4c 이후 세부 범위 미정)

## 저장소 구성

| 경로 | 설명 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 코딩 에이전트 진입 문서(간결한 전역 규칙과 참조 링크) |
| [src/domain/](src/domain/) | 브라우저 의존 없는 순수 TS 퍼즐 코어(RNG, 보드, 매칭, 속성, 6종 모양, 리더 평가/슬롯/경감 합산, 보드 방해·예고, 6단계 해결 파이프라인, 실시간 버프·기믹, 리듀서) 및 순수 런 도메인([src/domain/run/](src/domain/run/): `run-types`, `run-draft`, `run-rewards`, `run-evolution`, `run-battle-bridge`, `run-reducer`) |
| [src/ports/](src/ports/) | 화면·오디오·입력·오버레이(`overlay.ts`) 포트 인터페이스 |
| [src/adapters/](src/adapters/) | 어댑터: **Three.js 2.5D 기본 렌더러(`three25d/`)**, **Svelte 5 오버레이(`svelte/`: `bridge.svelte.ts`, `svelteOverlay.ts`, `TopBar`/`AppShell`/`ScoutView`/`DraftView`/`BonusView`/`EvolveView`/`ResultView`/`BattleHud`/`PartyDock`/`SpeechBubble`/`UnitCard`)**, 비교용 Canvas 2D 렌더러(`canvas2d/`, `?renderer=2d`), `getCoalescedEvents` 입력(`input/`), Web Audio SFX(`webAudio/`) |
| [tools/blender/](tools/blender/) | Blender 5.3.1 CLI 절차적 `bpy` 스크립트 (`common/`, `build_gems.py`, `build_board.py`, `build_hazards.py`, `build_enemies.py`, `build_all.py`) → `public/assets/models/*.glb` 16종 결정론적 출력 |
| [src/dev/](src/dev/) | 개발 전용 결정론적 검증 훅(`runDebugHook.ts` — `import.meta.env.DEV && ?debug=1`일 때만 동적 로드, 프로덕션 번들·일반 플레이 미노출) |
| [src/sim/](src/sim/) | `[PROVISIONAL / Gemini 제안]` 결정론적 밸런스 하네스(기존 전투 봇 `board-scan`/`route-builder`/`profiles`/`policy`는 동결). `scripts/sim-balance.mjs`(`npm run sim:balance`)와 런 단위 시뮬레이션 [src/sim/run/](src/sim/run/) + `scripts/sim-run.mjs`(`npm run sim:run`: 4런 정책·하드 게이트 5개·진단 4개·취약 런 북마크) 제공 |
| [src/config/provisional.ts](src/config/provisional.ts) | `[PROVISIONAL]` 교체 가능한 임시 설정값(파티 프리셋 3종, 임시 리더 4종·정책, 적 프리셋 8종, 모양/상성/타이머/낙차/방해·전선 규칙, `balanceSeeds`, `balanceThresholds`, `PROVISIONAL_VULNERABLE_SCENARIOS`, `PROVISIONAL_WEAK_RUN_BOOKMARKS`, `provisionalFloors`, `provisionalBonusPool`, `provisionalUnitPool`(10기), `provisionalUnitEvolutions`(10기×A/B 20종), `PROVISIONAL_RUN_CONFIG`) |
| [tests/](tests/) | 핵심 도메인·하네스·런 계약 테스트 14파일 63테스트 (Vitest: `attributes`, `shapes`, `resolution`, `duration-skills`, `hazards`, `movement-hazards`, `leader`, `balance-harness`, `run`, `run-draft`, `run-rewards`, `run-evolution`, `run-sim`, `domain.contract`) |
| [docs/README.md](docs/README.md) | 설계 참조 문서 목차 및 표기 규칙 (`[사용자 결정]`/`[Gemini 제안]`/`[대체됨]`/`[미정]`) |
| [docs/conventions/](docs/conventions/code-style.md) | 코드 스타일, 테스트·CI, 수직 슬라이스 PR·버전 관리 기준 |
| `.agents/skills/` | 도메인·워크플로별 재사용 에이전트 스킬 ([AGENTS.md](AGENTS.md#재사용-에이전트-스킬) 참고) |
| [CHANGELOG.md](CHANGELOG.md) | `a.b.c` 버전 규칙 기반 변경 이력 |
