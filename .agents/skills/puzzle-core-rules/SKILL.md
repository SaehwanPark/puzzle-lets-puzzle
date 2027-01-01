---
name: puzzle-core-rules
description: >-
  Use when designing, implementing, modifying, or reviewing pure TypeScript puzzle
  simulation logic: board state, orb swapping/rotation/hover mechanics, match and
  shape detection (2Way, Row, L, Cross, 3x3, vertical Heart column), combo/damage
  resolution, board hazards, clean finish, momentum, or seeded replays.
---

# Puzzle Core Rules

렌더링·입력·DOM과 완전히 분리된 **순수 TypeScript 퍼즐 코어 시뮬레이션**을 설계·구현·검토한다.

[09](../../../docs/09-dungeon-100-floor-design.md)의 특수 공격·적 기믹·조작 장애를 구분한다. 캠페인과 검증 편대는 타격별 집중·2Way·광역을 지원한다. 발동이 겹쳐도 같은 타격에서 대상 ID를 중복하지 않는다. 핵심 조작과 결정론 계약 보존.

## 시작 전에 읽을 문서

- 조작·한 턴 흐름·모멘텀: [01-concept-and-controls.md](../../../docs/01-concept-and-controls.md)
- 퍼드 규칙 유지/수정/삭제: [03-pad-rules.md](../../../docs/03-pad-rules.md)
- 미정·충돌 사항: [07-decisions-and-open-questions.md](../../../docs/07-decisions-and-open-questions.md)
- 구현/테스트 기준: [code-style.md](../../../docs/conventions/code-style.md), [testing.md](../../../docs/conventions/testing.md)

## 핵심 설계 제약

- **순수 코어 경계**: 코어 모듈에는 DOM, `window`, Three.js/렌더러, `Math.random()`, `Date.now()`를 직접 호출하지 않는다. 난수(시드 PRNG)와 시간 델타(`dt`)는 입력으로 주입한다.
- **결정론적 2D 그리드**: 카메라 각도·3D 레이캐스팅과 무관하게 순수 수학 좌표와 불변 상태 전이(command/event → next state + domain events)로 모델링한다. 리플레이와 헤드리스 시뮬레이션이 같은 엔진을 재사용할 수 있게 한다.
- **타입으로 규칙 고정**: 보드 크기, 속성(5속성+회복; 방해/독 별도 상태), 모양 판정 결과, 기믹 상태, [전투 단계](../../../src/domain/types.ts)(IDLE·HOLDING·MOVING·RESOLVING·ENEMY_ACTING·VICTORY·DEFEAT)를 discriminated union과 불변 타입으로 표현한다.
- **수치 하드코딩 금지**: 쿨타임, 배수, 기본 타이머, 히트스톱 등은 대부분 `[Gemini 제안]` 예시값이다. 설정 데이터로 분리하고 확정 밸런스처럼 주석·문서에 못 박지 않는다.

## 도메인 함정 체크리스트

구현 또는 리뷰 시 아래 경계와 미정 항목을 확인한다.

- [페이즈 판정](../../../src/domain/enemy-phase.ts)은 전환 시점과 효과의 발효 턴을 구분한다. 예약된 무효는 다음 입력 정산 후 붙이며 지연이나 보드 예고 정지로 연장하지 않는다. 표시한 발효 시점과 실제 타격을 비교한다.
- [구역 복원](../../../docs/06-tech-stack-and-architecture.md#구역-저장과-복원)은 보상 확정 뒤의 정찰 상태부터 시작한다. `exit`는 경로 종료에만 쓴다. 같은 시드의 연속 진행과 복원 직후 첫 보드·적·입력 정산을 비교하고, 지나간 보상·회복이나 추첨을 다시 실행하지 않는다. [보통 98층](../../../tests/origin-spire.test.ts)처럼 규칙이 달라지면 검증된 이전 경로와 새 경로를 구별하고 다음 저장의 규칙판도 대조한다.
- **보드 크기**: 시작 시 5행×6열(기본) 또는 6행×7열. 런 중 보드 크기 변경 없음.
- **낙차**는 기본 ON이다. OFF에서는 추가 매치를 무득점으로 정리한다. 회복 우선 보충은 즉시 매치되지 않는 새 빈칸만 쓴다. 자연 낙차와 기존 드롭은 보존한다.
- **모양 판정 중첩**: 연결 컴포넌트에서 4개(2Way), 가로 1줄(횡강), L자(5개), 십자(5개), 3×3(무효관통), 세로 회복 1줄(추가타)이 동시에 성립하거나 겹치는 케이스를 명시적 계약으로 다룬다.
- **실시간 기믹 변환**: `[Gemini 제안]` 조작불가 테이프(Space 부유로 통과), 구름(커서 3×3 투시), 잠금(L자 또는 내구도에 따른 2×2 회전), 룰렛(시간 정지/슬로우 연동), 독(이동 중 접촉 피해)은 코어 이벤트로 표현한다.
- **현행 파라미터**: 15초(50–400%), 첫 보드 변형 시작, 별도 리더 슬롯, 클린 피니시 +1.5%/0.5초 최대 +15%. 클린 피니시의 모멘텀·쿨타임 가속 없음. 너울·거센너울은 도형 타격 시 CD 3 이상인 붓질 서브만 턴당 한 번 1턴 충전한다. 나머지 숫자는 설정 데이터.

## 검증

- 타입과 불변식으로 보장되지 않는 **핵심 계약**(모양 인식, 회전/부유 상태 전이, 같은 시드 재현성, 기믹 상호작용)만 간결한 단위 테스트로 작성한다.
- 코드/런타임 변경이 없으면 테스트를 실행하지 않는다.

## 범위 밖

- 유닛 로스터·진화 시너지·공정성 밸런싱은 [unit-balance-audit](../unit-balance-audit/SKILL.md)로, 포인터/키보드 이벤트·레이아웃·HUD·사운드는 [gameplay-input-hud](../gameplay-input-hud/SKILL.md)로 넘긴다.
