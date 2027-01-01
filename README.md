# 퍼즐좋아퍼즐

PC 마우스·키보드 환경에 맞춰 재해석하는 **실시간 양손 조작 로그라이트 퍼즐 액션 게임** 저장소입니다.

## 스크린샷

![다시 실행한 시작 화면과 설정 패널](screenshots/slice-58-01-restored.png)

*Chrome을 다시 열어 복원한 보통·6×7과 드래그 설정. [새 캠페인 첫 전투](screenshots/slice-58-02-battle.png)*

![잠금 튜토리얼 연습](screenshots/slice-7d-02-tutorial-lock.png)

*잠금 연습 — 기본 100%로 시작하면 조작 시간 30초, 짧은 힌트와 다시/목록*

![기본 5×6 보드와 1층 석재 파수기](screenshots/slice-p5a-02-after.png)

*석조 회랑의 파수기는 공격을 한 턴 앞두고 양쪽 아치를 펼칩니다. [공격·격파 영상](screenshots/slice-p5a-motion.mp4) · [2체 표적 선택](screenshots/slice-p5a-03-pair.png) · [이전 6×7 화면](screenshots/slice-7d-03-board-6x7.png)*

전체 슬라이스별 스크린샷은 [screenshots/README.md](screenshots/README.md)에 있습니다.

> **현재 버전 `0.21.0`** 시작 화면에서 **난이도(쉬움/보통/어려움)**, **보드(5×6 / 6×7)**, **튜토리얼 연습실**을 고른 뒤 런을 시작합니다. 기본값은 **어려움 · 5×6**입니다. Shift를 누르지 않으면 구슬은 상하좌우로만 움직이고, **Shift를 누르는 동안에만** 대각 이동합니다. 드래그 판정은 기본 0.4칸 임계값·0.25칸 역방향 히스테리시스·0.15칸 축 전환 여유로 안정화했고, 구슬 이동음은 실제로 한 칸 옮길 때마다 한 번 재생됩니다. 상단 바 `설정` 버튼을 열면 **조작 시간(기본 100% = 15초, 50%–400%)**, **마우스 안정화 3종 슬라이더**, 잡기 방식, 낙차 콤보, 소리를 한곳에서 조절합니다. `0.5.0`의 Shift 전용 대각 이동·드래그 안정성, `0.4.0`의 난이도·보드·튜토리얼, `0.3.0` 격파 연출·콤보 피날레·낙차 콤보 토글을 유지합니다.

## 다음에도 같은 설정으로 시작하기

시작 화면에서 고른 난이도와 보드, **설정**에서 고른 잡기 방식·조작 시간·낙차 콤보·마우스 안정화 세 값·소리는 자동으로 저장됩니다. [다시 열면](docs/audit/2027-01-01-settings.md) 마지막 선택으로 새 게임을 시작합니다. **기본값으로**는 잡기 방식·조작 시간·낙차·안정화만 초기화합니다. 소리, 난이도와 보드는 그대로입니다.

같은 브라우저 프로필에서 프로토콜·호스트·포트가 모두 같은 주소를 사용하세요. 사이트 데이터를 삭제하거나 시크릿 창을 모두 닫으면 설정이 사라질 수 있습니다. 저장이 차단되면 패널에 **이번 창에서만 적용**이라고 표시됩니다. 다른 기기와 동기화하지 않으며, 진행 중인 런은 저장되지 않습니다.

## 캠페인 시작 · 1–20층

처음이라면 **쉬움 → 캠페인 시작**을 골라 보세요. 석조 회랑의 [1층 파수기](screenshots/slice-p6a-01-first.png)에게 한 묶음부터 맞춰 보고, 3·7층에서는 먼저 공격할 적을 선택하세요. 5층에서 한 기를 진화시킵니다. 6층 정비 전투에서 이기면 최대 HP의 50%를 회복합니다. 10층에서 진화한 뒤 같은 덱과 남은 스킬 대기를 가지고 [정밀 기관실](screenshots/slice-p6b-01-rotor.png)로 넘어갑니다.

[13층 세 적](screenshots/slice-p6b-02-trio.png)에게는 공격색 5개를 연결해 보세요. 15층의 무효 방벽이 풀리길 기다릴 땐 강타를 막을 준비가 필요합니다. 16층에서 다시 정비합니다. [20층 쌍보스](screenshots/slice-p6b-03-barrier.png)는 왼쪽 중계체를 쓰러뜨려 장벽을 끄거나 오른쪽 거상을 노려 큰 강타를 막을 수 있습니다. 둘 다 격파하고 마지막 진화를 확정하면 캠페인이 끝납니다. **중간 저장과 이어하기는 없습니다.**

쉬움에는 보드 방해와 흡수·무효·근성이 없습니다. 보통부터 [잠금](screenshots/slice-p6a-02-patrol.png)과 콤보 흡수가 나오고, 어려움의 10층에서는 근성과 강타에 함께 대처합니다. [난이도별 배치와 플레이 기록](docs/audit/2027-01-01-p6b-engine-room.md)의 수치는 조정 중입니다.

비교하려면 **회랑 비교 · 10층**이나 **레거시 · 15층**을 고르세요. [회랑 비교](docs/audit/2027-01-01-p6a-gallery-campaign.md)는 10층 진화 후 끝납니다. 레거시와 개발용 북마크, 런 시뮬레이션은 기존 15층을 사용합니다.

## 첫 층에서 공격하기

[정찰 화면](screenshots/slice-p1-01-scout.png)에서 [왕관을 누르면](screenshots/slice-p2b-01-crown.png) 지금 리더와 새 리더를 같은 판으로 비교합니다. **리더 확정**을 누르면 네 유닛의 위치는 유지되고 왕관만 이동합니다. 아래 세 명은 첫 편성에 포함됩니다.

- **노을**로 불 3개부터 맞춰 보세요. 불이 모자라면 Q로 칠하세요. 불 두 묶음을 서로 떼어 놓으면 한 덩어리보다 강합니다.
- **너울**은 물 3개로 시작하세요. 노을의 붓질로 가로 한 줄을 만들어 피해를 주면 추가 콤보와 함께 붓질 대기 시간도 줄일 수 있습니다.
- **볕담**은 회복과 공격색을 함께 맞추세요. 회복 5개를 십자로 놓으면 공격과 피해 감소가 모두 강해집니다.

구슬을 잡기 전에 [붓질 시간과 재사용 턴](screenshots/slice-p1b-01-carry.png)을 확인하세요. Q가 대기 중이어도 남은 시간만큼 칠할 수 있습니다. 붓질이 끝났다면 [너울의 왕관](screenshots/slice-p1b-02-gap.png)을 눌러 불 적에게 물로 공격해 보세요. 다음에 Q가 준비되면 줄 끝에서 한 칸 꺾어 마지막 칸까지 칠하세요.

## 여러 적을 한 번에 공격하기

**석조 회랑**의 [3층 편대](screenshots/slice-p6a-03-pair.png)와 7층에서 두 적을 상대합니다. 정밀 기관실에서는 13층 세 기, 18·20층 두 기가 나옵니다. **레거시 · 15층**은 단일 적 경로입니다. **2체 검증 · 1층만** 또는 **3체 검증 · 1층만**을 고르면 첫 전투에서 일반 적 편대를 만납니다. 구슬을 잡기 전에 적이나 HP 카드를 눌러 표적을 바꾸세요. [정찰에서 왕관을 눌러](screenshots/slice-p3b-01-comparison.png) 같은 색 구슬 4개와 5개의 피해를 비교할 수 있습니다. 비교할 때 첫 표적은 왼쪽 적입니다.

- 같은 공격색 **3개**를 맞추면 선택한 적을 집중 공격합니다.
- **정확히 4개 직선**은 표적과 다른 적 중 가장 왼쪽 한 기를 함께 공격합니다. 2Way는 그 색의 방어 관통이 50%입니다.
- **5개 이상 한 묶음**은 [생존자 전원](screenshots/slice-p3b-02-wide.png)을 공격합니다. 같은 색의 두 조건이 겹치면 한 타격에서 같은 적을 두 번 치지 않습니다.

여러 적을 칠 때는 공격력을 표적 2몫, 나머지 각 1몫으로 나눈 뒤 상성과 방어를 적용합니다. 초과 피해는 사라집니다. [표적이 쓰러지면 다음 타격](screenshots/slice-p3b-03-retarget.png)부터 남은 적 중 가장 왼쪽 적을 노립니다. 1층 검증 편대는 전멸 뒤 영입을 한 번 거쳐 기존 2층으로 이어집니다. [3턴 재현과 한계](docs/audit/2027-01-01-p3b-trio.md)

**기믹 2체 · 1층만**은 난이도와 관계없이 불 흡수와 피해 무효를 시험하는 별도 선택입니다. [왕관 비교의 계산 상세](screenshots/slice-p3c-01-comparison.png)에서 같은 불 4개라도 분배된 공격이 무효 기준을 넘는지 확인하세요. [적의 예고](screenshots/slice-p3c-02-absorb.png)는 그 적을 쓰러뜨리면 취소됩니다. [이미 생긴 구름](screenshots/slice-p3c-03-cancel.png)은 남은 턴 동안 유지됩니다. [5턴 재현과 한계](docs/audit/2027-01-01-p3c-owned-hazards.md)

## 황동 진자의 강타에 대처하기

시작 화면에서 **보스 강타 · 1층만**을 고르면 선택한 난이도의 황동 진자와 싸웁니다. 정찰에서 평타와 강타의 시점, 경감 전 피해를 확인하세요. [차지 예고](screenshots/slice-p5b-02-pendulum.png)는 이번 턴을 포함해 셉니다. 양쪽 판을 열고 흔들리던 추를 수직으로 고정하면 HUD에서 강타까지 남은 턴을 확인하세요. 강타 전에 격파하거나, 회복 드롭을 맞추거나, R의 보호막을 쓸 수 있습니다. 놓기 전에는 현재 HP와 보호막 기준이고, 놓은 뒤에는 회복과 매치로 얻은 경감까지 반영합니다.

회복 드롭 3개를 맞추면 HP가 최대 18 찹니다. [다음 판을 채울 때](docs/audit/2027-01-01-p6c1-heal-refill.md)는 회복 세 개를 목표로 보충합니다. 회복을 넣자마자 한 줄이 완성될 자리에서는 낙차 설정에 따라 색을 뽑습니다. 그래서 [회복 두 개만 남는 판](screenshots/slice-p6c1-02-settled.png)도 있습니다. 낙차를 켜 두면 추첨으로 줄이 완성될 때 추가 콤보가 이어집니다.

[강타 뒤 진자가 한쪽으로 기우는 공세 창](screenshots/slice-p5b-motion.mp4)에는 적이 반격하지 않습니다. 쉬움은 강타로 HP가 1 아래로 내려가지 않고 3턴을 벌 수 있습니다. 보통은 2턴, 어려움은 1턴입니다. [같은 판에서의 대처와 실패](docs/audit/2027-01-01-p4a-boss-rhythm.md)에 잠정 수치와 재현 방법을 기록했습니다. 격파 후 영입을 거쳐 기존 2층으로 이어집니다.

## 쌍보스의 표적 고르기

**쌍보스 · 1층만**에서 [장벽 수호자와 황동 진자](screenshots/slice-p5b-03-twins.png)의 차지를 확인하세요. 청록색 선은 왼쪽 수호자가 오른쪽 진자에게 장벽을 주고 있다는 표시입니다. 공격 표적은 카드의 표식을 따릅니다. 수호자를 먼저 쓰러뜨리면 다음 타격부터 진자의 추가 방어가 사라집니다. 보통과 어려움에서는 아직 오지 않은 잠금도 막습니다. 진자에 집중하면 장벽을 상대해야 하지만 더 큰 강타를 막을 수 있습니다.

두 공격이 겹치면 왼쪽부터 차례로 받습니다. 예를 들어 어려움에서 HP 102로 강타 16과 92를 모두 받으면 쓰러집니다. [수호자를 쓰러뜨리면서 회복](docs/audit/2027-01-01-p5b-gallery-bosses.md)하면 HP 120에서 92만 받을 수 있습니다. 장벽이 꺼진 뒤 진자의 공세 창에 반격하세요. [세 난이도의 결과와 재현 방법](docs/audit/2027-01-01-p4b-twin-bosses.md)

## 영입과 덱 비교

1. 첫 층을 깨고 후보 카드의 **덱 비교**를 누르세요. 어떤 출전 슬롯에 넣을지 바꿔 볼 수 있습니다. **보관함 영입**을 누르면 현재 덱은 유지됩니다.
2. 다음 정찰에서 출전 슬롯과 보관함 유닛을 하나씩 고르세요. [같은 적을 상대로](screenshots/slice-p2a-01-draft.png) 1콤보와 3콤보를 번갈아 보면 교체의 이득과 손해가 달라집니다. 예시에는 낙차·스킬 사용·시간 보너스가 없습니다.
3. **계산 상세**에서 속성별 공격과 스킬 대기를 확인하세요. **교체 확정**을 눌러야 실제 출전 카드가 바뀝니다. Tab으로 이동하고 Enter 또는 Space로 선택하세요. Esc를 누르면 취소합니다.

## 진화 분기 고르기

5층과 10층을 통과하면 진화할 유닛을 고르세요. **A/B 덱 비교 후 선택**을 누르면 다음 층에서 A와 B가 어떻게 다른지 나란히 볼 수 있습니다. [진화 비교](screenshots/slice-p2b-02-branches.png)의 왼쪽은 A, 오른쪽은 B입니다. 원하는 쪽의 **진화 확정**을 누르면 다음 층 정찰로 넘어갑니다.

보관함 유닛은 슬롯을 골라 출전 결과도 미리 볼 수 있습니다. 진화해도 보관함에 남으니 출전시키려면 다음 정찰에서 교체하세요.

## 빠른 실행

```bash
pnpm install
pnpm run dev
```

검증 명령: `pnpm run assets:build`, `pnpm run typecheck`, `pnpm run lint`, `pnpm run format:check`, `pnpm test`, `pnpm run build`, `pnpm run sim:balance`, `pnpm run sim:run`. (빌드된 `.glb`가 커밋되어 있어 Blender 없이도 `pnpm run build` 가능.)

세 난이도의 [P1 공격·공급 비교](docs/audit/2027-01-01-p1-starter-leaders.md)를 재현하려면 `pnpm run sim:run --audit`를 실행합니다. 기존 108런과 짧은 입력을 쓰는 `NOVICE` 36런을 별도로 집계합니다. 종료 코드는 기존 회귀 기준만 반영합니다. 턴별 기록은 `pnpm --silent run sim:run --audit --json`으로 확인합니다.

## 조작법

| 입력 | 동작 | 설명 |
| --- | --- | --- |
| **좌클릭** | 구슬 잡기 / 놓기 | 기본은 한 번 클릭해 잡고 다시 클릭해 놓습니다. 드래그 홀드는 누른 채 옮기고 손을 떼면 놓습니다. 잡기만 해서는 타이머가 줄지 않고 첫 칸 이동부터 시작됩니다. |
| **우클릭** | 2×2 회전 | 커서가 가리키는 칸 기준 2×2 구역을 시계 방향으로 90도 돌립니다. 쿨타임이 있고 브라우저 우클릭 메뉴는 열리지 않습니다. |
| **Shift (홀드)** | 대각 이동 | 누르는 동안 대각 칸으로만 이동합니다. 놓으면 상하좌우로만 움직이며, Shift 없이 대각으로는 이동할 수 없습니다. |
| **Space (홀드)** | 위상 부유 | 누르는 동안 구슬을 띄워 다른 구슬을 건드리지 않고 통과합니다. 떼는 순간 그 칸으로 착지하며 턴마다 정해진 부유 거리만 씁니다. |
| **Q / W / E / R** | 액티브 스킬 | 출전 4기의 스킬을 질주 중 실시간으로 발동합니다. |

좌클릭 토글은 드래그 유지 피로를 줄이고, **우클릭 2×2 회전 · Shift 대각 이동 · Space 위상 부유**는 터치 중심 퍼즐을 PC 양손 조작으로 옮기며 새로 넣은 핵심 조작입니다.

게임플레이 임시 설정(보드 크기, 타이머, 타이머 시작 규칙, `idleSkillStartsTimer`, 클린 피니시 보너스 증가량, 낙차 플래그, 키 바인딩, 파티 프리셋 3종(`기본`/`지연+방해정지`/`비시너지`), 임시 리더 아키타입 4종 및 `leaderPolicy`/`shieldStackMode`/`shieldExpiryPolicy`, 적 프리셋 8종, 5속성 배수, 모양 겹침/공용 판정 규칙, 방해 수치·정책(`rouletteIntervalMs: 1200` 포함), 밸런스 통과 기준 `balanceThresholds` 및 취약 시나리오 스냅샷 `PROVISIONAL_VULNERABLE_SCENARIOS`, 레거시 15층 보상 배치 `provisionalFloors`(`1/3/6/8/11/13F draft_3`, `2/4/7/9/12/14F bonus_choice`, `5/10F evolve_choice`, `15F none → RUN_VICTORY`), `provisionalBonusPool`, `provisionalUnitPool`(16기), `provisionalUnitEvolutions`(16기×A/B 32종), `PROVISIONAL_RUN_CONFIG`, 세션 선택·난이도 투영·튜토리얼 연습실 설정)은 [src/config/](src/config/) 아래 역할별 작은 모듈로 분할되어 있으며, [src/config/provisional.ts](src/config/provisional.ts)가 기존 export를 그대로 re-export합니다. 색상·풀 크기·애니메이션 길이 같은 표현 상수는 각 어댑터(`src/adapters/`)에 둡니다.

## 확정된 방향 (`[사용자 결정]`)

[docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md)에 근거해 사용자가 직접 정한 방향만 적습니다.

- **핵심 장르/조작**: 실시간 양손 액션형(A안) PC 브라우저 로그라이트.
- **진행/덱빌딩**: 층 등반, 일정 층마다 3중 택1 유닛 영입, 보관함-출전 덱 스왑(식물 대 좀비 참고 제안).
- **퍼즐 규칙**: 퍼즐앤드래곤의 속성·스킬·적 기믹·덱빌딩 재미를 적극 계승하되 새 조작/룰에 맞지 않는 요소는 수정·제거.
- **밸런스 우선순위**: 어떤 조합에서도 "불합리하게 약하다/힘들다"는 느낌이 들지 않도록 진화 분기·시너지 안전장치 중시.
- **화면/연출/사운드**: **적 왼쪽 · 퍼즐 오른쪽** 배치, 콤보별 멜로디 구분 사운드, 가볍게 애니메이션되는 적 + 만화풍 말풍선, 퍼드에서 검증된 UI 계승.
- **기술 방향**: TypeScript 기반, 최상위 인디 게임 수준의 비주얼 지향.
- **렌더러 / UI 프레임워크 (Slice 4a/4b, 2026-12-29)**: 프로덕션 렌더러는 **2.5D — Blender `.glb` + Three.js (WebGL2 단일)**, UI 프레임워크는 **Svelte 5 (Runes)**. `tools/blender/` 스크립트와 빌드된 경량 `public/assets/models/*.glb` 동시 커밋. 무드보드: [docs/visual/moodboard-a-25d.png](docs/visual/moodboard-a-25d.png).
- **아트 / 텍스트 방향 (Slice 4c, 2026-12-29 09:52 ET)**: **성인 취향의 슬릭하고 모던한 아트워크/대사 선호** — 유치함·오글거림 및 불필요한 느낌표 최소화, 보석 입체감 강화, 하이폴리곤 적 모델링. 이전의 귀여운 미니어처 툰 방향과 충돌 시 새 방향 우선(6속성 색·실루엣 가독성 유지).
- **레거시 15층 기준 (Slice 5, 2026-12-29 16:35 ET)**: 목표 **15층(5층씩 3구역)**을 먼저 **10층**으로 검증한 뒤 확장하는 계획을 승인했고, Slice 6a/6b/6c에서 15층 흐름·3구역 아트·밸런스 1차 보정을 완료했습니다. 유닛은 **10기 → 16기**로 확장했고(Slice 5b), **5F·10F 보스 클리어 후 A/B 진화 선택**(10F 진화 후 11F 진행, 15F 격파 후 `RUN_VICTORY`), **1·3·6·8·11·13F 드래프트 3택**, 나머지 층 회복/공격력 강화 2택, 유물 보류. **[대체됨]** 항상 6×5 — 2026-12-31부터 시작 화면에서 **5×6 또는 6×7**을 고르고, 낙차 콤보는 Slice 7c부터 기본 ON + OFF 토글이다.
- **튜토리얼 · 난이도 · 보드 · 대각 이동 (2026-12-31)**: 시작 화면에서 난이도·보드·튜토리얼을 고른다. 기본값은 어려움·5×6. 튜토리얼은 기믹별 연습실이다. 대각 이동은 **Shift 홀드 중에만** 가능하고 놓으면 상하좌우로만 움직인다. 난이도와 보드는 다시 실행해도 유지한다.
- **드래그 안정성 (2026-12-31)**: 마우스 실수를 줄이도록 기본 스텝 임계값 0.4칸·역방향 히스테리시스 0.25칸·축 전환 여유 0.15칸을 두고, 한 `pointermove`에서 한 번만 이동을 판정한다. 세 값은 설정 패널 슬라이더로 직접 조절한다([대체됨] 2026-12-31: 고정값 → 설정 슬라이더).
- **순우리말 유닛 네이밍 & 함축 적 대사 (Slice 5b 후속, 2026-12-29 17:18 ET)**: 플레이어 유닛 16기·A/B 진화 32종·샌드박스 4기 표시 이름을 2~4자 순우리말로 정리(내부 `id` 유지, 진화 후 표시 이름은 진화 `title` 사용). 적 대사는 기믹을 함축적으로 암시하는 줄만 짧게 유지하고 비기믹 줄은 숨김(느낌표 없음, 적 이름 유지).
- **기본 조작 시간 슬라이더 (2026-12-30)**: 설정 패널에서 기본 조작 시간을 **50%부터 400%까지** 조절한다. 기본값 **100% = 15초**(`[대체됨]` 2026-12-31: 100% = 8초 → 15초, 시뮬레이션 포함 통일).
- **낙차 콤보 기본 ON + OFF 선택 (2026-12-30)**: 낙차 콤보를 기본으로 켜 두되, 설정 패널의 `낙차 콤보: ON/OFF` 토글로 끄면 다음 실행에도 꺼져 있다.
- **격파·피해·콤보 피날레 연출 (2026-12-30)**: 적 소멸 연출을 충분히 보여 준 뒤 다음 층으로 진행하고, 유닛별 콤보 누적 데미지는 마지막에 카드 팝·`리더스킬` 강조와 함께 터지며 적 피해로 이어진다.

## 앞으로의 개발 계획 (2027-01-01)

현행은 **v0.21.0 / 기본 캠페인 1–20층, 회랑 비교 10층과 레거시 15층**이다. 100층은 아직 구현되지 않았다. 기존 핵심 퍼즐 조작·실시간 콤보와 덱빌딩 루프를 보존하며 다음 참조 문서에 따라 단계적으로 발전시킨다.

| 핵심 참조 | 계획 |
| --- | --- |
| [08. 유닛 디자인과 덱 구성 UX](docs/08-unit-design-roadmap.md) | 입문 리더 3명의 공격·공급·서브 쿨감 검증, 방어 특화는 공략 옵션, [영입·교체 전후 비교](docs/audit/2027-01-01-p2a-deck-comparison.md)와 [왕관·진화 비교](docs/audit/2027-01-01-p2b-leader-evolution.md) |
| [09. 100층 레벨·난이도 설계](docs/09-dungeon-100-floor-design.md) | 구역별 상승+파동 난이도, 다수 잡몹·쌍보스, 약타/필살기, 특수 공격/적 기믹/조작 장애, 100층 배치 초안·장기 보상 경제·1–20→50→100 확장 |
| [10. 적과 전장 아트 디렉션](docs/10-enemy-art-direction.md) | [석재 파수기와 1구역 이미지 배경](docs/audit/2027-01-01-p5a-stone-gallery.md)에 이어 [진자의 강타와 수호자의 장벽](docs/audit/2027-01-01-p5b-gallery-bosses.md)을 구현했다. 두 검증 전투의 전후 화면과 한계를 기록했다. |

구체 수치·배치 및 신규 기능의 세부 구현은 계획/실험안이고 비교 검증 전 확정 사양은 아니다. 아직 열린 문제: 최종 밸런스/유닛 진화·저장 및 보상 경제, 편대 분배 비중·기믹 조합의 난이도, 세 난이도의 실제 목표 달성. 유물 및 런 중 보드 확장은 자동 도입하지 않는다. [결정 이력과 미정 사항](docs/07-decisions-and-open-questions.md), [설계 문서 지도](docs/README.md) 참조.

## 저장소 구성

| 경로 | 설명 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 코딩 에이전트 진입 문서(간결한 전역 규칙과 참조 링크) |
| [src/domain/](src/domain/) | 브라우저 의존 없는 순수 TS 퍼즐 코어(RNG, 보드, 매칭, 속성, 6종 모양, 리더 평가/슬롯/경감 합산, 보드 방해·예고, 6단계 해결 파이프라인, 실시간 버프·기믹, 리듀서) 및 순수 런 도메인([src/domain/run/](src/domain/run/): `run-types`, `run-draft`, `run-rewards`, `run-evolution`, `run-battle-bridge`, `run-reducer`) |
| [src/ports/](src/ports/) | 화면·오디오·입력·오버레이(`overlay.ts`) 포트 인터페이스 |
| [src/adapters/](src/adapters/) | 어댑터: **Three.js 2.5D 단일 렌더러(`three25d/`)**, **Svelte 5 오버레이(`svelte/`)**, `getCoalescedEvents`·직교/대각·히스테리시스 입력(`input/`), Web Audio SFX(`webAudio/`: `webAudioGraph.ts`, `webAudioCues.ts`, `orbMoveCue.ts`, `webAudioAdapter.ts`) |
| [src/config/](src/config/) | `[PROVISIONAL]` 역할별로 분할된 교체 가능 임시 설정 모듈(`types`, `leaders`, `parties`, `balance`, `enemies*`, `rules`, `move-time`, `input-stability`, `skyfall`, `session-options`, `difficulty`, `tutorial*`, `units`, `units-new`, `evolutions*`, `floors`, `floors-zone3`, `run-routes`, `campaign`, `gallery-campaign`, `engine-room`, `bookmarks`, `index`) 및 기존 경로 호환 re-export 배럴 [provisional.ts](src/config/provisional.ts) |
| [tools/blender/](tools/blender/) | Blender 5.3.1 CLI 절차적 `bpy` 스크립트 (`common/hi_poly.py`, `common/`, `enemies/`·`stone_gallery/`·`engine_room/` 적 13종, `build_gems.py`, `build_board.py`, `build_hazards.py`, `build_enemies.py`, `build_all.py`) + `scripts/build-assets.mjs` / `scripts/compress-glbs.mjs` (`quantize` + `meshopt`) → `public/assets/models/*.glb` 32종. [석조 회랑 전용 빌드](docs/audit/2027-01-01-p5a-stone-gallery.md#제작-출처와-재현)로 1층 GLB와 `public/assets/gallery/` 이미지 두 장을 생성하고 [보스 2종](docs/audit/2027-01-01-p5b-gallery-bosses.md#제작-출처와-재현)은 `--only bosses`로 분리. [기관실 전용 빌드](docs/audit/2027-01-01-p6b-engine-room.md#제작-출처와-재현)로 회전체와 `public/assets/engine/` 이미지 두 장 생성 |
| [src/dev/](src/dev/) | 개발 전용 결정론적 검증 훅(`runDebugHook.ts` — `import.meta.env.DEV && ?debug=1`일 때만 동적 로드, 프로덕션 번들·일반 플레이 미노출). 상단 `PROVISIONAL` 배지와 `취약 런 로드…` 드롭다운도 `?debug=1`에서만 보인다 |
| [src/sim/](src/sim/) | `[PROVISIONAL / Gemini 제안]` 결정론적 밸런스 하네스(기존 전투 봇 `board-scan`/`route-builder`/`profiles`/`policy`는 동결). `scripts/sim-balance.mjs`(`pnpm run sim:balance`, 5시드 + `11~15F` 보조 진단 `balance-zone3.ts`)와 런 단위 시뮬레이션 [src/sim/run/](src/sim/run/) + `scripts/sim-run.mjs`(`pnpm run sim:run`: 10시드 80런·4런 정책·하드 게이트 8개·진단 6개·16기 제시/선택/출전·`Z1/Z2/Z3` 구역 지표·10F 2차 진화·15F 페이즈 전환·취약 런 북마크) 제공 |
| [tests/](tests/) | 핵심 도메인·하네스·런·에셋·세션 옵션 계약 테스트 (Vitest). `player-settings`(설정 복구·저장 예외·북마크 분리), `move-time`(조작 시간 50%–400%, 기본 15초), `session-options`(난이도·6×7·튜토리얼·직교/대각·히스테리시스 이동과 안정화 슬라이더 클램프), `orb-move-audio`(칸 변경 시 이동음 1회), Slice 6c 낙차 연쇄·피날레·토글 계약을 확인한다 |
| [screenshots/](screenshots/) | 슬라이스별 대표 스크린샷과 목록([screenshots/README.md](screenshots/README.md)) |
| [docs/README.md](docs/README.md) | 설계 참조 문서 지도: 현행·최신 결정·차기 계획·역사 구분 |
| [docs/conventions/](docs/conventions/code-style.md) | 코드 스타일, 테스트·CI, 수직 슬라이스 PR·버전 관리 기준 |
| `.agents/skills/` | 도메인·워크플로별 재사용 에이전트 스킬 ([AGENTS.md](AGENTS.md#재사용-에이전트-스킬) 참고) |
| [CHANGELOG.md](CHANGELOG.md) | `a.b.c` 버전 규칙 기반 변경 이력 |
