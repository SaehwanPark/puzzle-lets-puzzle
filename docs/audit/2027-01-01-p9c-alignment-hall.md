# 흑백 정렬실 · P9c 검수 기록

2027-01-01 · [#43 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43#issuecomment-8287827885) · v0.29.0 후보 · [층별 설계 §5 VIII](../09-dungeon-100-floor-design.md#5-100층-전수-배치-초안) · [데이터](../../src/config/alignment-hall.ts)

**이번 구역에서 확인한 변화**는 표적과 타격 크기를 바꿀 이유가 생긴 점이다. 보통 72층에서는 빛으로 흑침을 먼저 잡으면 공격 한 번을 줄인다. 77층의 흑침은 그 빛을 흡수한다. 80층은 강타를 넘긴 뒤에도 첫 수와 둘째 수에 서로 다른 선택을 보상한다. 쉬움에서는 여섯 색과 같은 적의 모양을 보며 흡수·무효 없이 공격할 수 있다. **미달**도 남았다. 79층 강타는 네 자동 경로에서 모두 건너뛰었고, 회복과 정비가 함께 유효한 곳은 32곳 중 3곳이었다.

## 구현 전 출시 기록

[실제 v0.28.0](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/b566c47a53fd9c6b7ee23f5276143248c8dd2251)에서 코드 변경 전 `beginRun('normal', 4242)`과 `playFloor`의 ENTRY 정책으로 노을, 5행 6열, 15초, 낙차 ON, 음소거로 진행했다. `browserCheckpoint(false, …)`에 정산과 보상 전이를 전달해 별도 메모리 저장소에 실제로 쓰인 원문에 파일 끝 줄바꿈만 추가했다. 저장 ID는 실행마다 달라진다.

| 정찰 | 누적 턴 | HP | 보유 | 원문 check |
| --- | ---: | ---: | ---: | ---: |
| [11층](../../tests/fixtures/11f-v0.28.0.json) | 37 | 109 | 8 | 987284767 |
| [21층](../../tests/fixtures/21f-v0.28.0.json) | 67 | 98 | 12 | 987689665 |
| [31층](../../tests/fixtures/31f-v0.28.0.json) | 108 | 106 | 16 | 2958579830 |
| [41층](../../tests/fixtures/41f-v0.28.0.json) | 138 | 91 | 16 | 3458995072 |
| [51층](../../tests/fixtures/51f-v0.28.0.json) | 164 | 120 | 16 | 299291741 |
| [61층](../../tests/fixtures/61f-v0.28.0.json) | 191 | 78 | 16 | 2634410585 |

70층 종료까지 포함한 당시 경로와 공통 규칙의 구성 검사값은 쉬움 996071715, 보통 3023660416, 어려움 1283393881이다. 보통 ENTRY는 70층 여덟째 진화 뒤 누적 223턴, HP 38로 종료했다.

## 구역 경계와 종료

- [조합 경로](../../src/config/run-routes.ts)의 1~70층은 세 난이도 모두 70층의 종료 표시만 옮겼다. 기존 리더·스킬·보드·피해와 보상 규칙은 유지했다. 75층은 이번 구역에서 한 번뿐인 회복 40% 또는 공격 +10%p 기회다. 공격을 계속 고른 경우 76층부터 +150%다.
- [저장 호환](../../src/config/campaign-checkpoint.ts)은 v0.23.0~v0.28.0 각각의 원래 전체 경로와 공통 규칙, 출시 검사값, 종료 표시를 뺀 현행 선두 구간, 당시의 경계·상태와 원문 검사값을 모두 확인한다. [계약](../../tests/campaign-checkpoint.test.ts)은 원문 1+2+3+4+5+6개에서 제목과 재개가 원문을 쓰지 않는지, 이전·현행 경로의 첫 전투와 같은 교환 `19→25`의 결과·사건이 같은지, 다음 정상 경계에서만 한 번 쓰는지 확인한다. 예전 게임 실행 파일 전체를 다시 실행한 대조는 아니다. 검사값·원래 없던 경계·내용이 잘못된 기록은 거절하고 원문을 남긴다.
- 보통 61층 원문에서 이어 70층의 같은 턴 기록을 대조했다. 이전은 HP 38에서 끝났고, 후보는 HP 38+30=68로 회복한 뒤 여덟째 진화 한 번을 확정한다. [71층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/cbcd8815bc882808f39acb13db8d8810596df3d6/manual/images/resume.webp)에 한 번 저장한다. 그대로 진행한 상태와 다시 읽은 상태에서 덱·대기·성장·난수·전투와 첫 입력 `7→8→9`의 사건까지 같다. 직접 불·목, 낙차 0, 실제 피해 2,190이다.
- 80층은 층간 회복 없이 빛갈래 A를 선택했다. 진화와 승리 사건 각 한 번, 진행 기록 삭제 한 번, 81층 기록 없음. 경계와 종료에서 같은 진화를 다시 보내도 추가 보상은 없다.

## 시드 4242의 네 경로

[전투와 보상 리듀서](../../src/sim/campaign/campaign.ts)에서 노을 리더·5행 6열·15초·낙차 ON·음소거를 고정했다. 보통 ENTRY는 60층까지 출시 때의 기록과 출시 61층 원문에서 이어간 결과다. 다른 세 경로는 후보 1층부터 실행했다. 공격 피해는 적 HP 감소량으로 세고 흡수 회복은 음수, 초과 피해는 별도다. 피격은 적별 실제 공격 횟수, 손실은 실제 HP 차감, 최저 HP는 턴 정산 직후 기준이다.

| 정책 | 1~70층 턴 / 피격 / 손실 | 71→80층별 턴 | 71~80층 턴 / 피격 / 손실 | 전투 / 층간·보상 회복 | 최저 / 종료 HP | 누적 턴 |
| --- | --- | --- | --- | --- | --- | ---: |
| 쉬움 ENTRY | 135 / 18 / 103 | 1 3 1 2 2 1 2 2 1 2 | 17 / 5 / 16 | 0 / 9 | 113 / 113 | 152 |
| 보통 ENTRY | 223 / 77 / 1,644 | 1 4 3 4 4 1 5 2 3 6 | 33 / 15 / 274 | 119 / 172 | 31 / 85 | 256 |
| 보통 PUZZLE | 141 / 29 / 610 | 1 1 2 2 1 2 1 2 3 3 | 18 / 3 / 101 | 36 / 12 | 31 / 67 | 159 |
| 어려움 TACTICAL | 184 / 47 / 955 | 1 1 2 1 2 1 1 2 4 4 | 19 / 4 / 117 | 55 / 22 | 62 / 80 | 203 |

| 71~80층 | 직접 묶음 / 낙차 / 리더 추가 | 직접 1~2묶음인 턴 | 그중 낙차 없이 공격색 포함 / 리더 발동 / 순피해 양수 | 스킬 사용 / Q 대기로 시작한 턴 |
| --- | --- | ---: | --- | --- |
| 쉬움 ENTRY | 23 / 5 / 0 | 17 | 14 / 14 / 14 | 4 / 8 |
| 보통 ENTRY | 45 / 9 / 0 | 33 | 27 / 27 / 26 | 10 / 15 |
| 보통 PUZZLE | 42 / 15 / 0 | 11 | 6 / 6 / 6 | 6 / 12 |
| 어려움 TACTICAL | 47 / 12 / 0 | 9 | 7 / 7 / 7 | 9 / 7 |

[입력 정책](../../src/sim/campaign/moves.ts) ENTRY는 열마다 시작점 하나에서 직선 최대 세 칸, 칸당 1초다. PUZZLE·TACTICAL은 최대 8칸, 칸당 0.75초, 단계별 여섯 후보를 남긴다. TACTICAL은 [표적·편성·스킬](../../src/sim/campaign/choices.ts)도 함께 바꾼다. 미래 난수와 가려진 색, 룰렛의 미래 색을 계획에 쓰지 않고 회전·Shift·Space는 계획하지 않는다. [정산 뒤](../../src/sim/campaign/observe.ts) 직접 매치와 낙차를 나눴다. 여덟 번째 구역의 네 경로는 모두 클린 피니시 +15%였고 30회 상한·잔여 매치는 없었다.

네 경로 모두 승리했다. 같은 ENTRY라도 쉬움에서 보통으로 가면 75층의 한 묶음이 흡수되고 80층의 두 번째 공격 뒤 살아남아야 한다. 보통 PUZZLE은 75층, 보통 PUZZLE과 어려움 TACTICAL은 72·77층을 한 턴에 끝냈다. 어려움 74층도 일부 무효에도 한 턴 격파다. 높은 공격 성장으로 대응 기회가 사라지는지, 과거 쌍궤 69층과 마찬가지로 79층의 강타가 적절한지 100층 구성 뒤 함께 본다. 세 정책과 한 시드는 사람이 하위 난이도를 간신히 깬 상태를 재현하지 못한다. **5~7할은 다음 난이도에서 익숙한 기술의 체감 목표**이며, 이 결과로 달성률·재미·사람의 승률을 추정하지 않는다.

## 같은 공개 판에서 바꾼 선택

좌상단 0부터 행 우선 0~29다. 판 기호는 `f` 불, `w` 물, `g` 목, `l` 빛, `d` 암, `h` 하트다. 별도 표기가 없으면 보통 ENTRY의 붉은노을·먼걸음·거센너울·겹볕담, 칸당 1초다. [집중 계약](../../tests/alignment-hall.test.ts)은 출시 61층 편성에서 실제 70층 진화와 해당 층의 HP·출력·스킬 대기를 맞춰 선택을 분리한다. 저장 경계와 연속 진행은 위의 별도 계약으로 확인했다.

### 72층에서 익힌 표적을 77층에서 바꾸는 이유

- [72층](../../manual/images/contrast.webp) `wgfdlh/ffdwll/hffdhh/glwdhw/wwfhwd`. HP 98에서 `11→17→16`으로 빛 셋과 하트 셋, 낙차 0이다. 백익을 겨누면 두 타격 807+425를 받아 백익 2,358과 흑침 1,420이 남는다. 18 회복 뒤 6을 맞아 HP 110이다. 흑침을 겨누면 첫 타격 807이 상성으로 1,614가 돼 흑침을 잡는다. 초과 194는 넘기지 않고 두 번째 425만 백익을 쳐 3,165가 남는다. HP 116, 다음 보드도 같다.
- [77층](../../screenshots/slice-p9c-01-escort.webp) `flwfgd/ldlwdh/fhwwgw/ggldgl/fddfwl`. `1→7`로 빛 셋, 낙차 0이다. 왼쪽 흑침은 빛을 흡수해 만피 4,790을 유지한다. 표적만 백익으로 바꾸면 2,130→1,103이다. 별도 선택으로 흑침을 유지하고 E만 켜면 상성 두 배 뒤 타격마다 방어 240을 빼서 1,106+468이 통한다. 흑침 HP 3,216이다. 다른 색으로 치거나 유한한 장벽과 흡수의 만료를 기다릴 수도 있다.

### 전환과 정비

- 73층 `21→27`, Q `13→19`로 암 흡수 1턴이 끝나고 적 HP가 2,214가 되면 예고대로 암으로 바뀌고 빛 흡수 1턴이 생긴다. 74층은 자동 경로와 별개로 `0→6→12→13→19→18→24`를 두면 불 셋, 낙차 0으로 2,298이 들어간다. HP 5,582에서 큰 타격 무효가 사라지고 두 턴간 2콤보부터 통한다.
- 보통 75층 두 번째 턴 불 한 묶음은 적을 2,298 회복시켰다. 다음 물·불 두 묶음은 4,787 피해를 줬고 강타 66을 받았다. 네 번째 턴 R로 마무리하고 강화를 택했다. 76층은 HP 70에서 `14→15→16`으로 불 셋에 목·하트·빛 **낙차 세 묶음**이 더해져 HP 88로 끝났다. 한 턴 격파의 전부를 직접 입력에 돌리지 않는다.
- [회복 또는 정비](../../manual/images/service.webp)로 HP 118과 R 대기 3턴, 또는 HP 88과 R 대기 2턴을 골랐다. 77층 흑침에 Q `0→6`, `27→21→15` 뒤 판은 양쪽 모두 `hlwggd/ldlhdh/hhwlgw/gglfgl/fddwwl`이다. 세 번째 턴에 R을 시도하고 `3→9→15→21`을 둔다. 회복 쪽은 R 대기 1턴이라 불 셋으로 **내 HP 79 / 백익 1,703**이 남는다. 정비 쪽은 R로 하트·불을 맞추고 암 낙차까지 더해 **69 / 51**이다. 백익에 들어간 2,079 중 1,438은 낙차의 암 피해다. 정비가 앞당긴 회복과 우연한 낙차를 구분한다.
- 두 선택이 모두 유효한 곳은 쉬움 ENTRY 72층, 보통 ENTRY 71·76층뿐이다. 분모는 구역당 10개 층에서 75층 강화와 80층 종료를 뺀 일반 정비 여덟 곳씩 네 경로다. 이전 구역의 6/32와 함께 빈도와 가치를 다시 평가해야 한다.

### 78~79층의 공급과 강타

78층 한 턴 뒤 보통은 칸 10, 어려움은 10·19에 2턴 동안 각각 1,200ms·900ms 간격의 룰렛이 생긴다. 보통 ENTRY의 둘째 턴 `13→14→15`는 룰렛 밖에서 목·불 두 묶음이다. 의도적으로 미래 색을 예측해 썼다는 근거는 없다.

어려움 TACTICAL 79층은 W에 멎음을 교체했다. 0.75초씩 `9→15→21→27→26→20→14`, Q `15→9` 뒤 적 5,664/11,300, 내 HP 102다. 판 `lfwdlw/ggwhhl/wdlldh/gwwlwf/dgghdg`에서 W만 바꿔 `22→21→15→14→8→7→6→12→18`을 둔다. 불·물·불 세 묶음, 낙차 0으로 양쪽 다 근성이 발동해 적 HP 1이 남는다. 지연을 쓰면 HP 102와 차지 1턴, 쓰지 않으면 강타 85 뒤 HP 17과 공세 1턴이다. 두 경우 모두 다음 수가 있다. 자동 경로에서 미조우한 강타를 이 분기에서 따로 확인했다.

### 80층에서 공세 창이 열려도 한 번 더 보는 것

보통·어려움의 HP는 60층과 같은 14,500·21,000이다. 첫 평타 뒤 다음 턴에 강타가 오고 이후 3턴을 비운다. 공격 시계와 생존 시 HP 65% 이하에서 일어나는 전환을 독립시켰다. 보통의 강타 74는 70층 외궤에서 익힌 피해다. 보통 74층에서 본 순서와 반대로 전환 뒤 콤보 확인을 한 턴 보장한 다음 무효를 켠다. 쉬움은 강타를 네 번째 턴으로 미루고 강타 한 방으로 쓰러지지 않게 했다.

1. 첫 판 `wgldwg/ldfdhg/dlffdd/hdhhdw/fgfglh`에서 `14→13→12` 암 셋으로 576, 이어 `6→7→8` 불·빛으로 5,131이 들어간다. 쉬움은 둘째 턴에 끝난다. 보통은 평타 15와 [강타 74](../../manual/images/axis-light.webp)를 받아 HP 31, 적 8,793으로 [공세 3턴](../../manual/images/axis-dark.webp)이 열린다.
2. `whhdwg/ldfdhg/flwfdd/hghhdw/fgfglh`에서 `10→9`만 두면 암 셋이 흡수돼 적 HP 9,081이다. R만 더하면 하트 아홉과 암 셋, 낙차 0으로 내 HP 85, 암 359와 추가타 180으로 적 8,254가 된다. 스킬 없이도 `10→9→15→14→13`에서 멈추면 암 셋이 흡수되지만 **마지막 한 칸 →19**를 더하면 암 셋과 하트 넷으로 조건을 넘는다. 물 낙차도 한 묶음 생겨 HP 55, 적 6,301이다. 피해 2,492 중 물 1,917은 낙차에서 왔다.
3. R 분기의 [다음 판](../../screenshots/slice-p9c-02-void.webp) `wlfhdg/lfldwg/fwhfhd/hgfhww/fgfglh`은 2,450 이상 무효 한 턴이다. `2→8→14`를 그대로 두면 불 셋의 1,966+427이 모두 들어간다. Q만 더하면 불 다섯의 2,950은 막히고 641만 통한다. 둘 다 낙차 0이다. 붓질을 아꼈다가 무효가 끝나면 Q `8→14→20→26`, 이어 `0→6→12→18`로 마친다.

어려움 자동 경로는 둘째 턴 R과 하트로 평타 뒤 HP 101을 120까지 채워 강타 106을 58로 줄였다. 셋째 턴 직접 암·불·하트와 낙차 둘로 근성에 걸려 적 HP 1이 남았고 넷째 턴 E로 끝냈다. 보통 PUZZLE도 무효 전에 격파했다. 두 고점 경로는 무효를 넘기는 숙련을 검증하지 못했다.

## 실제 화면과 확인 범위

음소거한 Chrome 전용 프로필에서 게임도 첫 입력 전에 소리 OFF로 두고, 디버그 없이 1280×720 DPR 1 한 설정만 썼다. 시스템 음량은 바꾸지 않았다. [새 캠페인 설정](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/cbcd8815bc882808f39acb13db8d8810596df3d6/manual/images/settings.webp)과 [쉬움 1층](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/cbcd8815bc882808f39acb13db8d8810596df3d6/manual/images/first-move.webp)은 첫 입력 안내용이다.

보통은 1층부터 사람이 직접 플레이한 기록이 아니다. 실제 출시 61층 원문에서 코어로 70층을 끝낸 뒤 `browserCheckpoint`가 쓴 71층 정찰 원문을 테스트 프로필에 넣었다. 새 캠페인의 선호가 쉬움이어도 [이어하기](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/cbcd8815bc882808f39acb13db8d8810596df3d6/manual/images/resume.webp)에서는 보통, 5×6, 15초, 낙차 ON과 HP 68로 돌아왔다. 이후 71~80층은 실제 정찰·표적·보드·보상 UI에서 마우스와 키 입력으로 같은 ENTRY 경로를 재생했다. 움직이는 동안 칸당 약 1초를 들였다. 브라우저의 프레임 단위 타이밍과 코어의 고정 틱을 같다고 가정하지 않는다.

- 71층 회복 → [72층 두 적](../../manual/images/contrast.webp) → 73층 암 전환·빛 흡수 → 75층 강화 → [76층 회복](../../manual/images/service.webp) → [77층 교차 호위](../../screenshots/slice-p9c-01-escort.webp) → 78층 룰렛 → 79층 강타 전 격파.
- [80층 차지](../../manual/images/axis-light.webp) → [강타 뒤 첫 공세](../../manual/images/axis-dark.webp) → [큰 타격 무효](../../screenshots/slice-p9c-02-void.webp) → [진화 후 승리](../../screenshots/slice-p9c-03-victory.png). 누적 256턴, HP 85/120, 16기, 공격 +150%, 진화 9기, 해당 저장 삭제를 확인했다. 먼저 본 세로 기체의 양 끝이 위·아래 안내에 너무 가까웠다. 반전 시 중심축과 부품을 89% 크기로 모은 뒤 같은 저장과 입력으로 여백과 종료를 다시 확인했다.
- 표적·스킬·마지막 칸 분기와 다른 난이도의 후반은 코어에서만 비교했다. 색을 쓰지 않아도 별·초승달과 한글 이름, 가로·세로 윤곽을 대조할 수 있도록 했다. 색각 특성별 사람의 실제 판독성, 다른 보드·시간·해상도는 미검증이다.

## 제작 출처와 재현

[광학 작업대](../../tools/blender/alignment_hall/plates.py)와 [세 기체·관절·동작](../../tools/blender/alignment_hall/instruments.py)은 직접 작성한 Blender 원본이다. 기존 회랑의 카메라, 재질·메시 도구, 클립 내보내기와 부유 그림자를 재사용했다. 외부 상용 그래픽·디자인과 음악은 가져오지 않았다. 1000×1200인 [원경 차광판](../../public/assets/alignment/meridian.webp)과 [투명 전경의 눈금 바닥](../../public/assets/alignment/baffles.webp)은 같은 카메라로 렌더하고 [배경 합성](../../src/adapters/three25d/galleryPlates.ts)에서 가운데 채광 틈만 밝힌다.

[백익](../../public/assets/models/enemy_alignment_wing.glb)에는 가로로 벌어지는 광학판과 별, [흑침](../../public/assets/models/enemy_alignment_needle.glb)에는 길이가 다른 세로 날과 초승달을 넣었다. 실행용 세 모델마다 대기부터 격파까지 여덟 클립을 넣었다. [회전체](../../public/assets/models/enemy_alignment_axis.glb)는 73·74·80층에서 공유한다. [런타임](../../src/adapters/three25d/stoneKeeper.ts)은 해당 적의 확정된 페이즈로 장축을 90도 돌리고 앞뒤를 180도 뒤집는다. 자식 관절의 차지·타격·공세 자세와 분리했다. 작은 편대에서 얇은 눈금과 밝은 표면 일부는 여전히 평평하다. 실루엣만으로 흡수할 색이나 무효의 잔여 턴을 알 수 없으므로 카드에 함께 표시한다.

Blender 5.3.1, `cwebp`, 저장소의 GLB 압축기를 썼다. 아래의 `out`에는 새 빈 작업 경로를 지정한다. 렌더와 압축을 나눠 실행한다.

```sh
blender --background --factory-startup -noaudio --python-exit-code 1 --python tools/blender/build_alignment_hall.py -- "$out" --only plates
blender --background --factory-startup -noaudio --python-exit-code 1 --python tools/blender/build_alignment_hall.py -- "$out" --only models
for image in meridian baffles; do
  cwebp -quiet -q 87 -alpha_q 96 "$out/plates/$image.png" -o "public/assets/alignment/$image.webp"
done
pnpm run assets:compress --in "$out/raw" --out public/assets/models
```

## 좁은 검수 재현

```sh
pnpm test tests/{alignment-hall,campaign-checkpoint,twin-orbit,campaign-audit}.test.ts -t 'P9c|P9b keeps|continues the published|advances fd17f7a|preserves failed historical|matches the manual|reads 0\.2'
pnpm run typecheck
node manual/build.mjs
```

계약 29건을 선택했고 같은 파일의 무관한 13건은 제외했다. 매뉴얼은 기존 산출물과 섞이지 않도록 같은 저장소 안의 빈 작업 경로에 `package.json`, `README.md`, 매뉴얼 소스와 이미지만 복사해 빌드했다. 실배포와 독립 검수는 병합 담당자의 범위다.

아래는 코어에서 같은 네 경로의 층별 결과를 재현하는 명령이다. 보통 ENTRY도 이 명령에서는 1층부터 시작한다. 이전 원문을 경유하는 경로는 위의 저장 계약에서 비교한다.

```sh
node --input-type=module <<'JS'
import { runnerImport } from 'vite'
import { resolve } from 'node:path'
const { auditRun } = (await runnerImport(resolve('src/sim/campaign/campaign.ts'))).module
for (const [d, p] of [['easy','ENTRY'], ['normal','ENTRY'], ['normal','PUZZLE'], ['hard','TACTICAL']]) {
  const r = auditRun(d, 4242, p)
  const zone = r.floors.slice(70)
  const turns = zone.flatMap(f => f.turns)
  const sum = field => turns.reduce((a,t) => a + t[field], 0)
  console.log(d, p, r.outcome, r.floors.flatMap(f => f.turns).length, zone.at(-1)?.hpOut,
    zone.map(f => f.turns.length), sum('lost'), sum('heal'), sum('skyfall'),
    turns.reduce((n,t) => n + t.direct.length, 0))
}
JS
```
