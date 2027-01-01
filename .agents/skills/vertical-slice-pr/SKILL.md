---
name: vertical-slice-pr
description: >-
  Use when implementing a feature, fix, or GitHub issue end-to-end as a vertical
  slice: opening a WIP PR early, pushing progress, commenting on the PR thread,
  updating docs/checklists/CHANGELOG.md, merging to main, deleting the temp
  branch, or replying to and closing a GitHub issue.
---

# Vertical Slice PR Workflow

수직 슬라이스 구현 및 GitHub 이슈 처리 시 [workflow-and-versioning.md](../../../docs/conventions/workflow-and-versioning.md)의 표준 절차를 빠짐없이 수행한다.

## 절차

1. **브랜치 & WIP PR 조기 생성**
   - `main`에서 작업 브랜치를 생성한다(이슈가 있으면 이슈 맥락을 연결).
   - 첫 유의미한 커밋 후 즉시 **WIP PR**(draft 또는 `[WIP]` 제목)을 연다.
   - PR 본문에 세 요소를 반드시 채운다:
     - **무엇(What)**: 끝단에서 동작하는 결과.
     - **어떻게(How)**: 변경 모듈·타입 경계·검증 방식.
     - **왜(Why)**: 문제 정의와 근거(`[사용자 결정]`/`[Gemini 제안]`/`[미정]` 구분).
2. **점진 구현 & 푸시**
   - 진척이 있을 때마다 리모트 브랜치에 푸시한다.
   - 설계 변경, 트레이드오프, 막힌 지점, 검증 결과는 **PR 스레드 코멘트**로 남긴다.
   - 코드가 커지면 단일 함수·파일을 쪼개고, 필요하면 유닛테스트도 함께 리팩토링한다.
3. **검증**
   - 코드베이스·런타임 변화가 있을 때만 [testing.md](../../../docs/conventions/testing.md)에 따라 필요한 검증을 실행한다. 문서·규칙만 바꾼 슬라이스는 테스트/CI를 실행하지 않는다.
4. **동기화 및 `CHANGELOG.md` 북키핑**
   - 매 PR에서 [현행 문서 점검](../../../docs/conventions/workflow-and-versioning.md#현행-문서-점검)을 수행한다. 실제 코드·설정, README·매뉴얼·설계, 버전·실행 화면을 대조한다. 게임 버전이나 매뉴얼 변경 시 `node manual/build.mjs`로 확인하고 검증 범위를 PR에 남긴다.
   - [workflow-and-versioning.md](../../../docs/conventions/workflow-and-versioning.md#버전-규칙-abc) 규칙대로 `CHANGELOG.md`를 업데이트한다(코드/런타임 무변경 → 버전 변화 없음, 슬라이스 완료 → `c++`, 엔드유저 체감 변화 → `b++` / `c=0`, 메이저 → `a++` / `b=0, c=0`).
5. **머지 & 정리**
   - 독립 검수 요청까지 위임받은 경우 draft로 인계하고 멈춘다. 병합 담당자는 승인 범위에서 WIP/draft를 해제하고 `main`에 머지한다.
   - 머지 전에 슬라이스 완성 상태의 대표 스크린샷 1~3장을 작업 브랜치의 `screenshots/`에 추가한다(이름 `screenshots/slice-<슬라이스>-<번호>-<화면>.png`, PNG 우선, 작은 용량, 한글이 읽히게). 자세한 규칙은 [workflow-and-versioning.md](../../../docs/conventions/workflow-and-versioning.md#머지-스크린샷-기록-screenshots)를 따른다.
   - 임시 작업 브랜치(로컬/리모트)를 삭제한다.
6. **GitHub 이슈 마무리 (이슈 기반 작업일 때)**
   - 이슈에 **무엇을 어떻게 처리했는지(PR 링크, 변경 요약, 검증 여부)** 답글을 남긴 뒤 이슈를 닫는다.

## 주의

- 사용자 승인 없이 파괴적 git 명령(`push --force`, 미추적 파일 삭제 등)을 실행하지 않는다.
- 작업 전후로 관련 없는 미추적 파일이나 다른 사용자의 변경을 섞어 커밋하지 않는다.
