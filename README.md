# 퍼즐좋아퍼즐

PC 마우스·키보드 환경에 맞춰 재해석하는 **실시간 양손 조작 로그라이트 퍼즐 액션 게임** 저장소입니다.

## 스크린샷

![1층 전투: 석조 회랑 배경, 무광 건메탈 베젤, 각면 보석 6종과 슬림 옵시디언 HUD](screenshots/slice-7a-01-zone1-battle.png)

*1층 전투 — 쿨 옵시디언 UI, 1구역 `석조 회랑` 현무암 기둥·아치·미스트 배경, 무광 건메탈 베젤, 각면 보석 6종*

![15층 최종 보스전: 천칭 첨탑 인디고 모놀리스 배경과 불투명 기믹 배지·50% 임계 눈금](screenshots/slice-7a-02-zone3-15f-boss.png)

*15층 최종 보스전 — 3구역 `천칭 첨탑` 모놀리스 첨탑·수직 광선 배경, 진화 A/B 프레임, 슬림 HP 바·임계 눈금, `Z1/Z2/Z3` 눈금 진행 바*

![영입 화면: 중립 테두리, 좌측 3px 주/부속성 바, 다크 토널 영입 버튼 3개](screenshots/slice-7a-03-draft.png)

*영입(3중 택1 드래프트) 화면 — 중립 1px 테두리, 좌측 3px 주/부속성 인디케이터, 다크 토널 `영입하기` 버튼*

전체 슬라이스별 스크린샷은 [screenshots/README.md](screenshots/README.md)에 있습니다.

> **현재 상태 (`0.1.0`):** **Slice 7a 슬릭·모던 UI 비주얼 정리**를 적용했습니다(전투 규칙·밸런스·이름·대사·6×5 보드·낙차 OFF는 Slice 6c `0.0.25`와 동일). 주변 UI를 쿨 옵시디언(`#0b0d12`/`#131720`)과 백금/저채도 아이스 시안 강조로 탈채도화하고, 절제된 모서리(`3~8px`)·`1F / 15F` 눈금 진행 바·슬림 HP 바(`8px`/`7px`)·좌측 `3px` 주/부속성 바 중립 카드·다크 토널 영입 버튼으로 정리했습니다. 3D 씬에는 3구역별 저채도 건축 배경(`ZoneBackdrop3D`), 바탕과 구분되는 무광 슬레이트 보드 바닥과 무광 베젤, 사탕 광택을 줄인 각면 보석 6종(각진 불꽃/기하학 하트 정제)을 반영했습니다. 28종 GLB는 Meshopt 압축 후 **`12.86 MB` → `2.91 MB` (`-77.4%`)** 입니다.

## 빠른 실행

```bash
pnpm install
pnpm run dev
```

검증 명령: `pnpm run assets:build`, `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check`, `pnpm test`, `pnpm run build`, `pnpm run sim:balance`, `pnpm run sim:run`. (빌드된 `.glb`가 커밋되어 있어 Blender 없이도 `pnpm run build` 가능.)
게임플레이 임시 설정(보드 크기, 타이머, 타이머 시작 규칙, `idleSkillStartsTimer`, 클린 피니시 보너스 증가량, 낙차 플래그, 키 바인딩, 파티 프리셋 3종(`기본`/`지연+방해정지`/`비시너지`), 임시 리더 아키타입 4종 및 `leaderPolicy`/`shieldStackMode`/`shieldExpiryPolicy`, 적 프리셋 8종, 5속성 배수, 모양 겹침/공용 판정 규칙, 방해 수치·정책(`rouletteIntervalMs: 1200` 포함), 밸런스 통과 기준 `balanceThresholds`(`maxFloor3PlusCollapseRate` 포함) 및 취약 시나리오 스냅샷 `PROVISIONAL_VULNERABLE_SCENARIOS`, 15층 보상 배치 `provisionalFloors`(`1/3/6/8/11/13F draft_3`, `2/4/7/9/12/14F bonus_choice`, `5/10F evolve_choice`, `15F none → RUN_VICTORY`, `floors-zone3.ts` 분리)·`provisionalBonusPool`·`provisionalUnitPool`(16기)·`provisionalUnitEvolutions`(16기×A/B 32종)·`PROVISIONAL_RUN_CONFIG`)은 [src/config/](src/config/) 아래 역할별 작은 모듈로 분할되어 있으며, [src/config/provisional.ts](src/config/provisional.ts)가 기존 export를 그대로 re-export합니다. 색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터(`src/adapters/`)에 둡니다.

## 확정된 방향 (`[사용자 결정]`)

[docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md)에 근거해 사용자가 직접 정한 방향만 적습니다.

- **핵심 장르/조작**: 실시간 양손 액션형(A안) PC 브라우저 로그라이트.
- **진행/덱빌딩**: 층 등반, 일정 층마다 3중 택1 유닛 영입, 보관함-출전 덱 스왑(식물 대 좀비 참고 제안).
- **퍼즐 규칙**: 퍼즐앤드래곤의 속성·스킬·적 기믹·덱빌딩 재미를 적극 계승하되 새 조작/룰에 맞지 않는 요소는 수정·제거.
- **밸런스 우선순위**: 어떤 조합에서도 "불합리하게 약하다/힘들다"는 느낌이 들지 않도록 진화 분기·시너지 안전장치 중시.
- **화면/연출/사운드**: **적 왼쪽 · 퍼즐 오른쪽** 배치, 콤보별 멜로디 구분 사운드, 가볍게 애니메이션되는 적 + 만화풍 말풍선, 퍼드에서 검증된 UI 계승.
- **기술 방향**: TypeScript 기반, 최상위 인디 게임 수준의 비주얼 지향.
- **렌더러 / UI 프레임워크 (Slice 4a/4b, 2026-12-29)**: 프로덕션 렌더러는 **2.5D — Blender `.glb` + Three.js (WebGL2 단일)**, UI 프레임워크는 **Svelte 5 (Runes)**. `tools/blender/` 스크립트와 빌드된 경량 `public/assets/models/*.glb` 동시 커밋. 무드보드: [docs/visual/moodboard-a-25d.png](docs/visual/moodboard-a-25d.png).
- **아트 / 텍스트 방향 (Slice 4c, 2026-12-29 09:52 ET)**: **성인 취향의 슬릭하고 모던한 아트워크/대사 선호** — 유치함·오글거림 및 불필요한 느낌표 최소화, 보석 입체감 강화, 하이폴리곤 적 모델링. 이전의 귀여운 미니어처 툰 방향과 충돌 시 새 방향 우선(6속성 색·실루엣 가독성 유지).
- **다음 단계 계획 (Slice 5, 2026-12-29 16:35 ET)**: 목표 **15층(5층씩 3구역)**이나 우선 **10층**을 구현하고 밸런스 확인 후 확장. 유닛 **10기 → 16기**(Slice 5b 완료). **5F·10F 보스 클리어 후 A/B 진화 선택**(10층 마일스톤도 10F 진화 후 승리). **1·3·6·8·11·13F 드래프트 3택**, 나머지 층 회복/공격력 강화 2택. 유물 보류, **6×5 보드·기본 OFF 낙차 콤보 유지**.
- **순우리말 유닛 네이밍 & 함축 적 대사 (Slice 5b 후속, 2026-12-29 17:18 ET)**: 플레이어 유닛 16기·A/B 진화 32종·샌드박스 4기 표시 이름을 2~4자 순우리말로 정리(내부 `id` 유지, 진화 후 표시 이름은 진화 `title` 사용). 적 대사는 기믹을 함축적으로 암시하는 줄만 짧게 유지하고 비기믹 줄은 숨김(느낌표 없음, 적 이름 유지).

## 미확정 / 제안 단계

아래 항목은 웹 Gemini 대화에서 제안되었거나 아직 결정되지 않았으며, 확정된 사양이나 로드맵이 아닙니다.

- 가제('글라이드 스파이어') vs 저장소명('퍼즐좋아퍼즐')
- 3구역 전용 아트는 Slice 6b에서, 15층 밸런스 1차 검증/보정은 Slice 6c에서 완료했으며, 최종 출시용 구체 수치/쿨타임/배수·유물 시스템·보관함 상한 처리는 미확정입니다 (7×6 보드 확장은 이번 범위에서 제외)
- 개발 로드맵 (합의된 전체 로드맵 없음; Slice 4b/4c 이후 세부 범위 미정)

## 저장소 구성

| 경로 | 설명 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 코딩 에이전트 진입 문서(간결한 전역 규칙과 참조 링크) |
| [src/domain/](src/domain/) | 브라우저 의존 없는 순수 TS 퍼즐 코어(RNG, 보드, 매칭, 속성, 6종 모양, 리더 평가/슬롯/경감 합산, 보드 방해·예고, 6단계 해결 파이프라인, 실시간 버프·기믹, 리듀서) 및 순수 런 도메인([src/domain/run/](src/domain/run/): `run-types`, `run-draft`, `run-rewards`, `run-evolution`, `run-battle-bridge`, `run-reducer`) |
| [src/ports/](src/ports/) | 화면·오디오·입력·오버레이(`overlay.ts`) 포트 인터페이스 |
| [src/adapters/](src/adapters/) | 어댑터: **Three.js 2.5D 단일 렌더러(`three25d/`)**, **Svelte 5 오버레이(`svelte/`)**, `getCoalescedEvents` 입력(`input/`), Web Audio SFX(`webAudio/`: `webAudioGraph.ts`, `webAudioCues.ts`, `webAudioAdapter.ts`) |
| [tools/blender/](tools/blender/) | Blender 5.3.1 CLI 절차적 `bpy` 스크립트 (`common/hi_poly.py`, `common/`, `enemies/` 9종, `build_gems.py`, `build_board.py`, `build_hazards.py`, `build_enemies.py`, `build_all.py`) + `scripts/build-assets.mjs` / `scripts/compress-glbs.mjs` (`quantize` + `meshopt`) → `public/assets/models/*.glb` 28종(`2.91 MB`) 결정론적 출력 |
| [src/dev/](src/dev/) | 개발 전용 결정론적 검증 훅(`runDebugHook.ts` — `import.meta.env.DEV && ?debug=1`일 때만 동적 로드, 프로덕션 번들·일반 플레이 미노출). 상단 `PROVISIONAL` 배지와 `취약 런 로드…` 드롭다운도 `?debug=1`에서만 보인다 |
| [src/sim/](src/sim/) | `[PROVISIONAL / Gemini 제안]` 결정론적 밸런스 하네스(기존 전투 봇 `board-scan`/`route-builder`/`profiles`/`policy`는 동결). `scripts/sim-balance.mjs`(`pnpm run sim:balance`, 5시드 + `11~15F` 보조 진단 `balance-zone3.ts`)와 런 단위 시뮬레이션 [src/sim/run/](src/sim/run/) + `scripts/sim-run.mjs`(`pnpm run sim:run`: 10시드 80런·4런 정책·하드 게이트 8개·진단 6개·16기 제시/선택/출전·`Z1/Z2/Z3` 구역 지표·10F 2차 진화·15F 페이즈 전환·취약 런 북마크) 제공 |
| [src/config/](src/config/) | `[PROVISIONAL]` 역할별로 분할된 교체 가능 임시 설정 모듈(`types`, `leaders`, `parties`, `balance`, `enemies*`, `rules`, `units`, `evolutions*`, `floors`, `floors-zone3`, `bookmarks`, `index`) 및 기존 경로 호환 re-export 배럴 [provisional.ts](src/config/provisional.ts) |
| [tests/](tests/) | 핵심 도메인·하네스·런·에셋 계약 테스트 21파일 97테스트 (Vitest: `attributes`, `shapes`, `resolution`, `duration-skills`, `hazards`, `movement-hazards`, `leader`, `balance-harness`, `run`, `run-draft`, `run-rewards`, `run-evolution`, `run-sim`, `run-slice5a`, `slice5b.contract`, `slice5c.contract`, `slice5e.contract`, `slice6a.contract`, `slice6b.contract`, `slice6c.contract`, `domain.contract`) |
| [docs/README.md](docs/README.md) | 설계 참조 문서 목차 및 표기 규칙 (`[사용자 결정]`/`[Gemini 제안]`/`[대체됨]`/`[미정]`) |
| [docs/conventions/](docs/conventions/code-style.md) | 코드 스타일, 테스트·CI, 수직 슬라이스 PR·버전 관리 기준 |
| `.agents/skills/` | 도메인·워크플로별 재사용 에이전트 스킬 ([AGENTS.md](AGENTS.md#재사용-에이전트-스킬) 참고) |
| [CHANGELOG.md](CHANGELOG.md) | `a.b.c` 버전 규칙 기반 변경 이력 |
