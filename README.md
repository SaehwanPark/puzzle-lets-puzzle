# 퍼즐좋아퍼즐

PC 마우스·키보드 환경에 맞춰 재해석하는 **실시간 양손 조작 로그라이트 퍼즐 액션 게임** 저장소입니다.

> **현재 상태 (`0.0.8`):** 웹 Gemini 조언가가 제안한 Slice 2e([docs/advisor/gemini-next-after-2d-answer.md](docs/advisor/gemini-next-after-2d-answer.md), `[Gemini 제안]`)를 반영해 **측정 센서 수리**(전선 1칸 `Space` 부유 통과, 가중치 BFS 전선·테이프 회피, `FLOOR` 방해 없는 보드 3~5콤보 안정 수행, `SKILLED` 모양 실패 시 일반 콤보 폴백), **`src/sim/policy.ts` 분해**(`board-scan`, `route-builder`, `profiles`, 얇은 `policy`), **다중 고정 시드 평균 집계**(`[1001, 2025, 4242, 7777, 9999]` 조합별 평균 TTK/DPS + 단일 시드 최악값 진단 + `SKILLED` 감전 vs `FLOOR` 피격 분리 출력), **규칙 경계 보정**(콤보/도형 리더 `floor` 3콤보 진입선 대칭화, 1턴 킬 완화를 위한 3~5턴 전투 기준 임시 적 HP 조정)을 구현했습니다. `tape_wire` 배치와 감전 패널티(`1500ms`)는 브라우저 직접 확인 전이므로 변경하지 않았습니다. 층 등반·덱 스왑·3중 택1·UI 프레임워크·Slice 2f·무거운 퍼즐 AI는 제외했습니다.

## 빠른 실행

```bash
npm install
npm run dev
```

검증 명령: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run sim:balance`.
게임플레이 임시 설정(보드 크기, 타이머, 타이머 시작 규칙, `idleSkillStartsTimer`, 클린 피니시 보너스 증가량, 낙차 플래그, 키 바인딩, 파티 프리셋 3종(`기본`/`지연+방해정지`/`비시너지`), 임시 리더 아키타입 4종 및 `leaderPolicy`/`shieldStackMode`/`shieldExpiryPolicy`, 적 프리셋 8종, 5속성 배수, 모양 겹침/공용 판정 규칙, 방해 수치·정책, 밸런스 통과 기준 `balanceThresholds` 및 취약 시나리오 스냅샷 `PROVISIONAL_VULNERABLE_SCENARIOS`)은 [src/config/provisional.ts](src/config/provisional.ts)에 격리되어 있습니다. 색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터(`src/adapters/`)에 둡니다.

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
| [src/domain/](src/domain/) | 브라우저 의존 없는 순수 TS 퍼즐 코어(RNG, 보드, 매칭, 속성, 6종 모양, 리더 평가/슬롯/경감 합산, 보드 방해·예고, 6단계 해결 파이프라인, 실시간 버프·기믹, 리듀서) |
| [src/ports/](src/ports/) | 화면·오디오·입력 포트 인터페이스 |
| [src/adapters/](src/adapters/) | Slice 2e 임시 어댑터(Canvas 2D 방해·테이프·전선·예고·커서 3×3 투시·복귀 링, 최소 DOM 오버레이·적 프리셋 8종·파티 프리셋 3종·`취약 조합 로드` 드롭다운·좌측 하단 리더 왕관 토글/요약/발동 배지·지연/방해정지/예고 칩·카드 카운트업, `getCoalescedEvents` 입력, Web Audio 콤보/모양/리더/기믹/방해/감전 SFX) |
| [src/sim/](src/sim/) | `[PROVISIONAL / Gemini 제안]` 결정론적 밸런스 하네스(`types`, `board-scan`, `route-builder`, `profiles`, `policy`, `runner`, `aggregate`, `report`, `cli`). 시드 초기 보드·중력·리필을 유지하며 `ControlIntent[]`를 실제 `reduce()`로 실행하고, 고정 시드 5개 평균 TTK/DPS + 단일 시드 최악 진단 + `SKILLED` 감전/`FLOOR` 피격 분리를 출력 (`scripts/sim-balance.mjs`, 단일 시드는 `-- --seed <n>`) |
| [src/config/provisional.ts](src/config/provisional.ts) | `[PROVISIONAL]` 교체 가능한 임시 설정값(파티 프리셋 3종, 임시 리더 4종·정책, 적 프리셋 8종, 모양/상성/타이머/낙차/방해·전선 규칙, `balanceSeeds`, `balanceThresholds`, `PROVISIONAL_VULNERABLE_SCENARIOS`) |
| [tests/](tests/) | 핵심 도메인·하네스 계약 테스트 9파일 46테스트 (Vitest: `attributes`, `shapes`, `resolution`, `duration-skills`, `hazards`, `movement-hazards`, `leader`, `balance-harness`, `domain.contract`) |
| [docs/README.md](docs/README.md) | 설계 참조 문서 목차 및 표기 규칙 (`[사용자 결정]`/`[Gemini 제안]`/`[대체됨]`/`[미정]`) |
| [docs/conventions/](docs/conventions/code-style.md) | 코드 스타일, 테스트·CI, 수직 슬라이스 PR·버전 관리 기준 |
| `.agents/skills/` | 도메인·워크플로별 재사용 에이전트 스킬 ([AGENTS.md](AGENTS.md#재사용-에이전트-스킬) 참고) |
| [CHANGELOG.md](CHANGELOG.md) | `a.b.c` 버전 규칙 기반 변경 이력 |
