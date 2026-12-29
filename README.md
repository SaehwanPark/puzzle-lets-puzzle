# 퍼즐좋아퍼즐

PC 마우스·키보드 환경에 맞춰 재해석하는 **실시간 양손 조작 로그라이트 퍼즐 액션 게임** 저장소입니다.

> **현재 상태 (`0.0.4`):** 웹 Gemini 조언가가 제안한 Slice 2b 분할안([docs/advisor/gemini-slice2b-answer.md](docs/advisor/gemini-slice2b-answer.md), `[Gemini 제안]`)의 **Slice 2b-1**(잠금·초암흑·구름·독, 예고 파이프라인)과 **Slice 2b-2**(테이프·고압 전선, Space 홀드 부유 통과 및 `lastValidHoverCell` 복귀, Shift 대각선 전선 교차 판정, 적 지연 `ENEMY_DELAY`·방해정지 `HAZARD_PAUSE` 스킬 훅, 상단 파티 프리셋 전환, 복합 기믹 테스트 프리셋)가 구현되어 있습니다. 합의된 전체 개발 로드맵이나 최종 기술 스택 확정은 아직 없습니다.

## 빠른 실행

```bash
npm install
npm run dev
```

검증 명령: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`.
게임플레이 임시 설정(보드 크기, 타이머, 타이머 시작 규칙, 클린 피니시 보너스 증가량, 낙차 플래그, 키 바인딩, 파티 프리셋 2종, 적 프리셋 8종, 5속성 배수, 모양 겹침/공용 판정 규칙, 방해 수치·정책)은 [src/config/provisional.ts](src/config/provisional.ts)에 격리되어 있습니다. 색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터(`src/adapters/`)에 둡니다.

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
| [src/domain/](src/domain/) | 브라우저 의존 없는 순수 TS 퍼즐 코어(RNG, 보드, 매칭, 속성, 6종 모양, 보드 방해·예고, 6단계 해결 파이프라인, 실시간 버프·기믹, 리듀서) |
| [src/ports/](src/ports/) | 화면·오디오·입력 포트 인터페이스 |
| [src/adapters/](src/adapters/) | Slice 2b-2 임시 어댑터(Canvas 2D 방해·테이프·전선·예고·커서 3×3 투시·복귀 링, 최소 DOM 오버레이·적 프리셋 8종·파티 프리셋 2종·지연/방해정지/예고 칩·카드 카운트업, `getCoalescedEvents` 입력, Web Audio 콤보/모양/기믹/방해/감전 SFX) |
| [src/config/provisional.ts](src/config/provisional.ts) | `[PROVISIONAL]` 교체 가능한 임시 설정값(파티 프리셋 2종, 적 프리셋 8종, 모양/상성/타이머/낙차/방해·전선 규칙) |
| [tests/](tests/) | 핵심 도메인 계약 테스트 7파일 32테스트 (Vitest: `attributes`, `shapes`, `resolution`, `duration-skills`, `hazards`, `movement-hazards`, `domain.contract`) |
| [docs/README.md](docs/README.md) | 설계 참조 문서 목차 및 표기 규칙 (`[사용자 결정]`/`[Gemini 제안]`/`[대체됨]`/`[미정]`) |
| [docs/conventions/](docs/conventions/code-style.md) | 코드 스타일, 테스트·CI, 수직 슬라이스 PR·버전 관리 기준 |
| `.agents/skills/` | 도메인·워크플로별 재사용 에이전트 스킬 ([AGENTS.md](AGENTS.md#재사용-에이전트-스킬) 참고) |
| [CHANGELOG.md](CHANGELOG.md) | `a.b.c` 버전 규칙 기반 변경 이력 |
