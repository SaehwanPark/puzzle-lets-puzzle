# AGENTS.md

**퍼즐좋아퍼즐** (`puzzle-lets-puzzle`) — PC 브라우저용 실시간 양손 조작 로그라이트 퍼즐 액션 게임(퍼즐앤드래곤 규칙 계승) 저장소.

## 현재 상태와 설계 맥락

- **`0.6.0`**: 상단 바 `설정` 버튼으로 설정 패널을 열어 조작 시간·마우스 안정화 3종 슬라이더·잡기·낙차·소리를 한곳에서 조절한다. 기본 조작 시간 100%는 **15초**(`turnDurationMs: 15000`, 시뮬레이션 포함 통일)이며 범위 50%–400%(7.5초–60초)다. 마우스 안정화는 기본 스텝 0.4칸·역방향 0.25칸·축 전환 0.15칸이고 슬라이더로 직접 바꾼다. 시작 화면에서 난이도(쉬움/보통/어려움)·보드(5×6/6×7)·튜토리얼 연습실을 고른다. 기본값은 어려움·5×6. **Shift를 누르지 않으면 구슬은 상하좌우로만 이동하고, Shift 홀드 중에만 대각으로 이동한다.** 드래그 판정은 `pointermove`당 1회이며 `README.md`에 조작법 표가 있다. 밸런스 하네스는 어려움·5×6을 유지한다. 직전 `0.4.0`에서 난이도·보드·튜토리얼이 적용되었고, 그 이전 **Slice 7c(`0.3.0`)** 의 격파 연출·콤보 피날레·낙차 토글도 유지한다. 적 격파 시 충격파·버스트·파편·`격파` 배너를 보여 준 뒤 `victoryHold`(2초) 후 다음 층으로 진행한다. 유닛별 콤보 누적 데미지는 마지막 `COUNTUP_FINALE`(420ms)에서 카드 팝·`리더스킬` 강조로 터진 뒤 공격 패킷·적 피해로 이어진다. 낙차 콤보는 `SKYFALL_DEFAULT_ENABLED = true`로 기본 ON이며 설정 패널의 `낙차 콤보: ON/OFF` 토글로 세션 동안 끌 수 있다(`resolveSkyfallChain`이 연쇄 콤보와 최종 보드를 미리 계산). 기본 조작 시간은 **50%–400%**(기본 100% = `turnDurationMs: 15000`)로 바꿀 수 있고, 리더·스킬 보너스 시간은 스케일된 기본값 위에 더한다. 선택값은 세션 동안만 유지한다. 직전 **Slice 7a 슬릭·모던 UI 비주얼 정리(`0.1.0`)** 가 적용되어 있다. 사용자 결정(2026-12-29: **프로덕션 렌더러 = 2.5D Blender `.glb` + Three.js WebGL2 기본**, **UI = Svelte 5 Runes**, **성인 취향의 슬릭하고 모던한 아트워크/대사 선호**, **16:35 ET 승인: 목표 15층(Slice 6a 흐름·6b 아트·6c 밸런스 완료)·유닛 10→16기(5b 완료)·5F/10F 보스 후 A/B 진화(10F 진화 후 11F 진행, 15F 격파 후 진화 없이 `RUN_VICTORY`)·1/3/6/8/11/13F 드래프트·나머지 층 보너스 2택·유물 보류·6×5 유지(**[대체됨]** 2026-12-31: 시작 화면에서 5×6 또는 6×7)**(낙차는 2026-12-30 사용자 요청으로 기본 ON + OFF 토글)**, **17:18 ET: 2~4자 순우리말 유닛명·함축 대사·느낌표 금지**, **Slice 7a: 주변 UI 탈채도·쿨 옵시디언/백금·적 공간 구역별 배경·보드 바닥 단차·무광 베젤·사탕 광택 완화 각면 보석**)을 바탕으로 구성했다. `tools/blender/` + `scripts/compress-glbs.mjs`(`quantize` + `meshopt`) → **`public/assets/models/*.glb` 28종(압축 전 `12.86 MB` → 압축 후 `2.91 MB`, `-77.4%`)** 과 `src/adapters/three25d/`(WebGL2 단일 렌더러, `ZoneBackdrop3D` 3구역 건축 실루엣 배경 + 구역별 순차 지연 로딩·금속 룰렛 링·15F 모놀리스 보스 50% 페이즈 전환 코어 발광 백금/빛→짙은 자수정/어둠) 위에 `src/adapters/svelte/`(Svelte 5 Runes, `1F / 15F` `Z1/Z2/Z3` 단일 `44px` 눈금 진행 바, 슬림 HP 바, 좌측 `3px` 속성 바 중립 카드, 정찰 실루엣 보드, 아이스 출격 버튼) 오버레이가 연결되어 있다. 개발용 `PROVISIONAL` 배지와 취약 런 로더는 `?debug=1`에서만 보인다. 밸런스/전투 규칙은 `0.0.25`(Slice 6c)와 동일하며, 낙차 기본 ON 변경은 밸런스 하네스 하드 게이트를 통과한다. 상세 수치는 [docs/04-units-evolutions-balance.md](docs/04-units-evolutions-balance.md), 비주얼 기준은 [docs/05-audiovisual.md](docs/05-audiovisual.md)에 기록했다.
- 게임플레이 임시 설정은 **`src/config/` 역할별 모듈**(`types`, `leaders`, `parties`, `balance`, `enemies*`, `rules`, `move-time`, `input-stability`, `skyfall`, `session-options`, `difficulty`, `tutorial*`, `units`, `units-new`, `evolutions*`, `floors`, `floors-zone3`, `bookmarks`, `index`)로 분할했고, **`src/config/provisional.ts`는 기존 import 경로를 보존하는 re-export 배럴**이다. 주요 값: 임시 파티 프리셋 3종, 임시 리더 4종(`PROVISIONAL_LEADERS`), 적 프리셋 8종, `PROVISIONAL_CONFIG`(`rouletteIntervalMs: 1200`), `balanceSeeds`/`balanceThresholds`, 15층 구성 `provisionalFloors`(1~3구역 × 5층: `1/3/6/8/11/13F draft_3`, `2/4/7/9/12/14F bonus_choice`, `5/10F 보스 evolve_choice`, `15F 최종 보스 none → RUN_VICTORY`, 15F 50% 빛→암 페이즈 전환), `provisionalBonusPool`, `provisionalUnitPool`(16기), `provisionalUnitEvolutions`(16기×A/B 32종), `PROVISIONAL_RUN_CONFIG`(시작 4기 출전+0기 보관함·`interFloorHealRatio: 0.25`·`benchRestPrecharge: true`·`allowDraftSkip: false`). (색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터에 둔다.)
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
  - 애셋 빌드(Blender CLI + gltf-transform Meshopt 압축): `pnpm run assets:build` (`scripts/build-assets.mjs` → `tools/blender/build_all.py` + `scripts/compress-glbs.mjs` → `public/assets/models/*.glb` 28종 결정론적 출력; 커밋된 `.glb` 덕분에 Blender 없이도 `vite build` 가능)
  - 개발 서버: `pnpm run dev`
  - 타입 체크(루트 + 순수 도메인): `pnpm run typecheck`
  - 린트: `pnpm run lint`
  - 도메인·하네스 계약 테스트: `pnpm test`
  - 헤드리스 밸런스 하네스: `pnpm run sim:balance` (기본 5개 고정 시드 평균 집계; 옵션: `-- --json`, `-- --seed <n>`, `-- --seeds a,b,c`, `-- --profile FLOOR|BASELINE|SKILLED`)
  - 헤드리스 런 시뮬레이션: `pnpm run sim:run` (기본 10시드 × 4런 정책 × `BASELINE`/`SKILLED` = 80런; 옵션: `-- --json`, `-- --seed <n>`, `-- --seeds a,b,c`, `-- --with-floor`)
  - 프로덕션 빌드: `pnpm run build`
  - 빌드 미리보기: `pnpm run preview`
  - 포맷 검사/정리: `pnpm run format:check` / `pnpm run format`
- 설치 확인된 주요 CLI: `node` v22, `pnpm`, `uv`, `gh`, `blender` 5.3.1.
