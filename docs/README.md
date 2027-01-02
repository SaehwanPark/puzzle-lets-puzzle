# 퍼즐좋아퍼즐 문서 지도

[프로젝트 소개](../README.md) · [플레이어 매뉴얼](https://saehwanpark.github.io/puzzle-lets-puzzle/) · [로컬 매뉴얼](development.md#플레이어-매뉴얼) · [개발 가이드](development.md)

## 현재 플레이할 수 있는 범위

**v0.34.0 · 2027-01-01** · [게임 버전](../package.json)과 [기본 경로](../src/config/run-routes.ts) 기준. 석조 회랑부터 근원의 첨탑까지 10개 구역, 1–100층을 플레이할 수 있다. 2~100층 각 층 정찰에서 [최근 한 지점만 저장](../manual/images/resume.webp)한다. 다시 열면 이어하기와 1층부터 새로 시작 중에 고른다. 패배·완주 시 기록을 지운다. 100층 두 적을 격파하면 완주한다. 같은 브라우저 프로필과 출처에서 환경설정을 따로 복원한다. [출격 준비](../manual/images/settings.webp)에서 설정 키가 없으면 쉬움을 먼저 고른다. 새 보통 도전의 [98층](audit/2027-01-01-p10b-combat.md)은 평타 다음 턴에 강타가 온다. 이전 기록에는 v0.31 시계를 유지한다. 출격 준비 예시는 v0.31.1, 이어하기는 v0.34.0 화면이다. [첫 전투](../manual/images/first-move.webp), [세 문지기](../manual/images/sentinels.webp)와 [결전](../manual/images/summit.webp)은 v0.31.0 화면이다.

v0.33.0 [덱 발동 비교](../manual/images/deck-activation.webp)와 [정찰 대응 안내](../manual/images/counter-guide.webp)는 기존 전투 규칙에 정보를 추가했다. v0.34.0은 2~100층 매 층 정찰 자동 저장과 화면 안 확인 대화상자로 이어하기·새로 시작 선택을 정리했다.

사용자 방향은 [07](07-decisions-and-open-questions.md)에서 가장 최근 결정을 먼저 확인한다. 실제 동작은 변경할 버전의 코드·설정·실행 화면으로 확인한다. 01~06의 앞부분이 주제별 구현 설명이고, 접힌 부분은 당시 기록이다.

| 질문 | 기준 문서 |
| --- | --- |
| 어떻게 실행하고 무엇을 검증하는가 | [개발 가이드](development.md) · [코드 스타일](conventions/code-style.md) · [테스트 범위](conventions/testing.md) |
| 조작과 설정은 언제 적용되는가 | [01 콘셉트와 조작](01-concept-and-controls.md) |
| 어떤 층에서 무엇을 얻고 교체하는가 | [02 런 구조와 덱](02-run-and-deck.md) |
| 매치·낙차·편대·강타는 어떻게 정산하는가 | [03 퍼즐과 전투 규칙](03-pad-rules.md) |
| 유닛과 진화의 효과를 어떻게 해석하는가 | [04 유닛·진화·밸런스](04-units-evolutions-balance.md) |
| 화면과 소리가 전달하는 정보는 무엇인가 | [05 시청각 디자인](05-audiovisual.md) |
| 상태·입력·렌더링은 어디서 만나는가 | [06 기술 스택과 아키텍처](06-tech-stack-and-architecture.md) |

## 설계 목표와 남은 검증

- [08 유닛과 덱 비교](08-unit-design-roadmap.md)에서 입문 공격 리더, 색 공급, 성장과 선택의 득실을 다룬다.
- [09 던전 로드맵](09-dungeon-100-floor-design.md)에서 100층의 난이도와 전투·보상 구성을 설계한다. §5의 1–100층은 코드와 대조한다. [근원의 첨탑에서 고른 정비와 마지막 공세](audit/2027-01-01-p9e-origin-spire.md), [파동 관문의 장벽 해제와 합동 강타](audit/2027-01-01-p9d-wave-gate.md), [정렬실에서 바뀌는 흡수와 무효](audit/2027-01-01-p9c-alignment-hall.md), [쌍궤의 표적과 공세 창](audit/2027-01-01-p9b-twin-orbit.md), [도서관의 십자·정비·대응 한 턴](audit/2027-01-01-p9a-shadow-library.md), [제련실 정비와 부유 비교](audit/2027-01-01-p8c-red-foundry.md), [수맥 실측과 기술 전이 사례](audit/2027-01-01-p8b-quiet-waterway.md), [첨탑 실측](audit/2027-01-01-p8a-balance-spire.md)과 과거의 [장기 성장 모형](audit/2027-01-01-p7a-long-run-rewards.md)을 구분한다. [100층 통합 감사](audit/2027-01-01-p10-campaign.md)는 같은 정책의 난이도별 결과와 보정 후보를 구분한다. 사람의 체감은 별도 검수 대상이다.
- [10 적·전장 미술](10-enemy-art-direction.md)에서 조형과 전장 레이어, 연출의 검수 기준을 다룬다.

15층 레거시는 회귀 비교용이다. 당시 20층의 [P6c2a 기준선](audit/2027-01-01-p6c2a-campaign-baseline.md)은 세 시드의 저콤보·공급·회복·공략을 분석했다. [v0.22.0 비교](audit/2027-01-01-p6c2b-campaign-pressure.md)에서는 공격 보상을 유지하고 20층 거상의 강타를 조정했다. 봇의 완주와 사람의 체감을 구별한다. 수치와 배치 제안은 검수 전까지 확정하지 않는다. 문서 요청으로 후속 구현을 시작하지 않는다.

## 버전별 검수 기록

아래는 **2027-01-01**에 작성한 [감사 보고서](audit/)다. 표의 버전은 당시 기준판 또는 변경을 반영한 버전이다. 보고서 안의 전후 비교, 명령 결과와 이미지는 그 시점에 한정한다. 전체 기록은 [변경 이력](../CHANGELOG.md)과 [스크린샷 이력](../screenshots/README.md)을 따라간다.

| 버전 | 당시 확인한 내용 |
| --- | --- |
| 0.6.0 · 0.6.1 | [15층 기준선](audit/2027-01-01-p0-baseline.md) · [저콤보 진단과 한계](audit/2027-01-01-p0-low-combo.md) |
| 0.7.0 · 0.8.0 | [첫 편성 리더](audit/2027-01-01-p1-starter-leaders.md) · [공급 대기와 다음 공격](audit/2027-01-01-p1-supply-gaps.md) |
| 0.9.0 · 0.10.0 | [영입·교체](audit/2027-01-01-p2a-deck-comparison.md) · [왕관·진화 비교](audit/2027-01-01-p2b-leader-evolution.md) |
| 0.11.0~0.13.0 | [편대 2체](audit/2027-01-01-p3a-encounter.md) · [3체와 분산](audit/2027-01-01-p3b-trio.md) · [예고 소유권](audit/2027-01-01-p3c-owned-hazards.md) |
| 0.14.0 · 0.15.0 | [단일 보스의 공세 창](audit/2027-01-01-p4a-boss-rhythm.md) · [쌍보스의 합산 예고](audit/2027-01-01-p4b-twin-bosses.md) |
| 0.16.0 · 0.17.0 | [파수기와 회랑](audit/2027-01-01-p5a-stone-gallery.md) · [진자와 장벽 수호자](audit/2027-01-01-p5b-gallery-bosses.md) |
| 0.18.0 · 0.19.0 | [석조 회랑 10층](audit/2027-01-01-p6a-gallery-campaign.md) · [정밀 기관실과 20층 종료](audit/2027-01-01-p6b-engine-room.md) |
| 0.20.0 · 0.21.0 | [환경설정 복원](audit/2027-01-01-settings.md) · [최소 회복 보충과 연쇄 수정](audit/2027-01-01-p6c1-heal-refill.md) · [20층 정책별 실측](audit/2027-01-01-p6c2a-campaign-baseline.md) |
| 0.22.0 | [후반 강화·강타와 조작 시간](audit/2027-01-01-p6c2b-campaign-pressure.md) · [20층 실제 화면](../screenshots/slice-p6c2b-02-heal.png) |
| 0.22.1 | [장기 보상 모형과 실제 무효 역전](audit/2027-01-01-p7a-long-run-rewards.md) · [정비 선택 모형](../screenshots/slice-p7a-02-service-model.png) |
| 0.23.0 | [구역 저장과 첫 턴 대조](audit/2027-01-01-p7b-zone-checkpoint.md) · [이어하기 후 전투](../screenshots/slice-p7b-02-battle.webp) |
| 0.24.0 | [천칭 첨탑과 이전 저장 호환](audit/2027-01-01-p8a-balance-spire.md) · [30층 종료](../screenshots/slice-p8a-03-victory.png) |
| 0.25.0 | [고요한 수맥과 이전 두 버전의 저장 호환](audit/2027-01-01-p8b-quiet-waterway.md) · [40층 종료](../screenshots/slice-p8b-03-victory.png) |
| 0.26.0 | [적열 제련실과 이전 세 버전의 저장 호환](audit/2027-01-01-p8c-red-foundry.md) · [50층 종료](../screenshots/slice-p8c-03-victory.png) |
| 0.27.0 | [음영 도서관과 이전 네 버전의 저장 호환](audit/2027-01-01-p9a-shadow-library.md) · [60층 종료](../screenshots/slice-p9a-03-victory.png) |
| 0.28.0 | [쌍궤 회랑과 이전 다섯 버전의 저장 호환](audit/2027-01-01-p9b-twin-orbit.md) · [70층 종료](../screenshots/slice-p9b-03-victory.png) |
| 0.29.0 | [흑백 정렬실과 이전 여섯 버전의 저장 호환](audit/2027-01-01-p9c-alignment-hall.md) · [80층 종료](../screenshots/slice-p9c-03-victory.png) |
| 0.30.0 | [파동 관문과 이전 일곱 버전의 저장 호환](audit/2027-01-01-p9d-wave-gate.md) · [90층 종료](../screenshots/slice-p9d-03-victory.png) |
| 0.31.0 | [근원의 첨탑과 이전 여덟 버전의 저장 호환](audit/2027-01-01-p9e-origin-spire.md) · [100층 완주](../screenshots/slice-p9e-03-victory.png) |
| 0.31.1 | [첫 출격과 설정 유지](../screenshots/README.md#76-첫-출격-v0311) · [동일 경로 저장 호환](06-tech-stack-and-architecture.md#층-정찰-저장과-복원) |
| 0.32.0 | [보통 98층과 후반 강화 기각 근거](audit/2027-01-01-p10b-combat.md) · [규칙별 이어하기와 공세](../screenshots/README.md#77-규칙별-이어하기와-98층-v0320) |
| 0.32.1 | [강화 전후 순피해와 정비 대기 비교](audit/2027-01-01-p10c-rewards.md) |
| 0.33.0 | [리더 최소·주력 발동과 기믹 대응 검수](audit/2027-01-01-deck-activation.md) |
| 0.34.0 | [매 층 정찰 자동 저장과 화면 안 확인](../screenshots/README.md#84-층-정찰-자동-저장-v0340) |

[최초 대화 원본](source/gemini-pinned-chat.md)은 수정하지 않는다. [과거 조언](advisor/), [시각 참고 자료](reference/)와 [무드보드](visual/)는 제작 당시의 근거다.

## 표기와 갱신

- **[현행]**은 코드에서 확인한 동작이다. **[PROVISIONAL]**은 구현했어도 최종 조율이 남은 값이다.
- **[사용자 결정]**과 **[사용자 방향]**은 직접 선택한 내용과 앞으로의 목표를 구별한다. 후속 결정이 초기 제안보다 우선한다.
- **[개발 계획 / 설계안]**, **[Gemini 제안]**, **[대체됨]**, **[미정]**, **[역사 기록]**은 각각 계획, 과거 제안, 변경된 결정, 열린 질문, 당시 실행 결과에 쓴다.
- 모든 PR은 [현행 문서 점검](conventions/workflow-and-versioning.md#현행-문서-점검)에 따라 README·매뉴얼·관련 설계·버전·실행 화면을 코드와 대조한다. 게임 동작이 그대로인 문서 작업에서는 게임 버전을 올리지 않는다.
