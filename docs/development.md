# 개발 가이드

[프로젝트 소개](../README.md) · [설계 문서 지도](README.md) · [변경 이력](../CHANGELOG.md)

## 실행과 빌드

[package.json](../package.json)의 `version`, `packageManager`, `scripts`와 [잠금 파일](../pnpm-lock.yaml)을 기준으로 삼는다. Node.js 24 이상과 지정된 pnpm을 권장한다. 게임은 TypeScript 6, Svelte 5, Vite 8, Three.js와 WebGL 2, Web Audio를 사용한다. 로컬 실행에는 커밋된 GLB와 WebP를 사용하므로 Blender가 필요 없다.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

[Vite](../vite.config.ts)가 출력하는 주소를 연다. 기본 포트는 5173이다. 설정 복원을 비교할 때는 `pnpm run dev --host 127.0.0.1 --port 5173 --strictPort`로 주소를 고정하고 동일 프로필에서 연다. `localhost`와 `127.0.0.1`은 서로 다른 출처다. 일반 화면에서는 URL의 `debug` 매개변수를 뺀다. [표시 조건](../src/adapters/svelte/debugUi.ts)은 매개변수의 존재 여부만 본다.

첫 출격 검수는 [별도 프로필](../screenshots/README.md#76-첫-출격-v0311)에서 한다. [설정 어댑터](../src/adapters/browserSettings.ts)의 정상 조회 결과가 `null`일 때만 쉬움이다. 전역 난이도 기본값과 읽기 실패 시 복구값은 어려움이다. 새 버전에서는 [이전 저장 호환](06-tech-stack-and-architecture.md#층-정찰-저장과-복원)을 검토한다.

| 목적 | 필요한 명령 |
| --- | --- |
| 타입과 코드 스타일 | `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check` |
| 바뀐 동작의 Vitest 계약 | 예를 들어 `pnpm test tests/gallery-campaign.test.ts -t 'P6b hard 4242'` |
| 게임 배포본 | `pnpm run build`로 타입 검사 후 `dist/` 생성, `pnpm run preview`로 확인 |

[테스트 원칙](conventions/testing.md)에 따라 바뀐 범위만 검증한다. 문서만 고치면 게임 테스트와 버전 변경은 생략한다.

## 어떤 경로를 보고 있는가

- **캠페인 시작**은 [기본 경로](../src/config/run-routes.ts)다. [석조 회랑](../src/config/gallery-campaign.ts)·[정밀 기관실](../src/config/engine-room.ts)·[천칭 첨탑](../src/config/balance-spire.ts)·[고요한 수맥](../src/config/quiet-waterway.ts)·[적열 제련실](../src/config/red-foundry.ts)·[음영 도서관](../src/config/shadow-library.ts)·[쌍궤 회랑](../src/config/twin-orbit.ts)·[흑백 정렬실](../src/config/alignment-hall.ts)·[파동 관문](../src/config/wave-gate.ts)·[근원의 첨탑](../src/config/origin-spire.ts)을 [구역 조합](../src/config/campaign.ts)으로 연결한다. [20→21층 전이](../tests/gallery-campaign.test.ts), [30→31·40→41·50→51·60→61·70→71·80→81·90→91층 저장과 이전 기록 복원](../tests/campaign-checkpoint.test.ts), [두 시계와 공세 창](../tests/twin-orbit.test.ts), [같은 판의 표적과 공격 크기](../tests/alignment-hall.test.ts), [테이프 우회와 합동 강타](../tests/wave-gate.test.ts), [98층 정비와 합산 강타 뒤 반격](../tests/origin-spire.test.ts), [100층 완료](../tests/campaign-audit.test.ts)는 실제 런 입력 계약으로 확인한다.
- **회랑 비교**는 첫 10층에서 끝난다. **레거시**는 [15층 구성](../src/config/floors.ts)을 쓴다. **검증 · 1층만** 계열은 [해당 전투](../src/config/trial-openers.ts)로 레거시의 첫 층을 대체한다. 샌드박스는 파티와 적 프리셋을 바꿔 보는 독립 전투다.
- 개발 서버의 `?debug=1`은 버전 표시와 런 상단의 취약 런 로더를 노출하고 진행 기록의 읽기·쓰기·삭제를 비활성화한다. [북마크](../src/config/bookmarks.ts)는 어려움·5×6으로 레거시 시드를 재생한다. [설정 분리](audit/2027-01-01-settings.md) 덕분에 시작 화면으로 돌아가면 기존 선호값을 쓴다.

### 레거시 회귀와 첫 층 검증

레거시에서는 1·3·6·8·11·13층 영입, 5·10층 진화, 15층 승리 사이에 회복 40%와 공격 +15%p 중 고른다. [레거시 난이도](../src/config/difficulty.ts)는 HP와 기본 공격, 보상은 유지하고 기믹을 바꾼다. 쉬움은 기믹을 빼고, 보통은 6~10층부터 한 종류씩 두며 11층 이후 전체를 쓴다. 어려움은 기믹을 모두 쓴다. [캠페인 보상](02-run-and-deck.md)과 구별한다.

첫 층 검증에서 적 전멸 뒤 영입과 층간 회복은 한 번 일어난다. 2층부터 선택한 난이도의 레거시로 이어진다. 재시작은 같은 경로를 유지한다. 시작 화면으로 돌아가 **캠페인 시작**을 선택하면 기본 경로로 복귀한다.

- **2체 검증**과 **3체 검증**에서는 집중·분산, **기믹 2체**에서는 예고 소유자와 흡수·무효를 비교한다. 기믹 2체는 쉬움에서도 고정 기믹을 쓴다.
- [보스 강타](../src/config/boss-opener.ts)는 황동 진자의 평타와 강타, [쌍보스](../src/config/twin-opener.ts)는 장벽 수호자와 진자의 합산 예고를 시험한다. 캠페인 20층의 적과 수치가 다르다.

## 시뮬레이션 결과 읽기

| 명령 | 측정 범위 |
| --- | --- |
| `pnpm run sim:campaign` | [기본 100층](../src/sim/campaign/campaign.ts) 고정 세 시드·세 난이도·여섯 경로의 결과와 턴 분포 |
| `pnpm --silent run sim:campaign --json` | 같은 표본의 [정책별 요약·층별 도달자](../src/sim/campaign/report.ts)와 [턴별 입력·정산](../src/sim/campaign/observe.ts) |
| `pnpm run sim:campaign --pressure` | [P6c2b](audit/2027-01-01-p6c2b-campaign-pressure.md)의 후반 조정 비교. `--json`을 더하면 10층 R, 타이머·룰렛, 이전 강타·보상 축소·현행 분기와 추가 시드별 입력을 본다. |
| `pnpm run sim:campaign --growth` | [P7a](audit/2027-01-01-p7a-long-run-rewards.md)의 20층 기준 전투와 21–100층 보상 모형. `--json`은 정책별 후보 수, 선택 뒤 HP·대기·누적 강화와 보유·진화 수를 출력한다. 20층 격파 뒤에는 새 전투를 실행하지 않는다. |
| `pnpm run sim:balance --seed 4242` | [단일 전투 조합](../src/sim/cli.ts). 기본 다중 시드는 레거시 3구역 진단도 출력한다. |
| `pnpm run sim:run --seed 4242` | [레거시 15층](../src/sim/run/cli-run.ts) 덱 정책과 BASELINE·SKILLED. `--with-floor`로 FLOOR 추가 |
| `pnpm --silent run sim:run --audit --json` | [레거시 저콤보 진단](../src/sim/run/run-audit.ts). 기본 3시드·세 난이도에서 기존 108런과 NOVICE 36런을 분리한다. 종료 코드는 기존 회귀 기준을 따른다. |

옵션 없는 캠페인 명령은 현재 100층을 읽는다. `--pressure`와 `--growth`는 `campaignThroughEngineRoom`으로 당시 20층 경로를 재구성한다. [첨탑의 하트 갈래와 실제 완주](audit/2027-01-01-p9e-origin-spire.md), [관문의 짧은 입력과 합동 강타](audit/2027-01-01-p9d-wave-gate.md), [정렬실의 시드 4242와 표적·공급 비교](audit/2027-01-01-p9c-alignment-hall.md), [쌍궤의 표적과 정비 대조](audit/2027-01-01-p9b-twin-orbit.md), [도서관 한 시드와 같은 판 대조](audit/2027-01-01-p9a-shadow-library.md), [제련실의 고정 입력과 소수 시드](audit/2027-01-01-p8c-red-foundry.md), [수맥 소수 시드 재현법](audit/2027-01-01-p8b-quiet-waterway.md)과 [기존 30층 실측](audit/2027-01-01-p8a-balance-spire.md)을 참고한다. [조정 전 54런](audit/2027-01-01-p6c2a-campaign-baseline.md)은 [v0.21.0의 #63 병합본](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/b4127656638cd66ca1847f874f937eba087cf2e3) 기록이다. [후반 비교](../src/sim/campaign/pressure.ts)는 20층 강타 이전 값만 같은 코어에서 복원해 비교한다. 테스트용 보상 변경은 실제 게임에 적용되지 않는다.

[이전 20층에서 도입한 정책](audit/2027-01-01-p6c2a-campaign-baseline.md)은 5×6·15초·낙차 ON에서 `ONE_SWAP`(스킬 없이 한 칸), `ENTRY`(세 시작 리더의 짧은 입력), `PUZZLE`과 `TACTICAL`(같은 이동 한도의 퍼즐·공략)을 비교한다. 시드는 4242·2027·31415로 고정한다. 브라우저 설정이나 `?debug`를 쓰지 않는다. 패배 자체는 명령 실패가 아니다. 한 층에서 30턴을 써도 승패가 나지 않으면 해당 런을 `LIMIT`으로 구별한다. [이동 정책](../src/sim/campaign/moves.ts)은 구름을 미리 들여다보지 않고 초암흑 드롭을 추적한다. 공략 정책은 동점이면 독을 덜 밟는 경로를 택한다. 색 수, 독 피해·정화, 구름 노출 턴과 보상 선택까지 합친 층간 회복은 정산 후 측정한다.

레거시 `sim:run --audit`은 `--seeds 4242,2027`로 시드를 제한할 수 있다. NOVICE는 보통 한 칸을 교환하지만 붓질 중에는 세 칸을 움직인다. [과거 측정](audit/2027-01-01-p0-low-combo.md)은 당시 코어와 봇의 결과다. 현행 캠페인의 분포나 실제 입문자의 완주율로 해석하지 않는다.

## 코드 지도

| 위치 | 책임 |
| --- | --- |
| [src/main.ts](../src/main.ts) | 화면 전환, 입력과 프레임, 전투와 런 연결 |
| [src/domain](../src/domain/) · [run](../src/domain/run/) | 시드·보드·매치·공격 정산, 층 전이와 보상. DOM과 실제 시계는 밖에 둔다. |
| [src/config](../src/config/) | [기본 규칙](../src/config/rules.ts), [난이도와 보드 선택](../src/config/session-options.ts), 유닛과 층 데이터 |
| [src/ports](../src/ports/) · [src/adapters](../src/adapters/) | 입력, Three.js 2.5D, Svelte 5 Runes UI, Web Audio, 브라우저 설정 저장 |
| [tests](../tests/) · [src/sim](../src/sim/) · [scripts](../scripts/) | 도메인 계약, 시뮬레이션 정책과 명령 진입점 |
| [tools/blender](../tools/blender/) · [public/assets](../public/assets/) | 제작 스크립트와 게임용 GLB·WebP |
| [manual](../manual/) · [screenshots](../screenshots/README.md) | 현행 플레이어 안내와 버전별 검수 기록 |

[아키텍처](06-tech-stack-and-architecture.md)와 [코드 규칙](conventions/code-style.md)을 먼저 확인한다. 난이도, 보드, 잡기 방식, 조작 시간, 낙차, 마우스 안정화, 음소거는 [선호값 검증](../src/config/player-settings.ts)과 [브라우저 저장](../src/adapters/browserSettings.ts)에서 관리한다. [층 정찰 저장](06-tech-stack-and-architecture.md#층-정찰-저장과-복원)은 별도 키를 쓰며 기본 캠페인의 2~100층 정찰 진입 시점을 기록한다.

[보상 예시와 저장 호환](audit/2027-01-01-p10c-rewards.md)은 아래 두 계약에 `tests/reward-preview.test.ts`, `tests/deck-comparison.test.ts`를 더해 확인한다. 공개 예시판의 강화 1회 차이와 실전 한 턴의 누적 강화 전체 제거를 구별한다.

[보통 98층과 이전 도전](audit/2027-01-01-p10b-combat.md)은 `pnpm test tests/campaign-checkpoint.test.ts tests/origin-spire.test.ts`로 대조한다. 새 게임은 v0.32 규칙을 사용한다. 이어하기는 판독 결과의 `run`을 사용하고 다음 저장에도 `edition`을 남긴다. 실험 시 구버전 91층 정찰의 보통 강타와 새 캠페인의 시계를 구별한다.

[재개 검수](audit/2027-01-01-p7b-zone-checkpoint.md)는 `pnpm test tests/campaign-checkpoint.test.ts tests/player-settings.test.ts`로 실행한다. 실제 화면은 디버그 매개변수 없이 별도 브라우저 프로필의 같은 주소에서 확인한다. 새 게임과 재시작의 삭제 확인을 시험할 때는 사용자 프로필을 사용하지 않는다.

## 게임 애셋 제작

- [전체 GLB 빌드](../scripts/build-assets.mjs)는 PATH에서 `blender`를 찾는다. 설치 버전과 Python API를 확인한다. `pnpm run assets:build`로 [모델 생성](../tools/blender/build_all.py)과 [glTF Transform·Meshopt 압축](../scripts/compress-glbs.mjs)을 실행한다. 임시 디렉터리의 `puzzle-lets-puzzle-glb-raw`를 비우므로 작업 전 해당 경로를 확인한다.
- 일부 모델만 작업할 때는 분리된 작업 디렉터리에 내보내고 `pnpm run assets:compress --in <raw> --out public/assets/models`로 압축한다. [회랑](../tools/blender/build_gallery.py)은 `--only model`, `bosses`, `patrol` 중 하나를, [기관실](../tools/blender/build_engine_room.py)은 `--only rotor`, [첨탑](../tools/blender/build_balance_spire.py)·[수맥](../tools/blender/build_quiet_waterway.py)·[제련실](../tools/blender/build_red_foundry.py)·[도서관](../tools/blender/build_shadow_library.py)·[쌍궤](../tools/blender/build_twin_orbit.py)·[정렬실](../tools/blender/build_alignment_hall.py)·[관문](../tools/blender/build_wave_gate.py)·[근원의 첨탑](../tools/blender/build_origin_spire.py)은 `--only models`를 지정한다.
- 배경은 구역별 스크립트로 `--only plates`를 렌더하고 `cwebp`로 변환한다. 실제 인수와 제작 근거는 [파수기·회랑](audit/2027-01-01-p5a-stone-gallery.md), [보스](audit/2027-01-01-p5b-gallery-bosses.md#제작-출처와-재현), [초계기](audit/2027-01-01-p6a-gallery-campaign.md), [기관실](audit/2027-01-01-p6b-engine-room.md#제작-출처와-재현), [첨탑](audit/2027-01-01-p8a-balance-spire.md#제작-출처와-재현), [수맥](audit/2027-01-01-p8b-quiet-waterway.md#제작-출처와-재현), [제련실](audit/2027-01-01-p8c-red-foundry.md#제작-출처와-재현), [도서관](audit/2027-01-01-p9a-shadow-library.md#제작-출처와-재현), [쌍궤](audit/2027-01-01-p9b-twin-orbit.md#제작-출처와-재현), [정렬실](audit/2027-01-01-p9c-alignment-hall.md#제작-출처와-재현), [관문](audit/2027-01-01-p9d-wave-gate.md#제작-출처와-재현), [근원의 첨탑](audit/2027-01-01-p9e-origin-spire.md#제작-출처와-재현)에 있다. [미술 방향](10-enemy-art-direction.md)에 따라 편집 가능한 스크립트와 경량 실행본을 함께 관리한다.

## 플레이어 매뉴얼

[HTML 원본](../manual/index.html)과 [스타일](../manual/guide.css)을 수정하고 저장소 루트에서 다음 명령을 실행한다. 게임 의존성 설치 없이 Node.js로 빌드할 수 있다.

```sh
node manual/build.mjs
```

- 첫 층의 조작 튜토리얼은 바로 보여 주고, 이후 구역의 구체적인 경로·정답과 결과 화면은 기본적으로 닫힌 `예시 풀이 보기`에 둔다. 일반적인 판단 기준과 UI 읽기 힌트는 펼치지 않아도 보이게 해 발견·수련의 즐거움을 지킨다.
- `manual/_site/index.html`을 브라우저에서 연다. 링크는 프로젝트 하위 주소에서도 동작하도록 상대 경로를 쓴다. 게임 `dist/`와 매뉴얼 빌드 결과는 커밋하지 않는다.
- [빌더](../manual/build.mjs)는 패키지 버전과 현재 Git 소스 커밋(12자리)으로 화면의 기준 체크포인트를 표시한다. README나 검수한 버전과 다르면 중단한다. [PR 동기화 절차](conventions/workflow-and-versioning.md#현행-문서-점검)에 따라 동작과 화면을 확인한 뒤에만 `reviewedVersion`을 갱신한다. 예전 이미지가 빌드 폴더에 남으면 해당 파일의 출처를 확인하고 생성본만 정리한다.
- [Player manual 워크플로](../.github/workflows/manual.yml)는 `main`의 매뉴얼·워크플로·패키지·README 변경 또는 `main`에서 수동 실행할 때만 배포한다. 빌드는 저장소 읽기, 배포는 `github-pages` 환경에서 `pages: write`와 `id-token: write`를 사용한다. 업로드 대상은 `manual/_site/`의 HTML, CSS와 본문에서 선택한 WebP뿐이다.
- 최초 공개는 병합 후 저장소 관리자가 **Settings → Pages → Build and deployment → Source → GitHub Actions**를 선택한다. 필요하면 **Actions → Player manual → Run workflow → main**으로 실행한다. 배포 후 작업이 반환한 URL에서 버전·배포 소스 커밋, 목차 이동과 이미지 확대를 확인한다. 로컬 미리보기만으로 공개 성공을 기록하지 않는다.
