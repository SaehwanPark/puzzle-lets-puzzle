# AGENTS.md

**퍼즐좋아퍼즐** (`puzzle-lets-puzzle`) — PC 양손 실시간 로그라이트 퍼즐 액션. 한국어/한글 기본.

## 먼저 읽을 문서

- [docs/README.md](docs/README.md): 현행/계획/역사 구분과 문서 지도.
- [docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md): 최신 사용자 결정과 미정 사항.
- **차기 개발의 핵심 참조**:
  - [08. 유닛 디자인·덱 비교 UX](docs/08-unit-design-roadmap.md)
  - [09. 100층 레벨 디자인·난이도·전투](docs/09-dungeon-100-floor-design.md)
  - [10. 적·전장 아트 디렉션](docs/10-enemy-art-direction.md)
- 세부 현행 구현: [조작](docs/01-concept-and-controls.md), [런](docs/02-run-and-deck.md), [전투 룰](docs/03-pad-rules.md), [유닛과 과거 밸런스 검증](docs/04-units-evolutions-balance.md), [시청각](docs/05-audiovisual.md), [아키텍처](docs/06-tech-stack-and-architecture.md).

## 현행 기준과 변경 범위

- [버전과 현행 문서](docs/README.md)에서 출발한다. [기본 경로](src/config/run-routes.ts)는 석조 회랑·정밀 기관실·천칭 첨탑·고요한 수맥·적열 제련실·음영 도서관·쌍궤 회랑·흑백 정렬실·파동 관문·근원의 첨탑을 잇는 100층이다. `sim:campaign`은 기본 100층을 측정한다. `--pressure`는 이전 20층 비교이고 `--growth`는 당시 20층 이후 보상만 가정하는 [모형](docs/audit/2027-01-01-p7a-long-run-rewards.md)이다. 실제 도달·생존 결과와 구별한다. 10층 비교와 15층 레거시·북마크·`sim:run`은 [별도 경로](docs/development.md#어떤-경로를-보고-있는가)다. 구역은 `floor.zone`, 조형은 `figure`와 [층 데이터](src/config/campaign.ts)를 따른다. 레거시의 5층 단위 추론을 캠페인에 쓰지 않는다.
- 실제 구현은 코드와 설정에서 검증한다. [조작과 환경설정](docs/01-concept-and-controls.md)은 플레이어 선호와 임시 설정을 분리한다. 같은 브라우저 프로필·출처에서 환경설정을 복원하고 음소거는 첫 입력 전에 적용한다. [캠페인 저장](docs/06-tech-stack-and-architecture.md#구역-저장과-복원)은 별도 키를 쓴다. 기본 경로에서 보상 확정 직후 다음 구역 정찰로 전진할 때만 저장한다. 현행 저장 지점은 11·21·31·41·51·61·71·81·91층이다. 100층은 두 적을 모두 격파하면 진화 없이 즉시 승리하고 해당 도전의 기록만 한 번 지운다. `exit`는 경로 종료 전용이다. 경로 확장 시 이전 배포본으로 만든 [저장 원문](tests/fixtures)과 버전별 규칙·체크섬·다음 입력을 대조한다. [저장한 규칙판](src/config/campaign-checkpoint.ts)으로 복원하고 다음 구역에도 그 규칙판을 유지한다. 재개를 새 도전과 구별하며 정산·난수 소비를 반복하지 않고 디버그·북마크·비교 경로에서 기록을 건드리지 않는다.
- 구역 설계는 [09 §3의 학습 목표](docs/09-dungeon-100-floor-design.md#퍼즐과-전략은-어떻게-다음-난이도로-이어지는가)를 따른다. 익힌 기술과 새 요구를 구분하고 같은 조작·속도·지식·편성으로 상위 난이도에서 막히는 지점과 선택의 효과를 대조한다. 5~7할 전이를 특정 층 탈락이나 봇 승률로 판정하지 않는다.
- [편성과 보상](docs/02-run-and-deck.md)에서 영입, 편성 미리보기, 확정을 구분한다. [공격형 입문 리더](docs/04-units-evolutions-balance.md)의 저점과 습득 후 고점을 함께 본다. [전투 정산](docs/03-pad-rules.md)은 타격별 생존 ID·공격/기믹/방해의 소유자·공유 보드와 단일 보상을 유지한다. 리필은 생존 드롭을 바꾸지 않는다. 같은 입력의 시드 재현과 구버전 측정치를 구분한다.
- [시청각](docs/05-audiovisual.md)과 [기술 경계](docs/06-tech-stack-and-architecture.md)를 따른다. 적 왼쪽·보드 오른쪽, 여섯 색과 실루엣의 가독성을 지키며 보스 자세와 장벽을 실제 상태에 연결한다. 상호 보호와 비동기 공격은 [제공자별 장벽과 두 시계](docs/audit/2027-01-01-p9b-twin-orbit.md)를 대조한다. 장벽이 소유자 HP로 풀릴 때는 [관문의 타격·공세 순서](docs/audit/2027-01-01-p9d-wave-gate.md)를 대조한다. 다른 작품의 자산·특징적 디자인·음악을 복제하지 않는다. 후속 구역은 대표 장면을 검증한 뒤 확장한다.

## 모든 PR의 문서 동기화

[현행 문서 점검](docs/conventions/workflow-and-versioning.md#현행-문서-점검)에 따라 코드·설정·실행 화면과 [소개](README.md), [플레이어 매뉴얼](manual/index.html), [개발 가이드](docs/development.md), 관련 설계와 버전을 대조한다. 조작·예시·화면이 달라지면 해당 설명과 캡처를 함께 갱신한다. 게임 버전이나 매뉴얼이 바뀌면 `node manual/build.mjs`로 확인한다. 공개용에는 플레이어 안내와 선별한 실제 이미지만 넣는다. 역사·계획은 별도로 보존한다.

## 개발·정합성 규칙

- [코드 스타일](docs/conventions/code-style.md), [테스트·CI](docs/conventions/testing.md), [워크플로·버전](docs/conventions/workflow-and-versioning.md).
- 도메인/타입 주도·함수형 스타일, 작은 함수와 불변 데이터. DOM/시간/난수 부수 효과를 순수 코어에서 분리. 2스페이스. TypeScript `any` 남용·습관적 타입 단언·strict 해제 및 `||` 기본값 남용 방지.
- [현행]/[PROVISIONAL]/[사용자 결정·방향]/[개발 계획]/[대체됨]/[미정]을 구분. [최초 원본](docs/source/gemini-pinned-chat.md)은 수정하지 않는다. 최신 사용자 결정은 최초 원본과 과거 모델 의견보다 우선한다. 실제 코드가 계획대로 동작한다는 추측 금지. 변경 시 추천 문서의 기준과 코드가 일치하는지 검증한다.
- 문서/규칙만 수정해 런타임 변화가 없으면 테스트·CI·버전 상승 없음. 실제 구현의 수직 슬라이스는 워크플로에 따라 검증·북키핑한다. 사용자 경험과 관찰 가능한 증거를 우선하고 과도한 테스트는 피한다.
- 언어별 패키지 관리자: pnpm(잠금 파일 유지), Python uv. Blender는 실제 설치 버전 확인 후 사용. GLB 원본 스크립트와 실행본 동시 보존.
- 구현 뒤 대표 화면/재현 근거와 제한을 남긴다. AI의 주관적 PR 보고를 실제 플레이·시드 증거로 취급하지 않는다. 3난이도/보드/저점 구분, 변동 요인을 문서화. 저장소에 타 프로젝트의 규칙/아트 자료를 섞지 않는다.

## 에이전트 스킬

- [design-doc-sync](.agents/skills/design-doc-sync/SKILL.md) — 문서·결정 정합성
- [puzzle-core-rules](.agents/skills/puzzle-core-rules/SKILL.md) — 퍼즐 코어·전투·기믹
- [unit-balance-audit](.agents/skills/unit-balance-audit/SKILL.md) — 공격적 입문 리더·유닛·진화·밸런스
- [gameplay-input-hud](.agents/skills/gameplay-input-hud/SKILL.md) — 조작·정찰·덱 비교·HUD
- [blender-25d-asset-pipeline](.agents/skills/blender-25d-asset-pipeline/SKILL.md) — 적/배경·2.5D 에셋
- [vertical-slice-pr](.agents/skills/vertical-slice-pr/SKILL.md) — 구현 슬라이스 PR 및 검증

## 실행

[실행과 빌드](docs/development.md#실행과-빌드), [시뮬레이션의 적용 범위](docs/development.md#시뮬레이션-결과-읽기), [게임 애셋 제작](docs/development.md#게임-애셋-제작)을 참조한다. [변경 이력](CHANGELOG.md)은 게임 변경이 있는 경우에 갱신한다.
