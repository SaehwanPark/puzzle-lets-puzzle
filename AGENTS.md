# AGENTS.md

**퍼즐좋아퍼즐** (`puzzle-lets-puzzle`) — PC 브라우저용 실시간 양손 조작 로그라이트 퍼즐 액션 게임(퍼즐앤드래곤 규칙 계승) 저장소.

## 현재 상태와 설계 맥락

- **Slice 4c 프로토타입(`0.0.16`)** 이 추가되어 있고, 이후 패키지 관리자를 npm에서 pnpm으로 전환했다(`0.0.17`, 게임플레이 변경 없음). 사용자 결정(2026-12-29: **프로덕션 렌더러 = 2.5D Blender `.glb` + Three.js WebGL2 기본**, **UI = Svelte 5 Runes**, **성인 취향의 슬릭하고 모던한 아트워크/대사 선호**)과 웹 Gemini 조언가 제안(`docs/advisor/gemini-roadmap-proposal.md` ~ `docs/advisor/gemini-next-after-3d-answer.md`)을 바탕으로 한 수직 슬라이스다. `tools/blender/` + `public/assets/models/*.glb` 18종(다층 커팅 고입체 보석 6종 + 하이폴리곤 4상태 애니메이션 적 3종)과 `src/adapters/three25d/`(WebGL2 단일 렌더러, 임시 Canvas 2D 렌더러 및 `?renderer=2d` 제거, WebGL2 미지원 안내) 위에 `src/adapters/svelte/`(Svelte 5 Runes) 오버레이가 연결되었다. `src/adapters/webAudio/`는 `webAudioGraph.ts`/`webAudioCues.ts`/`webAudioAdapter.ts` 3모듈로 분할되었다. **합의된 전체 개발 로드맵은 아직 없다.**
- 보드 크기, 타이머, 타이머 시작 규칙(`startTimerOnBoardMutation`, `idleSkillStartsTimer`), 클린 피니시 보너스 증가량, 낙차 플래그, 키 바인딩, 임시 파티 프리셋 3종(`기본` / `지연+방해정지` / `비시너지`), 임시 리더 아키타입 4종(`PROVISIONAL_LEADERS`: 콤보·도형 `floor` 3콤보 `[PROVISIONAL]`), 리더 슬롯/보너스/경감 정책(`leaderPolicy`, `initialLeaderSlotIndex`, `leaderMatchingAttrBonusRate`, `shieldStackMode`, `shieldExpiryPolicy`), 적 프리셋 8종(Slice 2e에서 1턴 킬 완화를 위해 임시 HP만 3~5턴 전투 기준으로 조정), 속성/모양 배수, `shapeOverlapMode`, `voidPierceScope`, 방해 수치·정책(`lockMaxHp`, `crossDarkCleanseTurns`, `cloudPeekRadius`, `poisonStepDamage`, `poisonLethal`, `brushCleansesEnteredPoison`, `wireTimePenaltyMs`, `wireRotationPolicy`), 밸런스 하네스 기준(`balanceSeeds`, `balanceThresholds`, `maxFloor3PlusCollapseRate`, `PROVISIONAL_VULNERABLE_SCENARIOS`), 런 설정(`provisionalFloors[].reward` 4F `evolve_choice`, `provisionalBonusPool`, `provisionalUnitPool` 10기, `provisionalUnitEvolutions` 10기×A/B 20종, `PROVISIONAL_RUN_CONFIG`: 5층 미니 타워·시작 4기 출전+0기 보관함·`startingBenchIds`·`maxBenchSize: null`·`interFloorHealRatio: 0.25`·`benchRestPrecharge: true`·`allowDraftSkip: false`) 등 **게임플레이 임시 설정**은 `src/config/provisional.ts`의 교체 가능한 임시값(`[PROVISIONAL]`)이다. (색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터에 둔다.)
- 설계 맥락을 건드릴 때는 먼저 [docs/README.md](docs/README.md)와 [docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md)를 읽는다.
- **`[사용자 결정]` / `[Gemini 제안]` / `[대체됨]` / `[미정]`을 엄격히 구분한다.** 제안이나 미합의 로드맵·수치·기술 선택을 확정 사실처럼 구현하거나 문서화하지 않는다.
- 요약 문서와 원본이 충돌하면 [docs/source/gemini-pinned-chat.md](docs/source/gemini-pinned-chat.md)가 우선하며, 같은 주제는 뒤쪽 턴이 앞선 턴을 덮어쓴다.
- 환경 사실: WSL2(Fedora 43)에 Blender 5.3.1 CLI가 설치되어 있다. 이는 설계 확정 근거가 아니라 환경 정보다.

## 핵심 규칙과 참조 문서

이 파일은 짧게 유지한다. 세부 기준은 아래 문서가 단일 출처(canonical source)다.

| 영역 | 반드시 참고할 문서 |
| --- | --- |
| 코드 스타일·언어·패키지 관리자 | [docs/conventions/code-style.md](docs/conventions/code-style.md) |
| 테스트·CI 기준 | [docs/conventions/testing.md](docs/conventions/testing.md) |
| 수직 슬라이스 PR·이슈·버전 관리 | [docs/conventions/workflow-and-versioning.md](docs/conventions/workflow-and-versioning.md) |
| 버전 이력 | [CHANGELOG.md](CHANGELOG.md) |

항상 적용되는 핵심 요약:

- 도메인 주도·타입 주도·함수형 스타일로 작은 함수/파일을 유지한다. 들여쓰기는 **2스페이스**.
- 코드베이스/런타임 변경이 없으면 **테스트/CI를 실행하지 않고 `CHANGELOG.md` 버전도 올리지 않는다.**
- 언어별 최적 패키지 관리자 사용(Python은 `uv`), 린터·포맷터 적극 활용.
- TypeScript는 `any` 남용·습관적 단언·`strict` 해제·무분별한 `||` 기본값·외부 타입 맹신을 피한다. Rust는 `unsafe`를 최소화하고 idiomatic 코드를 쓴다.
- 최종 UI/UX는 엔드유저 눈높이에서 인지부하를 줄이고 단정·유용하게 설계하며, 검증된 유사 제품 패턴을 참고한다.

## 재사용 에이전트 스킬

작업이 아래 범주에 해당하면 해당 `.agents/skills/*/SKILL.md`를 먼저 읽는다.

- [puzzle-core-rules](.agents/skills/puzzle-core-rules/SKILL.md): 순수 TS 퍼즐 코어, 보드/모양 판정, 기믹, 콤보·시뮬레이션.
- [unit-balance-audit](.agents/skills/unit-balance-audit/SKILL.md): 유닛/리더/액티브 스킬, A/B 진화 분기, 3중 택1·덱 스왑 밸런스 안전장치.
- [gameplay-input-hud](.agents/skills/gameplay-input-hud/SKILL.md): 양손 조작, 좌(적)/우(퍼즐) 레이아웃, 커서 HUD, 성능, 사운드, 엔드유저 UI.
- [blender-25d-asset-pipeline](.agents/skills/blender-25d-asset-pipeline/SKILL.md): Blender CLI 기반 2.5D/3D 에셋·애니메이션·glTF/GLB 파이프라인.
- [vertical-slice-pr](.agents/skills/vertical-slice-pr/SKILL.md): 수직 슬라이스 WIP PR, GitHub 이슈 처리, 문서/체크리스트/`CHANGELOG.md` 동기화, 머지 전 `screenshots/`에 대표 스크린샷 1~3장 추가, 머지.
- [design-doc-sync](.agents/skills/design-doc-sync/SKILL.md): 설계 결정 기록, 미정 사항 정리, `[사용자 결정]`/`[Gemini 제안]` 드리프트 방지.

## 도구와 검증

- 패키지 관리자: **`pnpm`** (`pnpm` 12.30.1, `node` v22 기준). `package.json`의 `packageManager` 필드가 버전을 고정하며, 잠금 파일은 `pnpm-lock.yaml`이다. `npm`과 `package-lock.json`은 사용하지 않는다.
- 의존성: 런타임 `three` (WebGL2 2.5D 렌더러); 개발 `svelte`, `@sveltejs/vite-plugin-svelte`, `@types/three`, `vite`, `typescript`, `vitest`, `eslint`, `typescript-eslint`, `prettier`.
- 도메인 순수성 강제: `src/domain/`은 `tsconfig.domain.json`(`lib: ["ES2022"]`, `DOM` 제외)과 `eslint.config.js` 제한 규칙으로 브라우저/외부 import를 차단한다.
- 주요 명령:
  - 애셋 빌드(Blender CLI): `pnpm run assets:build` (`tools/blender/build_all.py` → `public/assets/models/*.glb` 결정론적 출력; 커밋된 `.glb` 덕분에 Blender 없이도 `vite build` 가능)
  - 개발 서버: `pnpm run dev`
  - 타입 체크(루트 + 순수 도메인): `pnpm run typecheck`
  - 린트: `pnpm run lint`
  - 도메인·하네스 계약 테스트: `pnpm test`
  - 헤드리스 밸런스 하네스: `pnpm run sim:balance` (기본 5개 고정 시드 평균 집계; 옵션: `-- --json`, `-- --seed <n>`, `-- --seeds a,b,c`, `-- --profile FLOOR|BASELINE|SKILLED`)
  - 헤드리스 런 시뮬레이션: `pnpm run sim:run` (기본 5시드 × 4런 정책 × `BASELINE`/`SKILLED` = 40런; 옵션: `-- --json`, `-- --seed <n>`, `-- --seeds a,b,c`, `-- --with-floor`)
  - 프로덕션 빌드: `pnpm run build`
  - 빌드 미리보기: `pnpm run preview`
  - 포맷 검사/정리: `pnpm run format:check` / `pnpm run format`
- 설치 확인된 주요 CLI: `node` v22, `pnpm`, `uv`, `gh`, `blender` 5.3.1.
