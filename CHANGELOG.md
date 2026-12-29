# Changelog

버전 형식은 `a.b.c`를 따른다. 상세 규칙은 [docs/conventions/workflow-and-versioning.md](docs/conventions/workflow-and-versioning.md)를 본다.

- 코드베이스·런타임 수정 없음: 버전 변화 없음
- 수직 슬라이스 1개 완료: `c++`
- 엔드유저 기준 의미 있는 행동·경험 변화: `b++` (`c=0`)
- 메이저 릴리즈 변경: `a++` (`b=0`, `c=0`)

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

## Unreleased (기준선 `0.0.0`)

설계 참조 문서(`docs/`), 저장소 규칙, 에이전트 스킬 정리 단계.
