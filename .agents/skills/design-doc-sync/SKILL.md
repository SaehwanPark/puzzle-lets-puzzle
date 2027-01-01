---
name: design-doc-sync
description: >-
  Use when recording a new user decision, resolving or updating open questions in
  docs/07-decisions-and-open-questions.md, editing docs/ design docs, or auditing
  code/README/docs for drift between [사용자 결정], [Gemini 제안], [대체됨], and [미정].
---

# Design Doc Sync

설계 참조 문서(`docs/`), `README.md`, `AGENTS.md` 사이의 정합성을 유지하고, **출처 구분이 흐려지는 드리프트**를 막는다.

07의 최신 사용자 방향을 우선하고 08–10의 초안 수치/배치를 완료 구현이나 확정값으로 보고하지 않는다.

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

1. 변경하려는 주제의 `docs/0*.md`와 `docs/07-decisions-and-open-questions.md`를 함께 대조한다.
2. 새 결정/수정 사항의 출처 태그(`[사용자 결정]` / `[Gemini 제안]` / `[대체됨]` / `[미정]`)를 명시한다.
3. 충돌·해소된 항목을 `07-decisions-and-open-questions.md`에 반영하고, `README.md` 요약이나 `AGENTS.md` 링크와 모순이 없는지 확인한다.
4. 코드베이스/런타임 변경이 없는 문서 동기화만 했다면 **테스트/CI를 실행하지 않고 `CHANGELOG.md` 버전도 올리지 않는다.**
