# 개발 가이드

[프로젝트 소개](../README.md) · [설계 문서 지도](README.md) · [변경 이력](../CHANGELOG.md)

## 실행과 빌드

[package.json](../package.json)의 `version`, `packageManager`, `scripts`와 [잠금 파일](../pnpm-lock.yaml)을 기준으로 삼는다. Node.js 24 이상과 지정된 pnpm을 권장한다. 게임은 TypeScript 6, Svelte 5, Vite 8, Three.js와 WebGL 2, Web Audio를 사용한다. 로컬 실행에는 커밋된 GLB와 WebP를 사용하므로 Blender가 필요 없다.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

[Vite](../vite.config.ts)가 출력하는 주소를 연다. 기본 포트는 5173이다. 설정 복원을 비교할 때는 `pnpm run dev --host 127.0.0.1 --port 5173 --strictPort`로 주소를 고정하고 동일 프로필에서 연다. `localhost`와 `127.0.0.1`은 서로 다른 출처다. 일반 화면을 확인할 때는 URL에서 `?debug=1`을 뺀다.

| 목적 | 필요한 명령 |
| --- | --- |
| 타입과 코드 스타일 | `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check` |
| 바뀐 동작의 Vitest 계약 | 예를 들어 `pnpm test tests/gallery-campaign.test.ts -t 'P6b hard 4242'` |
| 게임 배포본 | `pnpm run build`로 타입 검사 후 `dist/` 생성, `pnpm run preview`로 확인 |

[테스트 원칙](conventions/testing.md)에 따라 바뀐 범위만 검증한다. 문서만 고치면 게임 테스트와 버전 변경은 생략한다.

## 어떤 경로를 보고 있는가

- **캠페인 시작**은 [기본 경로](../src/config/run-routes.ts)다. [석조 회랑](../src/config/gallery-campaign.ts)과 [정밀 기관실](../src/config/engine-room.ts)을 [구역 조합](../src/config/campaign.ts)으로 연결한다. 실제 20층 진행은 [캠페인 입력 계약](../tests/gallery-campaign.test.ts)으로 확인한다.
- **회랑 비교**는 첫 10층에서 끝난다. **레거시**는 [15층 구성](../src/config/floors.ts)을 쓴다. **검증 · 1층만** 계열은 [해당 전투](../src/config/trial-openers.ts)로 레거시의 첫 층을 대체한다. 샌드박스는 파티와 적 프리셋을 바꿔 보는 독립 전투다.
- 개발 서버의 `?debug=1`은 버전 표시와 런 상단의 취약 런 로더를 노출한다. [북마크](../src/config/bookmarks.ts)는 어려움·5×6으로 레거시 시드를 재생한다. [설정 분리](audit/2027-01-01-settings.md) 덕분에 시작 화면으로 돌아가면 기존 선호값을 쓴다.

## 시뮬레이션 결과 읽기

| 명령 | 측정 범위 |
| --- | --- |
| `pnpm run sim:balance --seed 4242` | [단일 전투 조합](../src/sim/cli.ts). 기본 다중 시드는 레거시 3구역 진단도 출력한다. |
| `pnpm run sim:run --seed 4242` | [레거시 15층](../src/sim/run/cli-run.ts) 덱 정책과 BASELINE·SKILLED. `--with-floor`로 FLOOR 추가 |
| `pnpm --silent run sim:run --audit --json` | [레거시 저콤보 진단](../src/sim/run/run-audit.ts). 기본 3시드·세 난이도에서 기존 108런과 NOVICE 36런을 분리한다. 종료 코드는 기존 회귀 기준을 따른다. |

`--seeds 4242,2027`로 시드를 제한할 수 있다. NOVICE의 목표는 짧은 교환 한 번이다. [과거 측정](audit/2027-01-01-p0-low-combo.md)은 당시 코어와 봇의 결과다. 20층 캠페인의 분포나 실제 입문자의 완주율로 해석하지 않는다.
