---
name: gameplay-input-hud
description: >-
  Use when designing, implementing, or reviewing two-handed PC controls (click-toggle
  drag, getCoalescedEvents, right-click 2x2 spin, Shift diagonal snap, Space hold
  hover, QWER skills), the left-enemy/right-board 16:9 layout, diegetic cursor HUD,
  comic speech bubbles, scout/deck-swap UI, audio combo feedback, or player UX.
---

# Gameplay Input & HUD

엔드유저 눈높이에서 인지부하를 줄이고 단정·유용한 PC 양손 조작, 레이아웃, HUD, 사운드 경험을 설계·구현·리뷰한다.

[08](../../../docs/08-unit-design-roadmap.md)의 영입·교체·왕관·진화 비교에서 최소·주력 발동 원피해와 조건, 현재 층 순피해·회복·경감·대기·카운터를 구분한다. 리더별 조건이 다른 예시는 동일 퍼즐 실력의 비교가 아니다. 같은 판 분석은 상세로 둔다. 정찰은 직접/보조 스킬과 준비/대기 및 보관함 후보, 퍼즐 대안을 제시한다. 단일 점수와 자동 교체를 피한다. UI 변경 시 [매뉴얼과 실제 화면](../../../docs/conventions/workflow-and-versioning.md#현행-문서-점검)을 함께 확인한다.

## 시작 전에 읽을 문서

- 조작 체계·질주 페이즈: [01-concept-and-controls.md](../../../docs/01-concept-and-controls.md)
- 정찰·덱 스왑·브라우저 편의 기능: [02-run-and-deck.md](../../../docs/02-run-and-deck.md)
- 화면 배치·말풍선·퍼드 계승 UI·사운드·레퍼런스: [05-audiovisual.md](../../../docs/05-audiovisual.md)
- 입력 지연·성능 규칙: [06-tech-stack-and-architecture.md](../../../docs/06-tech-stack-and-architecture.md)

## 지켜야 할 방향 (`[사용자 결정]`)

- **좌우 배치**: **적(전장) 왼쪽 · 퍼즐 보드 오른쪽** (Turn 8). 구버전(보드 왼쪽) 문구나 스케치를 따라가지 않는다.
- **콤보 사운드**: 콤보별로 멜로디가 구분되는 피드백(퍼드 참고).
- **적 연출**: 가벼운 애니메이션 + 만화풍 말풍선.
- **UI 계승**: 퍼드에서 검증된 정보 전달 패턴(카드 위 대미지 카운트업, 속성 분할 HP바·근성/임계선 눈금·턴 카운터, 고유 실루엣 드롭 등)을 참고한다.

## PC 조작·성능·UX 원칙

- [이어하기](../../../docs/02-run-and-deck.md#구역-사이-이어하기)의 난이도·보드·시간·낙차를 새 캠페인 선택과 구별한다. 음소거와 입력 편의는 현재 설정을 유지한다. 저장 상태, 삭제 확인 및 실패 시 계속 플레이할 수 있는지를 안내한다.
- **엔드유저 인지부하 최소화**: 화면을 설명문으로 채우지 말고 실루엣·색·아이콘·커서 인접 신호·호버 툴팁으로 즉시 읽히게 한다. 유사 장르 성공작(퍼드, 식물 대 좀비, 페르소나 5, 그라인드스톤, 발라트로, 하데스 — `[Gemini 제안]` 레퍼런스)의 검증된 상호작용을 적극 따른다.
- **조작 입력 계약**
  - 좌클릭 토글 또는 드래그 홀드, 우클릭 2×2 회전(**컨텍스트 메뉴 완전 차단**), Shift 홀드 중에만 대각선 이동, Space 홀드 부유, QWER 실시간 스킬.
  - 잡기만 하면 타이머가 멈춘다. 첫 이동·회전과 대기 중 스킬은 [01](../../../docs/01-concept-and-controls.md)의 시작 규칙을 따른다.
  - 고주사율 마우스는 `PointerEvent.getCoalescedEvents()`로 최신 좌표로 이벤트당 1회 판단하고, 입력 판정은 3D 레이캐스팅이 아닌 순수 2D 보드 수학 좌표로 처리한다.
- 긴 경로의 진행 표시에는 전체 층수와 현재 구역·층 번호를 남긴다. [현재 구역 표시](../../../src/adapters/svelte/view-models.ts)는 보상·승리에도 마지막으로 깬 구역을 유지한다. 설정과 재시작을 가리지 않게 표준 화면에서 확인한다.
- **질주 중 DOM 업데이트 금지** (`[Gemini 제안]`): 기본 15초(50–400%) 질주 페이즈의 매 프레임 HUD(보드 테두리 타이머, Space 원호, 회전 쿨타임; 모멘텀 미구현)는 캔버스/3D 씬 안에 그린다. DOM은 턴 종료, 덱 스왑, 보상, 말풍선 등 이벤트 기반으로만 갱신한다. 파티클·대미지 숫자는 오브젝트 풀링을 우선한다.
- **접근성·시인성**: 배경은 차분하게, 드롭과 말풍선만 선명하게 둔다. 색맹 대응을 위해 속성별 고유 실루엣과 강화(`+`) 표식을 병기하고, 전체화면·마우스 감도 옵션을 고려한다.
- **오디오 계층** (`[Gemini 제안]`): 펜타토닉 콤보 상승 멜로디, 모양별 레이어 SFX, 상태 전환형 BGM(정찰 ↔ 질주 ↔ 시간정지 로패스 필터).

## 범위 밖

- 코어 보드 수학·매칭·기믹 판정은 [puzzle-core-rules](../puzzle-core-rules/SKILL.md)로, Blender 모델·셰이더·`.glb` 에셋 제작은 [blender-25d-asset-pipeline](../blender-25d-asset-pipeline/SKILL.md)로 넘긴다.
