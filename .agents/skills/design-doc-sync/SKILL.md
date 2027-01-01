---
name: design-doc-sync
description: >-
  Use when recording a new user decision, resolving or updating open questions in
  docs/07-decisions-and-open-questions.md, editing docs/ design docs, or auditing
  code/README/docs for drift between [사용자 결정], [Gemini 제안], [대체됨], and [미정].
---

# Design Doc Sync

설계 참조 문서(`docs/`), `README.md`, `AGENTS.md` 사이의 정합성을 유지하고, **출처 구분이 흐려지는 드리프트**를 막는다.

07의 최신 사용자 방향을 우선한다. 08~10에서 실제 적용한 범위와 검증 전인 수치·배치를 구분한다.

## 시작 전에 읽을 문서

- 표기 규칙과 읽는 규칙: [docs/README.md](../../../docs/README.md)
- 결정/대체/미정 기준선: [07-decisions-and-open-questions.md](../../../docs/07-decisions-and-open-questions.md)
- 초기 이력 원본(최신 사용자 결정으로 대체 가능): [gemini-pinned-chat.md](../../../docs/source/gemini-pinned-chat.md)

## 불변 규칙

- **`[사용자 결정]` 승격 조건**: 사용자가 직접 선택·지시·승인한 기록이 있을 때만 `[사용자 결정]`으로 표기한다. 질문("어떨까?"), 제안("~하면 좋을듯?"), 침묵은 확정이 아니다.
- **원본 보존**: `docs/source/gemini-pinned-chat.md`는 수정하지 않는 원본 스냅샷이다. 새 사용자 결정은 해당 주제 문서와 `docs/07-decisions-and-open-questions.md`에 날짜/근거와 함께 추가한다.
- **대체 이력 유지**: 이전 내용을 지우지 말고 `[대체됨]`으로 표시해 새 결정이 왜 덮어썼는지 추적 가능하게 둔다.
- **계획과 현행 분리**: [현행]·[개발 계획] 태그 사용. **미합의 로드맵 금지**: 사용자가 선택하지 않은 다음 단계 후보를 "확정 로드맵"이나 "예정 마일스톤"처럼 적지 않는다.
- **환경 사실 분리**: 로컬 설치 도구(예: Blender 5.3.1 CLI) 같은 사실은 설계 결정과 섞지 않고 별도로 적는다.

## 동기화 절차

1. 대상 버전의 코드·설정·화면과 [문서 지도](../../../docs/README.md)를 대조한다. 초기 결정·이전 감사·설계안이 구현을 입증하지 않는다.
2. 새 결정의 출처와 날짜, 대체·미정 여부를 07과 해당 주제에 남긴다. 과거 증거는 당시 날짜나 버전과 함께 보존한다.
3. 매 PR의 [현행 문서 점검](../../../docs/conventions/workflow-and-versioning.md#현행-문서-점검)을 따른다. README는 소개, 매뉴얼은 플레이, 개발 가이드는 실행·검증을 맡는다. 화면이 달라지면 디버그 없는 실제 캡처와 예시를 맞춘다.
4. 게임 버전을 바꿀 때 [구역 저장 호환성](../../../docs/06-tech-stack-and-architecture.md#구역-저장과-복원)과 이어하기 안내를 대조한다. 버전이 다른 저장본의 자동 이전을 가정하지 않는다. 게임 버전이나 매뉴얼 변경 시 패키지와 검수 버전을 대조하고 `node manual/build.mjs`로 확인한다. 문서만 바뀌면 게임 테스트·CI와 버전 상승은 생략한다.
