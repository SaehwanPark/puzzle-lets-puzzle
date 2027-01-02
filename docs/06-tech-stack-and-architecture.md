# 06. 기술 스택과 아키텍처

원본: [source/gemini-pinned-chat.md](source/gemini-pinned-chat.md) Turn 9~10. 표기 규칙은 [README.md](README.md) 참고.

## 현재 기술 경계

[실행과 코드 지도](development.md) · [게임 진입점](../src/main.ts) · [플레이어 매뉴얼 별도 빌드](development.md#플레이어-매뉴얼)

순수 TS 도메인·불변 상태 전이 / 브라우저 어댑터·포트 / Svelte 5 UI·Three.js WebGL2·Blender GLB. 시드 PRNG·시간 입력의 헤드리스 하네스. PixiJS/Spine/React는 미채택. `FloorDef.enemyPresetId` 또는 층별 `EncounterDef`를 `GameState.encounter`로 변환한다. 레거시 테마와 조형은 기존 5층 단위와 층별 표를 유지한다. [경로 선택](../src/config/run-routes.ts)에서 [회랑](../src/config/gallery-campaign.ts)·[기관실](../src/config/engine-room.ts)·[첨탑](../src/config/balance-spire.ts)·[수맥](../src/config/quiet-waterway.ts)·[제련실](../src/config/red-foundry.ts)·[도서관](../src/config/shadow-library.ts)·[쌍궤](../src/config/twin-orbit.ts)·[정렬실](../src/config/alignment-hall.ts)·[파동 관문](../src/config/wave-gate.ts)·[근원의 첨탑](../src/config/origin-spire.ts)을 [조합](../src/config/campaign.ts)하고 A/G/O를 적별로 투영한다. 장벽 제공자가 가리키는 슬롯을 같은 전투의 적 ID로 바꾼다. 상호 보호도 각 제공자가 별도 링크를 갖는다. `releaseGuard`가 있는 제공자의 생존 HP 전환은 전체 타격 정산 뒤 자신의 장벽만 해제한다. `floor.zone.index`는 진행 표시, `theme`은 조형 팩, `backdrop`은 배경과 전용 조명이다. `exit`는 경로 마지막 층에만 둔다. 100층은 `reward.kind`가 `none`이라 격파 즉시 `RUN_WON`을 한 번만 낸다. [08](08-unit-design-roadmap.md)의 순수 덱 비교 계산 및 UI, [10](10-enemy-art-direction.md)의 프레젠테이션 분리. 결정론적 놀이 계약 유지, 표준 해상도 기능 검증만.

**[현행]** [브라우저 어댑터](../src/adapters/browserSettings.ts)는 부팅 때 `localStorage`의 `puzzle-lets-puzzle.settings`(버전 1)를 한 번 읽고 실제 변경 때만 기록한다. [순수 설정 함수](../src/config/player-settings.ts)가 필드별로 검증하고 북마크 전용 구성을 파생한다. [진입점](../src/main.ts)은 이 결과를 런·입력·오디오·Svelte에 연결한다. 읽기 실패 시 해당 창에서 쓰기도 생략하며, 쓰기 실패 시에도 현재 선택은 적용한다. [복원과 예외 계약](../tests/player-settings.test.ts)을 참고한다.

**[현행]** [ZoneBackdrop3D](../src/adapters/three25d/zoneBackdrop.ts)는 `gallery`·`engine`·`spire`·`waterway`·`foundry` 배경에서 [원경·중경](../src/adapters/three25d/galleryPlates.ts) 두 장이 준비되면 왼쪽 전장에 합성한다. 그 외에는 기존 절차적 배경을 쓴다. [EnemyView3D](../src/adapters/three25d/enemyView.ts)는 캠페인용 리그 목록에 있는 조형에 [석재 셰이더·반격 자세·접촉 그림자](../src/adapters/three25d/stoneKeeper.ts)를 붙이고 기단을 숨긴다. [게임 애셋 제작](development.md#게임-애셋-제작)에서 생성·압축 절차를 확인한다.

**[현행]** [조형 키](../src/adapters/three25d/enemyArchetype.ts) `figure`가 층·이름·프리셋 기반 매핑에 우선한다. `gate`와 `pendulum`, [초계기](audit/2027-01-01-p6a-gallery-campaign.md#제작-출처와-재현)는 `zone1Extra`로 로드한다. `courier`와 `balance`는 `zone3`, `skimmer`와 `sluice`는 `zone4`, `ladle`·`mantle`·`crucible`은 `zone5`, `folio`·`indexer`는 `zone6`, `skiff`·`yoke`·`lance`는 `zone7`, `wing`·`needle`·`axis`는 `zone8`, `reed`·`resonator`·`crest`는 `zone9`, `pinion`·`plumb`·`portal`·`zenith`는 `zone10`으로 로드한다. [구역별 목록](../src/adapters/three25d/constants.ts)은 해당 구역에서 재사용하는 이전 조형도 포함한다. 모놀리스의 가로축은 믹서 갱신 뒤 `phaseTransitionTriggered`를 읽어 기울기를 바꾸고 양쪽 저울판은 수직으로 유지한다. 정렬실의 `register_axis`도 이 신호로 축을 세우고 뒷면을 드러낸다. 파동 관문은 `tuning_fork`로 자세를 전환한다. 첨탑에서는 `seam_west`와 `seam_east`가 전환 각도를 유지하고 자식 관절이 공격과 회수를 맡는다. [자세 선택](../src/adapters/three25d/galleryMotion.ts)은 해당 ID의 대기 공격을 우선하고 `ENEMY_ATTACKED`에서 `Strike` 또는 `Heavy`를 재생한다. [장벽](../src/adapters/three25d/galleryWard.ts)은 생존 중인 송수신자 사이에 현재의 방어 연결을 그린다. 예측된 격파는 장벽을 끄지 않는다.

**[현행]** [캠페인 진단](../src/sim/campaign/campaign.ts)은 기본 100층에서 정찰부터 전투·보상·종료까지 `reduceRun`에 입력한다. [이동 정책](../src/sim/campaign/moves.ts)은 드롭을 따라가는 초암흑과 고정된 구름 칸을 구분한다. 구름 아래 출발한 미지 드롭은 이번 경로를 확정할 때까지 계속 색을 모른다고 본다. 일반 드롭도 구름 아래로 이동하면 후보 매치에서 제외한다. 커서를 미리 옮겨 보지 않으므로 사람이 확인할 수 있는 정보보다 보수적이다. 테이프 칸은 보이는 색을 매치에 쓸 수 있지만 잡기와 직교 이동 후보에서 제외한다. 전선을 가로지른 시간 손실은 정산에 남긴다. 실제 색은 코어 정산에 그대로 참여한다. [정산 후 비교](../src/sim/campaign/observe.ts)는 강화 제외 계산을 다음 행동에 전달하지 않는다. [기존 런 진단](../src/sim/run/run-audit.ts)은 레거시 15층의 난이도 투영과 런 리듀서로 동작한다. `--audit`에서만 기존 회귀 집계와 별도로 `NOVICE`를 실행한다. [실행법과 측정 범위](development.md#시뮬레이션-결과-읽기).

**[현행]** [전투 생성과 적 행동](../src/domain/encounter.ts)은 한 전투의 적별 HP·공격 시계와 표적 ID를 관리한다. [타격 정산](../src/domain/packet-resolution.ts)은 주·부속성 타격별로 생존 대상과 원피해 몫을 먼저 확정하고, 개체별 HP 결과와 총 순피해를 반환한다. 같은 `attackIndex`의 `targetId`는 고유하다. `packetIndex`는 분산 결과의 일련번호다. [모델과 버튼](../src/adapters/formation.ts)은 같은 중심을 사용하고 [투사체와 격파 시점](../src/adapters/strike-timing.ts)은 타격 순서를 따른다. 보드·난수·버프·플레이어는 `GameState` 하나에 있다. 런 진단의 적 HP는 생존 적의 합이다. [단일 적 대조 당시의 북마크](audit/2027-01-01-p3a-encounter.md)와 현재 북마크 모두 레거시 경로다.

**[현행]** 생성 시 예고 원본을 소유자 ID가 필수인 `OwnedTelegraph`로 바꾼다. [페이즈](../src/domain/enemy-phase.ts)와 [턴 처리](../src/domain/turn.ts)는 살아 있는 모든 적을 순회한다. 지연 차감 전 ID와 전환 ID를 적 행동에 전달한다. [정찰과 전투](../src/adapters/svelte/formation-info.ts)는 공격별 실제 HP 변화량, 근성·무효 관통 여부와 소유자가 붙은 사건을 읽는다.

**[현행]** [캠페인](../src/config/campaign.ts)과 [보스 검증](../src/config/boss-opener.ts)의 선택적 `attackCycle`은 기존 시계에 단계만 더한다. [HUD 예측](../src/adapters/svelte/boss-intent.ts)과 [턴 정산](../src/domain/turn.ts)은 `defenseAgainstAttack`과 `incomingAttack`을 공유한다. 적 행동 연출 중에는 이미 다음 단계로 넘어간 시계 대신 확정된 `phase.attacks`를 읽는다.

**[현행]** [20층](../src/config/engine-room.ts)·[50층](../src/config/red-foundry.ts)·[58층](../src/config/shadow-library.ts)·[63·65·67·70층](../src/config/twin-orbit.ts)·[77층](../src/config/alignment-hall.ts)과 [쌍보스 검증](../src/config/twin-opener.ts)은 장벽 제공자 슬롯의 `allyGuard`로 대상 ID와 방어 보너스·잔여 턴을 연결한다. [합산 예측](../src/adapters/svelte/twin-intent.ts)은 공개된 상태에서 `advanceEnemyClocks`와 `settleIncoming`을 호출한다. 확정 매치가 있으면 `settleHits`로 격파를 반영한다. 두 중계기의 상호 보호는 각 소유자의 연결을 따로 표시한다. 합산표에는 피격이 있는 최대 두 턴을 보여 준다. 아직 합산표에 없는 강타의 시점은 개별 카드에서 확인한다. 미래 입력, 보드 리필이나 난수 소비는 없다.

**[현행 · v0.33.0]** [덱 발동 예시](../src/adapters/svelte/leader-examples.ts)는 고정 보드 후보를 실제 매칭·모양·리더 평가로 판정한다. 가장 적은 매칭 드롭의 공격 예시 및 full 티어 예시를 채택한다(전체 보드 최적화가 아니다). [비교 모델](../src/adapters/svelte/deck-comparison.ts)은 같은 런 상태 투영과 기존 순수 정산을 재사용한다. 마지막 카운트업의 주/부속성 합을 원피해로 사용해 적 HP 상한에 조기 종료되어도 원래 타격량을 잃지 않는다. [대응 도구](../src/adapters/svelte/deck-counters.ts)는 공개 기믹과 스킬 정의·이월 CD를 정찰과 비교창에서 공유하며 스킬 없는 대체 공략을 제공한다. 전투 및 저장 데이터 형식은 바꾸지 않는다.

### 층 정찰 저장과 복원

- [저장 어댑터](../src/adapters/browserCheckpoint.ts)는 환경설정과 별개로 `puzzle-lets-puzzle.checkpoint` 하나를 쓴다. [층 판별](../src/domain/run/run-checkpoint.ts)은 이전 층에서 다음 층으로 전진하고 전투와 미결 보상이 비어 있는 정찰만 허용한다. 저장 대상은 2~100층이며 종료를 뜻하는 `exit`를 중간 층에 넣지 않는다.
- [저장 형식 2](../src/config/campaign-checkpoint.ts)는 게임 버전, 전투 규칙판(`edition`), 경로, 층 ID와 난이도·보드·조작 시간·낙차를 기록한다. 설정·층 데이터와 저장 원문 내용의 체크섬은 우발적 변경을 찾기 위한 것이다. 인증 수단은 아니다. 로스터 ID를 현재 유닛 정의로 연결하고 편성·휴식·강화·진화·대기와 턴의 범위를 검증한다. 복원은 정산된 상태를 직접 연결한다. 보상 처리와 영입 추첨을 재호출하지 않는다.
- [v0.23.0~v0.30.0의 형식 1 원문 36개](../tests/fixtures)는 당시 20~90층 경로 전체와 난이도별 출시 구성값을 검증한다. 맨 끝의 종료 표시만 빼고 **v0.31 경로** 앞부분 전체와 대조한다. 저장 당시 실제 정찰 상태, 규칙 및 원문 검사까지 통과한 경우에만 그 100층 경로로 이어간다.
- [v0.31.0](audit/2027-01-01-p10-v031.jsonl)과 [v0.31.1](../tests/fixtures/p10b-v0.31.1.jsonl)의 형식 1 원문은 각각 9개다. 이미 100층이므로 전체 정의를 대조한다. 모든 이전 도전의 목적지는 v0.31의 쉬움 77283342, 보통 2940234704, 어려움 2840405314와 일치해야 한다. 새 v0.32 도전은 보통만 413213038이다. 두 규칙판은 [같은 구역 데이터](../src/config/run-routes.ts)에서 98층의 보통 시계와 문구만 다르게 만든다.
- [진입점](../src/main.ts)은 이어하기에서 검증한 경로를 그대로 사용한다. 제목 조회와 재개는 원문을 바꾸지 않는다. 다음 층에서 형식 2로 저장할 때도 시작한 규칙판을 기록한다. v0.34.0은 형식 1의 기존 목록과 형식 2의 v0.32.0·v0.32.1·v0.33.0·자체 저장을 명시 허용한다. [v0.32.0 양쪽 규칙판](../tests/fixtures/p10c-v0.32.0.jsonl)과 같은 검증을 적용한다. 규칙판별 전체 구성과 원문 검증은 그대로 적용한다. 새 도전과 재시작에는 현재 규칙을 쓴다. 다음 릴리스에서도 [이전 원문과 첫 입력, 층 정찰, 종료](../tests/campaign-checkpoint.test.ts)를 대조해 읽기 범위를 명시적으로 검토한다.
- 저장별 식별자를 포함한 원문이 그대로일 때만 교체·삭제한다. 이는 여러 창의 동시 쓰기를 직렬화하지 않는다. 접근 실패나 비호환이 있으면 저장 없이 시작한다. 불러올 수 없는 데이터는 명시적인 삭제 확인 전까지 보존한다. [플레이 흐름](02-run-and-deck.md#매-층-정찰-이어하기)과 [저장 계약](../tests/campaign-checkpoint.test.ts)을 참조한다.

---

<details>
<summary>역사 기록 · 초기 대화와 이전 구현 이력 펼치기</summary>

> 아래의 ‘현행’, ‘미정’과 수치·환경은 각 기록 당시 기준이다. 이후 결정은 [07](07-decisions-and-open-questions.md), 실행 버전은 [변경 이력](../CHANGELOG.md)과 대조한다.

## 사용자 방향

- **[사용자 결정]** Turn 9: "기술 스택에 대해서 고려해보자. 타입스크립트 바탕으로 생각해보는게 좋을 것 같은데, 비주얼을 최상위 인디겜에서 겨룰 수 있을 정도로 화려하고 수려하게 가져가고 싶어."
  - 타입스크립트 기반.
  - 최상위 인디 게임 수준의 비주얼.
- **[사용자]** Turn 10: "블렌더 사용까지 염두에 두고 입체감을 적절히 낼 수 있을 2.5D 구현은 어떨까" — 질문 형태의 제안이었다.
- **[사용자 결정]** (Slice 4a 착수, 2026-12-29):
  - **프로덕션 렌더러**: **2.5D — Blender `.glb` + Three.js (WebGL2 기본)**.
  - **UI 프레임워크**: **Svelte 5 (Runes) + `@sveltejs/vite-plugin-svelte`** (**Slice 4b(`0.0.15`)에서 도입 완료**, 레거시 `src/adapters/dom/` 삭제).
  - **Blender `.glb` 커밋 정책**: `tools/blender/` 절차적 `bpy` 스크립트와 빌드된 경량 `public/assets/models/*.glb`를 함께 커밋하여 CI 등 Blender가 없는 환경에서도 `vite build`가 가능해야 한다.
- 아래 세부 스택 설명(Turn 9~10 표 등)은 Gemini 제안 기록을 보존한 것이다.

## 아키텍처: 3단 분리 (Turn 9, Gemini 제안)

1. **코어 시뮬레이션 층 (Pure TypeScript)**: 렌더링과 분리된 순수 TS 상태 머신. 보드 판정, 모양(3×3·십자·L자·2Way) 인식, 콤보 계산, 시드 기반 데일리 타워 생성. Node.js에서 대량 자동 시뮬레이션으로 밸런스 검증, 리플레이는 JSON으로 저장 가능.
2. **비주얼 & 액션 층 (GPU Canvas)**: 퍼즐 보드, 드롭, 궤적, 레이저·장판, 적 애니메이션, 탄환, 화면 흔들림, 포스트 프로세싱. 60~144fps.
3. **UI & 타이포그래피 층 (DOM/SVG Overlay)**: 만화 말풍선, 정찰 & 덱 스왑, 3중 택1, 호버 툴팁, 진화 트리. 선명한 한글 폰트.

## Turn 9 스택 제안 (이후 렌더러 부분이 대체됨)

| 영역 | Turn 9 제안 | 현재 상태 |
| --- | --- | --- |
| 언어 & 빌드 | TypeScript + Vite | 유지되는 제안 |
| 렌더러 | PixiJS v8 (WebGPU + WebGL2) | **[대체됨]** Turn 10에서 Blender → .glb → Three.js로 업그레이드 제안 |
| 적 애니메이션 | Spine 2D (또는 Rive) | **[대체됨]** Turn 10은 블렌더 뼈대 애니메이션을 .glb로 내보내는 방식 |
| UI & 상태 브릿지 | React 19 (또는 Svelte 5) + Tailwind CSS + Zustand | 유지되는 제안. React/Svelte 중 선택은 미정 |
| 모션 | GSAP (+ 자체 스프링 물리) | Turn 10 표에는 다시 나오지 않음. 폐기 여부는 명시되지 않음 |
| 사운드 | Web Audio API (+ 필요시 Tone.js) | 유지되는 제안 |
| 에셋 파이프라인 | PixiJS AssetPack (WebP / AVIF / Texture Atlas) | **[대체됨]** Turn 10은 gltf-transform (Meshopt + KTX2) |

Turn 9의 대안 비교: Phaser 4(올인원), Three.js 직교 카메라 2.5D(입체감 극대화). Turn 9 시점에는 Three.js가 조건부 대안이었다.

Turn 9 셰이더 연출 제안: 보석 광택 & 블룸, GPU 리본 궤적 & 화염 붓질 셰이더, 충격파 & 시간 정지 포스트 프로세싱, 진화 카드 홀로그램/포일(발라트로 스타일), 만화 잉크 외곽선 & 하프톤 피격 연출. 렌더러가 바뀌어도 연출 목표로는 참고할 수 있다.

## Turn 10 스택 제안: 블렌더 통합 2.5D (채택된 기술 선택의 초기 제안)

Gemini는 두 파이프라인을 비교했다.

| 구분 | A. 프리렌더 2.5D + 노멀맵 | B. 실시간 2.5D 3D 렌더 |
| --- | --- | --- |
| 스택 | Blender → 스프라이트 + 노멀맵 → PixiJS v8 | Blender → .glb (glTF 2.0) → Three.js (또는 React Three Fiber) |
| 입체감 | 노멀맵에 실시간 광원 | 직교 또는 망원(FOV 20° 이하) 카메라의 실제 3D 공간 |

Gemini 결론: **B안(Blender → .glb → Three.js)** 이 메커니즘과 궁합이 가장 좋다.

| 영역 | 추천 기술 | 역할 |
| --- | --- | --- |
| 3D 에셋 제작 | Blender 4.x | 로우/미드폴리 모델링, 셀/베이크 텍스처, 뼈대 애니메이션(Idle/Telegraph/Hit/Defeat), .glb 익스포트 |
| 웹 3D 렌더러 | Three.js (WebGPU/WebGL2) (+ React Three Fiber 선택) | 직교/저화각 2.5D 씬, InstancedMesh, 포스트 프로세싱(블룸·시간정지 색수차) |
| 에셋 경량화 | gltf-transform (Meshopt + KTX2) | .glb 압축, 초기 로딩 10~15MB 이하 |
| 코어 & 입력 | Pure TypeScript + getCoalescedEvents() | 3D 레이캐스팅 대신 수학적 2D 그리드 좌표 매핑 |
| UI & 말풍선 | React 19 (또는 Svelte 5) + Tailwind + SVG | 3D 머리 좌표 추적 말풍선, 덱 스왑, 3중 택1, 홀로그램 진화 카드 |
| 오디오 | Web Audio API | 5음계 콤보 멜로디, 적응형 BGM, 시간 정지 로패스 필터 |

2.5D 함정과 해법:
- 원근감으로 마우스 조작이 빗나가는 문제 → 보드는 정면(또는 5~8° 이내) + 직교 카메라.
- 어설픈 플라스틱 3D → Inverse Hull 외곽선, 툰 셰이더 + MatCap, 베이크드 AO.

## 성능과 입력 지연 규칙 (Turn 9~10, Gemini 제안)

- `PointerEvent.getCoalescedEvents()`로 고주사율 마우스의 중간 좌표까지 읽는다.
- 8초 질주 중 DOM 업데이트 금지. 매 프레임 바뀌는 HUD(타이머 빛 띠, Space 원호, 우클릭 쿨타임, 모멘텀)는 캔버스/3D 씬 안에 그린다. DOM은 턴 종료, 덱 스왑, 보상, 말풍선 등 이벤트 기반으로만 갱신. (Turn 9는 이 HUD를 PixiJS 캔버스에 그린다고 했다.)
- 오브젝트 풀링으로 GC 끊김 방지. 파티클과 대미지 숫자를 200~300개 미리 만들어 재사용.
- 퍼즐 입력 판정은 2D 사각형 영역에 대한 순수 수학 좌표로 하고, 렌더러는 결과를 그리기만 한다.

## 배포 확장 (Turn 9, Gemini 제안)

- 브라우저 배포 후 Tauri나 Electron으로 감싸 스팀 출시 가능성. 사용자가 요청한 적은 없다.

## 디렉터리 구조 제안 (Turn 9, 렌더러는 PixiJS 기준)

```text
src/
├── core/          # 순수 TS 게임 엔진 (보드, 모양 판정, 16기 유닛/진화 데이터, RNG 시드)
├── renderer/      # PixiJS v8 (보드 뷰, Spine/Rive 적, 파티클 풀, 커스텀 GLSL/WGSL 셰이더)
├── audio/         # Web Audio API (5음계 콤보 신스, 3트랙 적응형 BGM, 시간정지 로패스 필터)
├── input/         # 고주사율 포인터(getCoalescedEvents) + 양손 키보드 상태 머신
└── ui/            # React/Svelte + Tailwind (정찰 & PvZ 덱 스왑, SVG 만화 말풍선, 3중 택1, 툴팁)
```

Turn 10 이후 기준으로는 `renderer/`가 Three.js 기반이 되어야 하지만, 갱신된 디렉터리 구조는 대화에 없다.

## 대화 밖의 사실

- 대화 이후 사용자가 WSL2(Fedora 43)에 Blender 5.3.1을 CLI 용도로 설치했다. 대화의 제안은 "Blender 4.x"다. 설치 사실은 블렌더를 쓴다는 설계 결정을 대화 안에서 확인해 주는 근거가 아니며, 버전 차이만 참고한다.
- **Slice 6b 현재 구현 참고 (`0.0.24`)**: `ASSET_LOAD_TIERS`에 `zone3`(5파일)을 분리하고 `core` → `zone1Extra` → `zone2` → `zone3` 순차 백그라운드 프리페치(단일 취소 가능 타이머) 및 `ensureZoneLoaded(3, ...)` 즉시 로드를 연결했다. `ZoneId`/`StageContext.zone`/`AssetLoadStatus.zone`을 `1 | 2 | 3`으로 확장하고, `BoardView3D.ensureBoardTiles`의 치수 변경 시 `tileGeo.dispose()` 보강, `EnemyView3D`의 `disposeClonedMaterials` + `mixer.uncacheRoot` 유지, `materials.ts`의 유리 프리즘(`prism`) 반투명 처리(`depthWrite: false`) 및 15F 모놀리스 보스 페이즈 전환 코어/프리즘/림 색 전환을 반영했다. 전체 **28종 GLB**(`MODEL_PATHS` 27 + `gem_plus_mark.glb`) Meshopt 압축 **`12.87 MB` → `2.91 MB` (`-77.4%`)**. 헤드리스 Chromium 실측: 초기 1F 진입 시 `zone2`/`zone3` 미로드, `1F→6F→11F→15F` 2회 왕복 `geometries 336↔338`, `textures 23` 고정(누수 없음), 콘솔 에러 `0건`.
- **Slice 5c 현재 구현 참고 (`0.0.20`)**: GLB 파이프라인을 `scripts/build-assets.mjs`(`tools/blender/build_all.py` → `scripts/compress-glbs.mjs`)로 통합해 `@gltf-transform`(`quantize` + `reorder` + `meshopt`) 압축을 적용했고, 런타임 디코더는 `three/examples/jsm/libs/meshopt_decoder.module.js`(`MeshoptDecoder`)를 재사용해 추가 런타임 의존성 없이 23종 GLB를 **`8.33 MB` → `2.05 MB` (`-75.4%`)** 로 줄였다. `AssetStore`(`src/adapters/three25d/assetLoader.ts`)는 `core`(15파일, **`575,940 bytes` / `562.4 KB`**) → `zone1Extra`(2파일) → `zone2` 백그라운드 프리페치(5파일, `832,112 bytes`) 계층 로딩과 `request`/`setTimeout` 취소·중복 방지·최소 로딩 배지(`AppShell.svelte`, 이벤트 기반)를 제공한다. `zoneTheme.ts`, `backdropRings.ts`, `rouletteRingPool.ts`, `FLOOR_ENEMY_MODEL_MAP`을 추가하고 `EnemyView3D` 전환 시 `disposeClonedMaterials` + `mixer.uncacheRoot`로 GPU 누수를 방지했다(1F↔10F 6회 왕복 `geometries 362↔365`, `textures 14` 고정 실측).
  - **로딩 실측(헤드리스 Chrome, `vite preview`, 캐시 비활성)**: 압축·지연로딩 전(Slice 5b `992db7b`, 18파일 `4.39 MB`, 1F 진입 로드 17파일 `4,594,556 bytes`, fetch span `33 ms`, 종료 `475 ms`) → 적용 후(Slice 5c, 23파일 `2.05 MB`, 1F 코어 15파일 **`575,940 bytes` `-87.5%`**, fetch span **`17 ms`**, 코어 종료 **`438 ms`**, 2구역 프리페치 `2,511→2,525 ms`). 소프트웨어 WebGL2(SwiftShader) 프레임 샘플은 `8.6 fps`로 하드웨어 60fps 실측 환경이 아니며, 실기기 60fps 확인은 추후 수동 검토 대상이다.
- **Slice 4c 현재 구현 참고 (`0.0.16`)**: 임시 Canvas 2D 렌더러(`src/adapters/canvas2d/`)와 `?renderer=2d` 분기를 완전히 제거하고 `Three25DRenderer`(WebGL2 단일 렌더러, 미지원 시 최소 안내)로 단순화했다. 보석은 `MeshPhysicalMaterial`(clearcoat + `RoomEnvironment` PMREM 반사 + `ACESFilmicToneMapping`)과 파빌리온·다층 크라운 3D GLB로 입체감을 높였고, 적 3종(`enemy_golem_stone`, `enemy_gear_hazard`, `enemy_boss_colossus`)은 `tools/blender/common/hi_poly.py` 기반 하이폴리곤 곡면·정밀 톱니·얇은 Inverse Hull 외곽선 + 4상태 `AnimationMixer`(`Idle`/`Telegraph`/`Hit`/`Defeat`) + `MeshStandardMaterial` Fresnel 림 셰이더(피격 시 형태가 사라지지 않는 미세 틴트/림 강조)로 전환했다. `src/adapters/webAudio/`는 `webAudioGraph.ts`, `webAudioCues.ts`, `webAudioAdapter.ts` 3모듈(각 ≤190줄)로 분리했다. `src/domain/`, `src/domain/run/`, 기존 `src/sim` 및 게이트 판정 코드는 0줄 수정이고 `MOVING` 중 DOM 갱신 0건을 유지한다.
- **Slice 4b 현재 구현 참고 (`0.0.15`)**: `src/adapters/svelte/`가 `OverlayUiPort`를 구현한다(`bridge.svelte.ts` Svelte 5 `$state` + 시그니처 비교 가드, `svelteOverlay.ts`, `formatters.ts`, `view-models.ts`, 컴포넌트 13종: `AppShell`, `TopBar`, `UnitCard`, `ResultView`, `BonusView`, `DraftView`, `EvolveView`, `MiniBoard`, `ScoutRosterCard`, `ScoutView`, `SpeechBubble`, `PartyDock`, `BattleHud`). 레거시 Vanilla DOM(`src/adapters/dom/`)을 제거하고 `src/main.ts`를 Svelte 단일 경로로 정리했다. `StageRendererPort`에는 선택적 `getEnemySpeechAnchor?(): ScreenPoint`만 추가해 `Three25DRenderer`가 3D 적 머리 좌표를 2D CSS 좌표로 투영(`Canvas2DRenderer`도 비교 경로용 앵커 반환)하며, `MOVING` 질주 중에는 매 프레임 Svelte 상태·앵커를 갱신하지 않는다(중반부 DOM 변경 0건 실측). `EVOLVE_REWARD` 상단 층 진행 바 `4F ● → 4F ✓` 버그를 수정했다. `src/domain/`, `src/domain/run/`, `src/config/provisional.ts`, 기존 `src/sim`은 0줄 수정이다.
- **Slice 4a 현재 구현 참고 (`0.0.14`)**: `src/adapters/three25d/`(17모듈, 파일당 ≤249줄)가 `StageRendererPort` 계약 변경 없이 Three.js 2.5D(WebGL2 기본, `OrthographicCamera`, 3단 `MeshToonMaterial` 셀 셰이딩 램프, `DirectionalLight` 그림자 + 부유 보석 하단 소프트 그림자 디스크 및 깊이 정렬된 `#52E5F5` 착지 링, `GLTFLoader` + 실패 시 대체 메시 폴백)를 구현한다. 입력은 기존 `PointerEvent.getCoalescedEvents()` + 2D `BoardRect` 수학 매핑을 유지하며 **raycasting을 사용하지 않는다.** `tools/blender/` 절차적 `bpy` 스크립트로 `pnpm run assets:build` 실행 시 `public/assets/models/*.glb` 16종(총 `491,496 bytes`)을 결정론적으로 생성하며, 보석/보드 팔레트와 실루엣은 `docs/reference/sheet1-art-bible.png`에 맞췄다. 비교용 `?renderer=2d` 쿼리로 `src/adapters/canvas2d/`가 유지된다.
- **Slice 3b-2 / 3c / 3d 참고 (4b에서 Svelte로 이식 완료)**: `src/domain/run/run-evolution.ts`는 전투 코어 무수정 순수 데이터 패치로 A/B 진화를 해석하고, `src/sim/run/`(`run-policy-types`, `run-counter-eval`, `run-scout-eval`, `run-policies`, `run-battle-driver`, `run-runner`, `run-diagnostics`, `run-aggregate`, `cli-run`)과 `scripts/sim-run.mjs`가 있으며, 브라우저 번들(`src/main.ts`, `src/adapters/svelte/components/ScoutRosterCard.svelte`)은 Node 전용 코드 없이 `replayBookmarkToScout()`와 `getFloorCounterMatches()` 순수 헬퍼만 직접 재사용한다.

</details>
