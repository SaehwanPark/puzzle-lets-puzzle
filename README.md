# 퍼즐좋아퍼즐

PC 마우스·키보드 환경에 맞춰 재해석하는 **실시간 양손 조작 로그라이트 퍼즐 액션 게임** 저장소입니다.

> **현재 상태 (`0.0.10`):** 웹 Gemini 조언가가 제안한 Slice 3b-1([docs/advisor/gemini-next-after-3a-answer.md](docs/advisor/gemini-next-after-3a-answer.md), `[Gemini 제안]`)을 반영해 **완전한 로그라이트 1판 루프**(1F 드래프트 → 2F 비드래프트 2택 → 3F 중간보스 드래프트 → 4F 비드래프트 2택 → 5F 보스 `RUN_VICTORY` / 패배 `RUN_DEFEAT`), **임시 10기 유닛풀**(시작 4기 출전 + 0기 보관함, `startingBenchIds` 설정 가능), **역할 태그 균형 3중 택1 드래프트**, **비드래프트 2택 보상**(`최대 HP 40% 회복` vs `런 파티 ATK +15% 누적`), **`run-reducer.ts`·`runOverlay.ts` 소형 모듈 분해**를 구현했습니다. Vanilla DOM을 유지했고 `src/sim` 퍼즐 AI는 동결했습니다. Slice 3b-2(`npm run sim:run`·브라우저 층 로더)·시각 애셋 시트·UI 프레임워크(React/Svelte)는 제외했습니다.

## 빠른 실행

```bash
npm install
npm run dev
```

검증 명령: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run sim:balance`.
게임플레이 임시 설정(보드 크기, 타이머, 타이머 시작 규칙, `idleSkillStartsTimer`, 클린 피니시 보너스 증가량, 낙차 플래그, 키 바인딩, 파티 프리셋 3종(`기본`/`지연+방해정지`/`비시너지`), 임시 리더 아키타입 4종 및 `leaderPolicy`/`shieldStackMode`/`shieldExpiryPolicy`, 적 프리셋 8종, 5속성 배수, 모양 겹침/공용 판정 규칙, 방해 수치·정책, 밸런스 통과 기준 `balanceThresholds`(`maxFloor3PlusCollapseRate` 포함) 및 취약 시나리오 스냅샷 `PROVISIONAL_VULNERABLE_SCENARIOS`, Slice 3b-1 5층 보상 배치 `provisionalFloors`·`provisionalBonusPool`·`provisionalUnitPool`(10기)·`PROVISIONAL_RUN_CONFIG`)은 [src/config/provisional.ts](src/config/provisional.ts)에 격리되어 있습니다. 색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터(`src/adapters/`)에 둡니다.

## 확정된 방향 (`[사용자 결정]`)

[docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md)에 근거해 사용자가 직접 정한 방향만 적습니다.

- **핵심 장르/조작**: 실시간 양손 액션형(A안) PC 브라우저 로그라이트.
- **진행/덱빌딩**: 층 등반, 일정 층마다 3중 택1 유닛 영입, 보관함-출전 덱 스왑(식물 대 좀비 참고 제안).
- **퍼즐 규칙**: 퍼즐앤드래곤의 속성·스킬·적 기믹·덱빌딩 재미를 적극 계승하되 새 조작/룰에 맞지 않는 요소는 수정·제거.
- **밸런스 우선순위**: 어떤 조합에서도 "불합리하게 약하다/힘들다"는 느낌이 들지 않도록 진화 분기·시너지 안전장치 중시.
- **화면/연출/사운드**: **적 왼쪽 · 퍼즐 오른쪽** 배치, 콤보별 멜로디 구분 사운드, 가볍게 애니메이션되는 적 + 만화풍 말풍선, 퍼드에서 검증된 UI 계승.
- **기술 방향**: TypeScript 기반, 최상위 인디 게임 수준의 비주얼 지향.

## 미확정 / 제안 단계

아래 항목은 웹 Gemini 대화에서 제안되었거나 아직 결정되지 않았으며, 확정된 사양이나 로드맵이 아닙니다.

- 가제('글라이드 스파이어') vs 저장소명('퍼즐좋아퍼즐')
- 15층 구성, 16기 유닛풀, A/B 진화 세부 효과, 6×5 → 7×6 확장, 구체 수치/쿨타임/배수
- Blender → `.glb` → Three.js 기반 2.5D 파이프라인 (사용자 질문에서 출발, 명시적 확정 기록 없음)
- React vs Svelte, React Three Fiber 사용 여부
- 개발 로드맵 (합의된 다음 단계 없음)

## 저장소 구성

| 경로 | 설명 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 코딩 에이전트 진입 문서(간결한 전역 규칙과 참조 링크) |
| [src/domain/](src/domain/) | 브라우저 의존 없는 순수 TS 퍼즐 코어(RNG, 보드, 매칭, 속성, 6종 모양, 리더 평가/슬롯/경감 합산, 보드 방해·예고, 6단계 해결 파이프라인, 실시간 버프·기믹, 리듀서) 및 순수 런 도메인([src/domain/run/](src/domain/run/): `run-types`, `run-draft`, `run-rewards`, `run-battle-bridge`, `run-reducer`) |
| [src/ports/](src/ports/) | 화면·오디오·입력·오버레이(`overlay.ts`) 포트 인터페이스 |
| [src/adapters/](src/adapters/) | 임시 어댑터(Canvas 2D 방해·테이프·전선·예고·커서 3×3 투시·복귀 링, Vanilla DOM 전투 오버레이 + 분해된 런 오버레이(`overlay-shell`, `overlay-shared`, `scout-view`, `draft-view`, `reward-view`)·상단 `런 모드`/`샌드박스` 전환, `getCoalescedEvents` 입력, Web Audio 콤보/모양/리더/기믹/방해/감전 SFX) |
| [src/dev/](src/dev/) | 개발 전용 결정론적 검증 훅(`runDebugHook.ts` — `import.meta.env.DEV && ?debug=1`일 때만 동적 로드, 프로덕션 번들·일반 플레이 미노출) |
| [src/sim/](src/sim/) | `[PROVISIONAL / Gemini 제안]` 결정론적 밸런스 하네스(퍼즐 AI 모듈 `board-scan`/`route-builder`/`profiles`/`policy`는 동결). 하드 게이트(소프트락 0, 2턴 즉사 0, 전 시드 `SKILLED ≥ BASELINE ≥ FLOOR`, `FLOOR` 3콤보+ 1.0x 추락률 상한)와 기존 수치 기준 진단 경고를 분리 출력 (`scripts/sim-balance.mjs`, 단일 시드는 `-- --seed <n>`) |
| [src/config/provisional.ts](src/config/provisional.ts) | `[PROVISIONAL]` 교체 가능한 임시 설정값(파티 프리셋 3종, 임시 리더 4종·정책, 적 프리셋 8종, 모양/상성/타이머/낙차/방해·전선 규칙, `balanceSeeds`, `balanceThresholds`, `PROVISIONAL_VULNERABLE_SCENARIOS`, `provisionalFloors`, `provisionalBonusPool`, `provisionalUnitPool`(10기), `PROVISIONAL_RUN_CONFIG`) |
| [tests/](tests/) | 핵심 도메인·하네스·런 계약 테스트 12파일 55테스트 (Vitest: `attributes`, `shapes`, `resolution`, `duration-skills`, `hazards`, `movement-hazards`, `leader`, `balance-harness`, `run`, `run-draft`, `run-rewards`, `domain.contract`) |
| [docs/README.md](docs/README.md) | 설계 참조 문서 목차 및 표기 규칙 (`[사용자 결정]`/`[Gemini 제안]`/`[대체됨]`/`[미정]`) |
| [docs/conventions/](docs/conventions/code-style.md) | 코드 스타일, 테스트·CI, 수직 슬라이스 PR·버전 관리 기준 |
| `.agents/skills/` | 도메인·워크플로별 재사용 에이전트 스킬 ([AGENTS.md](AGENTS.md#재사용-에이전트-스킬) 참고) |
| [CHANGELOG.md](CHANGELOG.md) | `a.b.c` 버전 규칙 기반 변경 이력 |
