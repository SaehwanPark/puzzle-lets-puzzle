Gate A(Svelte)와 Gate B(Blender `.glb` + Three.js 2.5D)가 확정되었으므로, Slice 4의 핵심 원칙은 ‘렌더러 리스크(Three.js 2.5D)와 UI 프레임워크 이식(Svelte)을 분리해 한 PR에 섞지 않는 것’입니다. 기존 헥사고날 경계(`src/domain/`, `src/domain/run/` 무수정)를 유지하면서, **`[Gemini 제안]` Slice 4를 3개의 플레이 가능한 수직 슬라이스(`4a → 4b → 4c`)로 분할**합니다.

---

## 1. Slice 4 수직 슬라이스 분할 및 순서 `[Gemini 제안]`

| 순서 | 슬라이스 | 핵심 범위 (브라우저 E2E 플레이 가능) | 제외 범위 |
| --- | --- | --- | --- |
| **1순위** | **Slice 4a**<br><br>Blender CLI 파이프라인 & Three.js 2.5D 코어 스파이크 | WSL2 Blender CLI(`bpy`) 절차적 `.glb` 빌드 파이프라인 구축 + `StageRendererPort`의 **Three.js 2.5D 어댑터** 구현(좌측 미니어처 디오라마/더미 3D 적 + 우측 직교 6×5 보석 보드 + `Space` Z축 부유/그림자 + 우클릭 2×2 3D 회전 + 기본 2a/2b 방해 3D 매핑) + 기존 Vanilla DOM 유지 | Svelte 도입, 고급 적 애니메이션/셰이더 주스, 진화 홀로그램 카드, `provisional.ts` 리팩터링 |
| **2순위** | **Slice 4b**<br><br>Svelte 도입 & 전체 런 오버레이 · 전투 HUD/말풍선 이식 | Svelte 5 + Vite 플러그인 도입 + `OverlayUiPort`를 Svelte로 재구현(정찰·드래프트·보너스·진화·결과·상단 바) + **3D 적 머리 좌표에 투영되는 2D SVG 만화 말풍선** 및 하단 `Q/W/E/R` 카드(대미지 카운트업) 이식 + 기존 Vanilla DOM 오버레이 제거 + 사소한 `EVOLVE_REWARD` 4F `● → ✓` 수정 | 3D 포스트 프로세싱, 적 4상태 뼈대 애니메이션, 최종 15층/16기 콘텐츠 |
| **3순위** | **Slice 4c**<br><br>최상위 인디급 2.5D 연출 · 적 애니 · AV 폴리싱 | Blender CLI 3D 적 4상태 애니메이션(대기·예고·피격·격파) + 3D 보드 방해/예고 고도화(전선 스파크·잠금 파쇄 파편·구름 3×3 투시 셰이더) + 콤보 포격 궤적·시간 정지 포스트 프로세싱·Svelte 진화 카드 홀로그램 틸트 + 적응형 Web Audio 정리 + 임시 Canvas 2D 어댑터 제거 | 미정 규칙 확정(Gate C), 총 층수/유닛풀/유물 확장(Slice 5) |

### 각 슬라이스 상세 (무엇 / 어떻게 / 왜 / 완료 기준) `[Gemini 제안]`

#### Slice 4a — Blender CLI & Three.js 2.5D 코어 교체 (스파이크 겸용)

* **무엇:** 기존 `StageRendererPort` 뒤에 Three.js 2.5D 구현체를 얹고, Blender CLI 스크립트로 생성한 `.glb` 보석 6종·보드 프레임·미니어처 제단·프로토타입 적 모델을 띄워 **기존 1~5층 전체 런과 샌드박스를 2.5D로 끝까지 플레이**합니다.
* **어떻게:**
* `tools/blender/`에 헤드리스 Python(`bpy`) 생성 스크립트를 두고 `npm run assets:build`로 `public/assets/models/*.glb`를 결정론적 출력.
* Three.js는 **직교(Orthographic) 또는 초망원 저화각** 구성으로 원근 오차를 제거하고, 마우스 좌표→격자 변환은 기존 2D 수학 매핑을 유지.
* 4a 동안만 `?renderer=2d` 쿼리로 기존 Canvas 2D를 남겨 입력 지연·대각선 감각을 A/B 비교.


* **왜:** 가장 큰 기술 리스크(“2.5D 보드에서 8초 양손 조작·대각선·부유가 2D만큼 칼같이 먹히는가, WSL2 Blender CLI → Three.js 파이프라인이 자동화되는가”)를 UI 이식 없이 단독 검증하기 위함입니다.
* **완료 기준 (DoD):**
* `npm run assets:build`로 `.glb` 애셋이 재현 가능하게 생성되고, 브라우저에서 1F~5F 런 승리/패배 및 샌드박스 2a/2b 기믹이 Three.js 2.5D로 끝단 플레이 가능.
* `Space` 부유 시 보석 Z축 상승 + 바닥 그림자 + 착지 과녁, 우클릭 시 2×2 물리 3D 회전 확인.
* `src/domain/`·`src/domain/run/` 수정 0줄, 기존 테스트 63개 + `sim:balance` + `sim:run` 전부 PASS, 60fps 안정 유지.



#### Slice 4b — Svelte 도입 & 오버레이·말풍선·파티 카드 이식

* **무엇:** 기존 Vanilla DOM 오버레이 전체와 전투 중 만화 말풍선·하단 `Q/W/E/R` 파티 카드를 Svelte 컴포넌트로 이식하고 레거시 DOM 어댑터를 삭제합니다.
* **어떻게:**
* `src/ports/overlay.ts` 계약을 유지(필요 시 `3D → 2D 화면 투영 앵커` 구독만 최소 추가)하고 `src/adapters/svelte/` 구현.
* **성능 불변식:** `MOVING` 8초 질주 중에는 Svelte 스토어를 매 프레임 갱신하지 않아 **DOM 리렌더 0회** 유지(타이머 테두리·커서 `Space` 원호·회전 쿨타임은 Three.js 레이어 전담).
* `EVOLVE_REWARD` 중 상단 층 표시가 `4F ●`가 아니라 `4F ✓`로 나오도록 함께 수정.


* **왜:** 4a에서 3D 카메라·좌표 투영이 고정된 직후 Svelte를 얹어야 말풍선 꼬리 위치와 하단 카드 도킹을 한 번에 맞출 수 있으며, 이후 4c의 카드 주스(카운트업·홀로그램·툴팁) 기반이 마련됩니다.
* **완료 기준 (DoD):**
* 정찰·덱 스왑·드래프트·보너스·A/B 진화·결과·샌드박스 로더·만화 말풍선·파티 카드가 모두 Svelte로 동작하고, 1F→5F `RUN_VICTORY` 및 `RUN_DEFEAT → 재시작` E2E 확인.
* `MOVING` 구간 중 불필요한 DOM 리렌더 0건(스킬 발동/말풍선/상태 전이 시에만 갱신).
* 기존 Vanilla DOM 오버레이 코드 삭제, 테스트 63개 + `sim:balance` + `sim:run` + `build` PASS.



#### Slice 4c — 2.5D 연출 · 3D 적 애니메이션 · AV 폴리싱

* **무엇:** 선택된 무드보드 수준(미니어처 디오라마 + 툰 잉크 외곽선 + 만화 말풍선 + 보석 광택·포격·카드 주스)으로 시청각을 끌어올리고 임시 Canvas 2D 렌더러를 정리합니다.
* **어떻게:**
* Blender CLI 스크립트로 대표 적 아키타입(일반·방해형·보스)의 파츠 분리 `.glb` + 4상태 애니메이션 클립(Idle/Telegraph/Hit/Defeat) + Inverse Hull 툰 외곽선 생성.
* Three.js 측에 2~3단 셀/MatCap 셰이더, 콤보별 3D 에너지 포격 궤적, 시간 정지 채도/비네팅 연출, 방해 기믹 3D 비주얼(지직거리는 전선·금 가는 잠금 케이지·구름 3×3 손전등 셰이더) 적용.
* Svelte 측에 `RESOLVING` 카드 위 대미지 카운트업 탄성 연출, 진화 A/B 카드 3D 틸트/홀로그램 광택, 4종 만화 말풍선(일반·폭발·톱니·땀방울) 완성.
* Web Audio에 시간 정지 로패스 필터 및 3D 타격/파쇄 SFX 정합.


* **왜:** Gate C(최종 층수·유닛풀 확대)로 콘텐츠를 늘리기 전에 1~5층 기준의 비주얼 완성 기준선(Vertical Slice Quality Bar)을 확립해 두어야 이후 콘텐츠 양산 시 품질이 흔들리지 않습니다.
* **완료 기준 (DoD):**
* 선택된 무드보드의 핵심 요소(좌측 디오라마+툰 외곽선 적+4종 만화 말풍선, 우측 6×5 보석 보드+부유 그림자+3D 방해, 하단 Q/W/E/R 카운트업·진화 카드)가 60fps로 일관되게 동작.
* 임시 Canvas 2D 어댑터 및 `?renderer=2d` 제거, 번들·에셋 초기 로딩 경량화 검증, 전체 검증 스위트 PASS.



*(참고: 2135줄이 된 `provisional.ts`의 데이터 파일 분할—예: `provisional/units.ts`, `evolutions.ts`, `floors.ts`—은 Slice 4 기능 PR에 섞지 말고 4a 착수 전이나 4b 이후 별도 순수 리팩터링 chore PR로 처리하는 편이 diff 리뷰에 안전합니다 `[Gemini 제안]`.)*

---

## 2. Blender CLI 애셋 & Three.js 2.5D 구성 (도메인·포트 경계 유지) `[Gemini 제안]`

### 2-1. WSL2 Blender CLI 애셋 파이프라인 (재현 가능한 코드 기반)

WSL2에 CLI용 Blender가 설치되어 있으므로, 수동 `.blend` 바이너리 대신 **Git으로 관리되는 절차적 `bpy` Python 스크립트**를 기본 파이프라인으로 씁니다.

```text
tools/blender/
├── common/
│   ├── materials.py      # 툰 베이스 컬러, Inverse Hull 검은 잉크 외곽선, 버텍스 컬러/MatCap 설정
│   └── export_glb.py     # 좌표계(+Y Up), 원점/스케일 정규화, glTF 2.0(.glb) 익스포트 공통 유틸
├── build_gems.py         # 6속성 고유 커팅 보석(.glb): 불(루비), 물(방울), 나무(육각), 빛(별), 어둠(초승달), 회복(하트) + 강화(+) 마크
├── build_board.py        # 다크 슬레이트 6×5 보드 베이스, 외곽 타이머 프레임, 좌측 미니어처 석조/기계 디오라마 받침대
├── build_hazards.py      # 잠금 케이지(HP 2 / 금 간 HP 1), 고압 전선 포스트, 사선 테이프, 구름, 독 바닥
└── build_enemies.py      # 4a: 툰 외곽선 프로토타입 보스 1종 → 4c: 5층 대표 적 3~5종 + 4상태(Idle/Telegraph/Hit/Defeat) NLA 액션

```

* **빌드 흐름:** `blender --background --python tools/blender/build_all.py` → `public/assets/models/*.glb` 생성 → 필요 시 `gltf-transform optimize`(Meshopt/압축)로 경량화.
* **장점:** 코딩 에이전트가 모델의 폴리곤 수, 외곽선 굵기, 보석 커팅 비율, 애니메이션 타이밍을 코드 리뷰 가능한 형태로 반복 개선할 수 있습니다.

### 2-2. Three.js 2.5D 씬 구성 (정확한 조작 + 입체감)

* **카메라 설계:** `OrthographicCamera`를 기본으로 하되, **우측 퍼즐 보드**는 정면(또는 5° 이내 극미세 각도)으로 배치해 `Shift` 45° 대각선과 격자 간격을 100% 정직하게 유지합니다. **좌측 전장 디오라마**는 받침대와 적 모델 자체를 살짝 3/4 각도(15~20°)로 돌려 배치하면 직교 카메라 하나로도 미니어처 입체감과 칼같은 퍼즐 조작을 동시에 얻습니다.
* **조명 & 툰 셰이딩:** 무거운 실시간 PBR 대신 `MeshToonMaterial`(3단계 `DataTexture` 그라데이션 맵) + 림 라이트/MatCap + 보석 `InstancedMesh`(또는 30~42개 오브젝트 풀) + `DirectionalLight` 1개(부유 드롭 아래 소프트 그림자용)로 드로우콜을 최소화합니다.
* **입력 지연 0 원칙 (Raycaster 비의존):** `StageRendererPort`가 우측 보드의 화면 사각형(`BoardScreenRect`)을 `InputAdapter`에 제공합니다. 기존 `PointerEvent.getCoalescedEvents()` + 2D 수학 격자 매핑을 100% 그대로 재사용하므로 3D 전환으로 인한 입력 지연이 생기지 않습니다.

### 2-3. 도메인·포트 경계 유지 설계

```text
src/domain/ & src/domain/run/   (절대 불변: Three.js / Svelte / DOM import 0건)
        │
        ├── State Snapshot + DomainEvent[] ──▶ src/ports/renderer.ts (StageRendererPort)
        │                                          └── src/adapters/three25d/
        │                                               • ThreeSceneController (좌 디오라마 / 우 보드)
        │                                               • BoardView3D (보석 풀, Z축 부유, 2×2 회전, 3D 방해)
        │                                               • EnemyView3D (glb 로드, 4상태 AnimationMixer)
        │                                               • ScreenAnchors (적 머리·보드 사각형 2D 투영 반환)
        │
        └── RunState / BattleSnapshot ────────▶ src/ports/overlay.ts (OverlayUiPort)
                                                   └── src/adapters/svelte/
                                                        • AppShell.svelte (모드·층 표시·북마크 로더)
                                                        • BattleHud.svelte (3D 앵커 기반 만화 말풍선, 하단 QWER 카드)
                                                        • RunOverlays (Scout / Draft / Bonus / Evolve / Result)

```

* **`StageRendererPort` 최소 확장:** 기존 `render(state, dt)`·`onEvents(events)` 계약은 유지하고, `getLayoutMetrics(): { boardRect: DOMRect; enemySpeechAnchor: { x: number; y: number } }` 메서드 1개만 추가합니다. 이 앵커를 통해 Svelte의 2D SVG 만화 말풍선이 3D 적 머리를 매끄럽게 추적합니다.

---

## 3. Svelte 오버레이 이식 순서 (Slice 4b) `[Gemini 제안]`

한 번에 전부 옮기지 말고 **상태 복잡도가 낮고 화면이 독립된 뷰부터 순차 이식**한 뒤, 마지막에 레거시 Vanilla DOM을 일괄 제거합니다.

1. **1단계 — Svelte 부트스트랩 & 상태 브릿지 (`svelte-store.ts` + `AppShell.svelte`)**
* `OverlayUiPort`가 받는 `RunState`·`GameState` 스냅샷과 `dispatch(RunIntent | ControlIntent)` 콜백을 얇은 Svelte 5 반응형 상태(`$state`)에 연결합니다.
* 상단 층 진행 바(여기서 `EVOLVE_REWARD` 4F `● → ✓` 버그 수정), 런/샌드박스 토글, 취약 런 로더 드롭다운을 먼저 올립니다.


2. **2단계 — 단순 선택 오버레이 3종 (`ResultView` → `BonusView` → `DraftView`)**
* 상태 변경이 단일 클릭으로 끝나는 결과 배너, 비드래프트 2택, 3중 택1 카드 3장을 순서대로 옮기며 공통 유닛 카드 컴포넌트(`UnitCard.svelte` — 주/부속성, 리더 `full/floor`, 스킬, 역할 태그)를 확립합니다.


3. **3단계 — 비교형 진화 오버레이 (`EvolveView.svelte`)**
* 2단계에서 만든 `UnitCard.svelte`를 재사용해 보유 미진화 유닛 선택 + A/B diff 비교 뷰를 이식합니다.


4. **4단계 — 복합 인터랙션 정찰 화면 (`ScoutView.svelte`)**
* 가장 상태 상호작용이 많은 화면(적 기믹 예고 + 출전 4슬롯 Q/W/E/R + 벤치 스왑 + 왕관 지정 + 휴식 선충전 + 카운터 매칭 배지)을 이식합니다.


5. **5단계 — 전투 중 오버레이 (`SpeechBubble.svelte` + `PartyDock.svelte`)**
* `StageRendererPort.getLayoutMetrics()`의 3D 투영 좌표에 붙는 SVG 만화 말풍선과 하단 `Q/W/E/R` 카드(쿨타임, 카운트업, 기믹 툴팁)를 이식합니다. **`MOVING` 중 불필요한 갱신 차단을 프로파일링으로 검증**합니다.


6. **6단계 — 레거시 DOM 정리**
* 기존 Vanilla DOM 뷰(`src/adapters/dom/`의 오버레이 파일들)를 삭제하고 `main.ts`를 Svelte 어댑터 단일 경로로 정리합니다.



---

## 4. 웹 Gemini 이미지 생성: 지금 만들 시트와 규격 `[Gemini 제안]`

**예, Gate B(Blender 2.5D + Three.js)와 무드보드가 확정되었으므로 지금이 시각 가이드라인과 제작용 시트를 뽑기 딱 좋은 시점입니다.**

단, 총 층수·유닛 수(Gate C)가 아직 미정이므로 **16기 캐릭터 전체를 미리 뽑지 말고**, 현재 Slice 4a~4c 제작에 직결되는 **재사용 가능한 시각 문법 시트 4종만 단계별로** 생성하는 것을 권장합니다.

| 시트 | 생성 시점 | 목적 (Blender / Svelte 연결) | 권장 규격 |
| --- | --- | --- | --- |
| **시트 1: 2.5D 아트 바이블 & 6종 보석/보드 스펙 시트** | **지금 즉시** *(4a 착수 전)* | Blender `build_gems.py`·`build_board.py`의 정확한 형상·색상·명도 기준 고정 | `16:9` 1장 — 6속성 보석(불·물·나무·빛·어둠·회복) 정면/45° 커팅 실루엣 + 강화(+) 마크 + 다크 슬레이트 보드 컬러칩(HEX 기준) + 3단 셀 셰이딩·잉크 외곽선 굵기 샘플 |
| **시트 2: Svelte 2D UI 키트 & 만화 말풍선·카드 시트** | **4b 착수 직전** | Svelte SVG/CSS 구현 시 카드 비율·말풍선 4종·아이콘 일관성 확보 | `16:9` 1장 — 4종 만화 말풍선(일반·폭발·톱니·땀방울) + `Q/W/E/R` 카드 프레임(기본 / 진화 A / 진화 B 홀로그램) + 속성·기믹 뱃지(흡수·무효·근성·잠금·전선·테이프·구름·독) |
| **시트 3: 2.5D 보드 방해 & 모양 이펙트 시트** | **4c 착수 직전** | Blender `build_hazards.py`와 Three.js 셰이더 이펙트 기준 | `16:9` 1장 — 잠금 케이지(HP 2/1), 고압 전선 포스트, 사선 테이프, 구름+3×3 투시, 독 바닥 타일 + 6종 모양(2Way·횡강·L자·십자·3×3·세로회복) 기하학 플래시 레퍼런스 |
| **시트 4: 대표 적 3D 모델링용 턴어라운드 시트 (3종)** | **4c 착수 직전** | Blender `build_enemies.py` 3D 로우/미드폴리 모델링 & 파츠 분리 기준 | `16:9` 1~2장 — 현재 임시 5층을 대표하는 3체(기본 석조 골렘 / 방해형 톱니 장치 / 5F 보스)의 **정면·측면·45° 3면도**, 파츠 분리(몸통·팔/무기·부유 파츠) 표시, 굵은 검은 잉크 외곽선 |

> **4a 착수 속도 팁:** 4a 구현은 **시트 1만** 받거나, 이미 확정된 무드보드를 기준으로 바로 착수해도 됩니다. 시트 2~4는 각 슬라이스(4b·4c) 진입 직전에 생성하면 맥락이 가장 정확합니다.

---

## 5. 지금 구현을 막는 사용자 결정 여부

**Slice 4a, 4b, 4c 착수를 막는 하드 블로커 결정은 0건입니다.** Gate A(Svelte)와 Gate B(Blender `.glb` + Three.js 2.5D)가 확정되어 프로덕션 파이프라인의 불확실성이 해소되었습니다.

| 구분 | 항목 | 아키텍처 판단 & `[Gemini 제안]` 임시 기본값 |
| --- | --- | --- |
| **지금 막는 결정 (Hard Blocker)** | **없음 (0건)** | 4a(Blender CLI + Three.js) → 4b(Svelte) → 4c(2.5D 폴리싱) 즉시 착수 가능 |
| **4a/4b 착수 시 확인만 하면 좋은 경량 기본값** | • **Svelte 버전:** Svelte 5 (Runes) 기본<br><br>• **Three.js 백엔드:** WebGL2 기본(브라우저 호환성 우선, 추후 WebGPU 전환 용이)<br><br>• **Blender `.glb` 커밋 정책:** `tools/blender/*.py` 스크립트 + 빌드된 경량 `.glb` 동시 커밋(CI에서 Blender 없이도 `vite build` 가능) | 이견이 없다면 4a/4b WIP PR에서 이 기본값으로 바로 진행 |
| **Gate C (Slice 5 전)로 계속 유예하는 결정** | 리더 슬롯, 1턴 방어막 수명, IDLE 스킬 타이머, 보드·낙차·밸런스 기준, 총 층 수, 유닛 수, 3중 택1 주기, 비드래프트 보상, 벤치 상한, 유물, 타이틀 | 전부 `provisional.ts` 뒤에 격리되어 있으며, Slice 4의 2.5D + Svelte 빌드를 직접 플레이한 뒤 확정하는 편이 가장 정확함 |
