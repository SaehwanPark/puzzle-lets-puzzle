---
name: unit-balance-audit
description: >-
  Use when designing, adding, modifying, or reviewing units, leader/active skills,
  A/B evolution branches, 3-choice draft pools, deck-swap incentives, or floor/enemy
  hazard counters to prevent unfairly weak combinations.
---

# Unit Balance Audit

유닛풀·진화 분기·덱빌딩·층 보상을 설계하거나 점검한다. 최우선 목표는 **`[사용자 결정]`** (Turn 7)인 *"어떤 조합에서도 불합리하게 약하거나 힘들다는 느낌이 들지 않게 하는 것"*이다.

[08 유닛·덱 UX](../../../docs/08-unit-design-roadmap.md)·[09 100층](../../../docs/09-dungeon-100-floor-design.md): 공격형 초보 리더의 높은 저점/괜찮은 고점, 횡강·단속성 2콤보·회복십자, 공급 스킬·서브 쿨감(반복 루프 방지). 방어 특화는 공략 옵션.

## 시작 전에 읽을 문서

- 런 구조·정찰·덱 스왑·3중 택1: [02-run-and-deck.md](../../../docs/02-run-and-deck.md)
- 16기 유닛풀·A/B 진화·3대 안전장치: [04-units-evolutions-balance.md](../../../docs/04-units-evolutions-balance.md)
- 미정 사항: [07-decisions-and-open-questions.md](../../../docs/07-decisions-and-open-questions.md)

## 감사 기준

변경안 또는 신규 유닛을 아래 5가지로 점검한다.

1. **속성·조건 충돌 방지**: `[Gemini 제안]` 리더 스킬은 퍼즐 조건 충족 시 파티 전원 기본 배수를 주고, 일치 속성/모양에는 소폭 추가 보너스를 주는 구조를 유지한다.
2. **저점 붕괴 방지 (Soft Floor)**: 올 오어 낫띵 조건을 피한다. 목표 조건 바로 아래 단계(예: 콤보 1~2개 부족, 회복 십자 실패 시 일반 회복 매칭)에 완충 배수나 경감을 둔다.
3. **기믹 해결 이중 안전장치**: 특정 카운터 서브를 뽑지 못해도 기본 조작(Space 부유, 우클릭 2×2 회전, Shift 대각선, 모양 맞추기)으로 돌파할 수 있는지 확인한다. 카운터 유닛은 필수 열쇠가 아니라 조커여야 한다.
4. **이중 역할 & A/B 진화 대칭**:
   - 모든 유닛은 리더/서브로 전환 가능해 어느 층에서도 완전히 썩지 않아야 한다.
   - 진화 분기는 **A분기(고점 특화 / 최상급 카운터)** vs **B분기(약점 보완 / 역할 전환·캐리 리더 승격)** 의 명확한 선택지를 만든다.
5. **스왑 보상 설계**: 피로도 페널티로 교체를 강제하지 않고 긍정적 보너스(예: `[Gemini 제안]` 벤치 휴식 유닛 첫 턴 쿨타임 충전)로 자발적 교체를 유도한다.

## 출처 및 미정 경계

- [02 보상표](../../../docs/02-run-and-deck.md)와 [04 유닛](../../../docs/04-units-evolutions-balance.md)을 확인한다. 16기와 A/B 진화 32종, 출전 4기 중 별도 리더 지정, 보관함 상한 없음. 기본 캠페인의 5·10·20층 진화와 30층 마지막 진화를 구분한다. 첨탑은 25층만 강화가 가능하다. 영입 후보는 26층에 2기, 28층에 1기다.
- [런 진단](../../../docs/development.md#시뮬레이션-결과-읽기)에서 `sim:campaign`은 기본 30층, `--pressure`와 `--growth`는 과거 20층 기준 대조와 보상 모형, `sim:run`은 레거시 15층이다. 한 칸과 입문 정책을 구분한다. FLOOR나 봇 완주율을 실제 입문자의 증거로 쓰지 않는다. 초기 역할군 제안과 이후 구역 배치는 현행 유닛·보상과 구분한다.

## 검증 방식

- 현재 코어 하네스를 재사용하여 산술 감각에만 의존하지 말고, 순수 코어 엔진 위의 **시드 기반 헤드리스 시뮬레이션**으로 최악 조합·저점·클리어 가능성을 확인한다.
- 결과 보고 시 `확정 규칙 위반 / 저점 위험 / 기믹 독점(카운터 강제) / 미정 사양 의존`으로 구분해 간결히 정리한다.
