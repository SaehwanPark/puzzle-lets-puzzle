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

**현행 기준 v0.21.0** · [1–20층 기본 캠페인](docs/audit/2027-01-01-p6b-engine-room.md)은 10층 진화 뒤 정밀 기관실, 20층 쌍보스와 최종 진화 뒤 종료한다. [회랑 비교](docs/audit/2027-01-01-p6a-gallery-campaign.md)는 10층에서 끝난다. 런 저장·재개는 없다. [경로](src/config/run-routes.ts)와 [구역 조합](src/config/campaign.ts)에서 [회랑](src/config/gallery-campaign.ts)·[기관실](src/config/engine-room.ts)의 난이도별 A/G/O와 장벽 수신자를 투영한다. 진행 구역·조명·배경은 `floor.zone`, 조형은 적별 `figure`로 결정한다. 기존 5층 단위 추론과 모델 표는 레거시에만 쓴다.

[최소 회복 보충](docs/audit/2027-01-01-p6c1-heal-refill.md)은 즉시 매치가 되지 않는 새 빈칸에서만 시도한다. 목표 3개가 부족해도 생존 드롭을 바꾸지 않는다. 일반 추첨으로 이어진 회복 낙차는 허용하고 낙차 OFF의 무득점 정리를 보존한다. 이전 버전의 연쇄·회복 분포를 그대로 쓰지 않는다.

[환경설정](docs/audit/2027-01-01-settings.md)은 같은 브라우저 프로필·출처에서 다시 쓴다. [선호값과 세션 구분](src/config/player-settings.ts)을 유지하고 [저장 어댑터](src/adapters/browserSettings.ts)에는 실제로 바꾼 항목만 넘긴다. 북마크의 어려움·5×6, 연습 시간 두 배, 시드와 진행 상태는 저장하지 않는다. 음소거는 첫 입력 전에 적용한다.

레거시·북마크는 15층 3구역과 단일 적을 유지한다. 공통으로 16기/32진화, 출전 4기 자유 리더 지정·정찰 시 교체. [영입·교체 비교](docs/audit/2027-01-01-p2a-deck-comparison.md)에서 영입은 보관함 합류, 정찰의 두 카드 선택은 미리보기, 교체 확정은 실제 편성 변경이다. [왕관·진화 비교](docs/audit/2027-01-01-p2b-leader-evolution.md)에서 왕관은 출전 리더만 변경하며 다음 층이 있는 진화는 A와 B를 같은 적으로 비교한다. 보관함 출전 가정은 실제 교체와 분리한다. 런의 시작 리더 노을·너울·볕담과 조건부 붓질 충전은 [P1 실측](docs/audit/2027-01-01-p1-starter-leaders.md)을 참조한다. [런 대기 안내](docs/audit/2027-01-01-p1-supply-gaps.md)는 붓질 잔여 초와 재사용 턴을 구분한다. 샌드박스 기본 파티와 구분한다. 시작 화면의 어려움·5행×6열(또는 6행×7열), 기믹 11개 튜토리얼. 설정의 기본 15초(50~400%), 마우스 안정화 기본 0.4/0.25/0.15칸, 낙차 ON/OFF(기본 ON), 클릭 토글/홀드·소리. Shift 홀드 중에만 대각 이동, Space 부유, 우클릭 2×2 회전, QWER. 왼쪽 적, 오른쪽 퍼즐, WebGL2 Three.js/Blender GLB + Svelte 5 Runes. 현행 코드를 확인하고 과거 Slice의 8초, 낙차 OFF, 장난감 디오라마, 런 중 보드 확장, Q 고정 리더, PixiJS/2D 폴백을 최신 지침으로 되돌리지 않는다.

[P3 편대 검증](docs/audit/2027-01-01-p3b-trio.md)은 시작 화면의 **2체 검증 · 1층만**과 **3체 검증 · 1층만**으로 들어간다. `GameState.encounter`의 ID와 편대 순서를 유지한다. 같은 공격색 3개 집중, 정확한 4개 직선 2Way, 한 묶음 5개 이상 광역으로 타격마다 생존 대상을 정한다. 표적 2몫·나머지 각 1몫은 캠페인과 검증 편대 공통의 잠정치다. 보드와 최종 보상은 공유한다. [기믹 2체 · 1층만](docs/audit/2027-01-01-p3c-owned-hazards.md)에서는 적별 기믹·페이즈·대기 예고를 소유 ID로 처리한다. 격파된 적의 예고는 취소하고 공용 보드의 기존 장애는 원래 규칙으로 정화·경과한다. [09 §4](docs/09-dungeon-100-floor-design.md#다수-적-encounter)를 따른다.

[보스 강타 · 1층만](docs/audit/2027-01-01-p4a-boss-rhythm.md)에서 황동 진자의 공격(A), 적 기믹(G), 보드 장애(O)를 난이도별로 따로 정한다. 공격은 기존 `turnCounter`로 평타 → 차지 마지막 턴의 강타 → 반격 없는 공세 창을 순환한다. HUD와 정산의 경감·회복·쉬움 강타 보호 계산을 공유한다. 적 지연은 해당 적의 행동과 예고를 멈춘다. 방해 정지는 예고와 룰렛 색 변화만 멈춘다. 기존 15층은 고정 주기를 유지한다.

[쌍보스 · 1층만](docs/audit/2027-01-01-p4b-twin-bosses.md)에서 수호자의 장벽은 진자의 기본 방어에 더한 뒤 2Way 관통을 적용한다. 한 타격의 동시 배분 중에는 장벽을 유지하고 다음 타격부터 사망을 반영한다. 지연과 방해 정지로 장벽을 연장하지 않는다. 합산 예고와 실제 피격은 편대 순서와 개별 반올림·HP 제한을 공유한다.

[석재 파수기와 석조 회랑](docs/audit/2027-01-01-p5a-stone-gallery.md)은 1층 모델 키 `enemy_golem_stone`을 유지한다. 파수기는 전시 기단 없이 바닥 위에 떠 있고, 1구역 왼쪽에 원경·중경 WebP를 합성한다. [Blender 원본](tools/blender/build_gallery.py)과 GLB·WebP 실행본을 함께 관리한다. 2구역 [회전체와 구동축·발판](docs/audit/2027-01-01-p6b-engine-room.md#제작-출처와-재현)은 [기관실 전용 빌드](tools/blender/build_engine_room.py)에서 만든다. 미술은 [10](docs/10-enemy-art-direction.md)의 실제 화면 기준으로 검수한다.

[진자와 수문](docs/audit/2027-01-01-p5b-gallery-bosses.md)은 1층 검증과 캠페인 두 구역에서 조형 키 `pendulum`과 `gate`를 쓴다. 새 [초계기](tools/blender/stone_gallery/patrol.py)는 `--only patrol`로 생성한다. 자세는 같은 ID의 공격 예고와 실제 피격 시점을, 장벽은 남아 있는 `allyGuard`의 제공자와 수신자를 따른다. 표적이나 격파 예측만으로 장벽을 끄지 않는다. [전용 빌드](docs/audit/2027-01-01-p5b-gallery-bosses.md#제작-출처와-재현)의 `--only bosses`로 두 실행본을 갱신한다.

**차기 목표(미구현)** 핵심 조작/퍼즐 루프 유지, 입문 리더의 체감·공급 회전율 검증(방어 특화는 기믹 대응 옵션), 100층 파동·편대 확장과 쌍보스 배치·공격 및 기믹의 층별 조율, 레거시 초계기와 5·10·15층 보스의 조형, 나머지 구역의 공간 설계. 구체 수치·층표·모델은 검증 전 설계안. 한 대표 수직 슬라이스부터 검증 후 확대하며, 레거시 15F를 회귀 기준으로 둔다.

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

`pnpm install` 후 `pnpm run dev`. 필요 범위에서 `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check`, `pnpm test`, `pnpm run build`. Blender 변경 시만 `pnpm run assets:build`. 밸런스는 `pnpm run sim:balance` / `pnpm run sim:run` (레거시 15층·기본 어려움·5×6). `pnpm run sim:run --audit`는 세 난이도에서 기존 3개 프로파일과 저콤보 진단 `NOVICE`를 분리한다. [P0 실측과 한계](docs/audit/2027-01-01-p0-low-combo.md)를 확인한다. 근거는 [04](docs/04-units-evolutions-balance.md), 차기 검증 프로토콜은 [09](docs/09-dungeon-100-floor-design.md). [CHANGELOG](CHANGELOG.md).
