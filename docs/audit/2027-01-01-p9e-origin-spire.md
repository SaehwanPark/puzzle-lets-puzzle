# 근원의 첨탑 · P9e 검수 기록

2027-01-01 · v0.31.0 후보 · [#43 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43#issuecomment-8289048246) · [열 층의 역할과 난이도](../09-dungeon-100-floor-design.md#5-100층-전수-배치-초안) · [층 데이터](../../src/config/origin-spire.ts)

**보통 100층에서 HP 100에 강타 104가 온다.** 같은 하트를 한 칸 더 왼쪽으로 옮기면 패배하고, 위로 옮기면 18을 회복해 HP 14로 세 턴을 번다. 여기까지 스킬은 쓰지 않았다. 이후 붉은노을의 불 붓질과 부유를 쓴 경로로 [100층을 마쳤다](../../screenshots/slice-p9e-03-victory.png). 표적이나 정비를 바꿔 한 적을 먼저 끊은 두 갈래는 해당 턴까지만 확인했다.

## 90층을 어떤 상태로 넘었나

[출시 v0.30.0](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/46d086c8f0397a687b3166fa4f681e731976d5e2)에서 코드 변경 전에 4242, 5행 6열, 기본 15초, 낙차 ON, 보통, 노을, ENTRY로 시작했다. [저장 어댑터](../../src/adapters/browserCheckpoint.ts)가 쓴 원문을 아래 파일에 개행 하나와 함께 보존했다. 당시 구성 검사값은 쉬움 843048575, 보통 3879372977, 어려움 190526948이다.

| 원문 | 누적 턴 | HP | 로스터 / 진화 | check |
| --- | ---: | ---: | ---: | ---: |
| [11층](../../tests/fixtures/11f-v0.30.0.json) | 37 | 109 | 8 / 2 | 649467599 |
| [21층](../../tests/fixtures/21f-v0.30.0.json) | 67 | 98 | 12 / 3 | 1804478889 |
| [31층](../../tests/fixtures/31f-v0.30.0.json) | 108 | 106 | 16 / 4 | 1866585073 |
| [41층](../../tests/fixtures/41f-v0.30.0.json) | 138 | 91 | 16 / 5 | 1350042282 |
| [51층](../../tests/fixtures/51f-v0.30.0.json) | 164 | 120 | 16 / 6 | 783499268 |
| [61층](../../tests/fixtures/61f-v0.30.0.json) | 191 | 78 | 16 / 7 | 3677641666 |
| [71층](../../tests/fixtures/71f-v0.30.0.json) | 223 | 68 | 16 / 8 | 2721341055 |
| [81층](../../tests/fixtures/81f-v0.30.0.json) | 256 | 115 | 16 / 9 | 1257089384 |

- **변경하지 않은 보통 ENTRY**는 90층 정찰에 HP 96, 누적 281턴으로 도착했다. `0→6` 무매치 뒤 HP 80, `27→28→29` 빛 한 묶음 뒤 합산 80으로 283턴 패배다. 이 경로에는 91층 기록이 없다.
- **별도의 하트 경로**는 같은 81층 원문을 읽고 89층까지 같은 ENTRY 입력·보상을 따랐다. [90층 고정 입력](../../tests/replay-summit.ts) 첫 두 수는 `8→9`, `13→12`다. 18 회복으로 HP 18을 남기고 다음 두 턴에 R, Q 순으로 썼다. 전투 7턴 뒤 HP 66이다. 출시본은 진화 확정 시 누적 288턴 HP 66으로 끝났다. 새 경로에서는 전투별 HP가 같고, 승리 뒤 **한 번만 +30**으로 HP 96이 된다. 열 번째 진화인 `proto-time-stopper` A를 확정해야 91층 정찰을 저장한다. HP·보드·쿨타임을 덮어쓰지 않았다.
- [이전 버전 확인](../../tests/campaign-checkpoint.test.ts)은 v0.23.0~v0.30.0의 36개 출시 원문을 직접 읽는다. [버전별 허용 목록](../../src/config/campaign-checkpoint.ts)에서 원래의 종료 표시까지 포함한 전체 구성, 당시 존재한 경계·런 규칙·상태·체크섬을 대조한다. 종료 표시만 빼고 현재 경로 앞부분과 같아야 한다. 제목 조회와 재개는 원문을 바꾸지 않는다. 첫 입력과 다음 경계의 한 번 교체, 변조된 원문의 거부·보존을 검사했다. 91층에서는 재개 전후에 Q와 `5→11→17`로 모두 2,100 피해, 같은 보상과 이벤트를 얻었다.
- 기본 경로의 1~90층 편성·전투·보상 데이터는 세 난이도 모두 출시본과 같고 90층의 종료 표시만 옮겼다. 100층은 `reward.kind = none`이다. 두 적을 모두 쓰러뜨리면 층간 회복·진화 없이 `RUN_WON` 한 번, 해당 기록 삭제 한 번으로 끝난다. 여전히 10층 비교 경로는 10층 진화 후 끝난다.

## 같은 공개 판에서 바꾼 결정

[입력과 정산 계약](../../tests/origin-spire.test.ts) · [100층 정찰](../../screenshots/slice-p9e-02-scout.webp). 90층 하트 경로 뒤 91~99층 ENTRY, 정비와 회복이 함께 표시되면 회복, 95층은 강화. 100층 진입 HP 120, 누적 313턴, 공격 +170%, 순서대로 붉은노을 리더·먼걸음·거센너울·겹볕담이다. 번호는 맨 왼쪽 위 0부터 오른쪽 아래 29까지 행 우선이다. 코어의 명시 입력은 칸당 1초, 부유 대조는 0.5초다. 첫 판의 테이프는 10번에 있고 첫 턴 뒤 걷힌다.

```text
하트  암  목  암  물  암
목    물  물  하트 빛  목
암    물  목  빛  물  불
빛    암  암  하트 하트 불
암    하트 불  하트 목  물
```

| 바꾼 것 | 같은 조건의 첫 갈래 | 둘째 갈래와 다음 기회 |
| --- | --- | --- |
| 84층처럼 마지막 한 칸 | 오른쪽 결속추에 `18→12→6→7`은 암 셋만 직접 이어져 흡수, 순피해 0 | `→13`을 더해 물 셋과 암 셋으로 1,035 피해. 둘 다 낙차 0. 결속추 HP 2,265로 생존한 채 불로 바뀌고 +420 장벽이 풀린다. 87층처럼 장벽만 사라져 평타 13+7은 그대로다. |
| 90층에서 익힌 하트 | 위 두 묶음 뒤 `27→26→25`는 무매치. HP 100에서 76+28을 맞고 패배 | 끝점만 `20`으로 바꾸면 하트 셋, 낙차 0. 100+18−104 = 14. 두 적 모두 3~5턴 공세 창, 다음 평타는 6턴째다. |
| 50층에서 익힌 부유 | 위 생존 상태에서 오른쪽 표적, Q를 켜고 `11→10→9→8→7→6`을 칠하면 불 7개 한 묶음 ×3, 낙차 0. 오른쪽 격파, 왼쪽 HP 7,961, 순피해 4,604 | 같은 궤적에서 11을 잡고 Space를 눌러 10을 건너 9에서 뗀 뒤 계속 칠한다. 불 3+3 두 묶음 ×4.2. **물 셋 낙차 한 번도 더해져** 순피해 7,826, 왼쪽 HP 4,739로 암 전환. 차이 3,222를 전부 부유나 리더 효과로 돌릴 수 없다. |
| 표적만 변경 | 별도 갈래로 첫 턴 `0→6` 무매치 후 Q와 `4→3→2→1`. 왼쪽이면 물·불 각 셋, 낙차 0, 4,128 피해 뒤 두 강타로 패배 | 같은 두 수에서 둘째 턴에 오른쪽으로 바꾸면 결속추를 격파하고 합계 6,033 피해. 왼쪽 76만 맞아 HP 24가 남는다. |
| 98층 보상만 변경 | [정비 또는 회복](../../screenshots/slice-p9e-01-service.webp)에서 HP 109를 120으로 채우고, 99층 `0→6`, `4→10→16`으로 정리한다. 100층 첫 턴 Q가 1턴 남아 오른쪽 `4→3→2→1`은 물만 맞고 흡수된다. 내 HP 100, 오른쪽 HP 3,300 | 정비로 Q를 2→1턴으로 줄이고 99층의 같은 두 수 동안 아낀다. 99층 뒤 자동 회복으로 **같은 HP 120·같은 보드**에서 Q가 준비된다. 같은 표적과 길에 Q를 쓰면 물·불 두 묶음으로 오른쪽을 제거해 내 HP 107. 99층에 준비되자마자 써 버리면 이 이득은 사라진다. |

**결속추 HP를 고른 이유**는 한 수의 끝점을 잘 읽은 보상이 다음 공격까지 닿게 하려는 것이다. 보통에서 오른쪽 HP만 4,440과 3,300으로 바꾸고 첫 두 턴 물·암과 하트를 동일하게 입력했다. 4,440이면 3,405가 남아 70%를 넘고 공세 첫 턴에도 장벽이 유지됐다. 3,300이면 2,265가 남아 장벽이 풀렸다. 3턴에 왼쪽을 골라 `10→4`로 물 셋을 맞춘 피해가 615에서 1,035로 늘어 후자를 채택했다. 두 안 모두 공세 창까지 스킬 없이 진행했다. 오른쪽을 한 번에 격파하는 부담도 줄어든다. 이 시드 한 건으로 최적 수치라고 단정할 수 없다.

**실제 완주**는 표의 앞 세 줄에서 둘째 갈래를 연속 선택한 경로다. 4턴째 남은 붓질로 `0→6→12→18` 불 셋 2,586 피해, 5턴째 `14→20` 빛 직선 넷으로 남은 2,153을 깎았다. 마지막 두 수는 낙차 없이 6턴 평타 전에 끝났다. 마지막 두 행의 대안은 이 완주에 섞지 않았다.

## 네 경로에서 생긴 기회와 건너뛴 기회

시드 4242 하나, 5×6, 기본 15초, 낙차 ON. **아래는 91~100층에 들어온 뒤의 구간**이다. 두 번째 행은 90층만 고정 하트 경로를 쓴 뒤 ENTRY로 돌아간 결과다. 위에서 완주한 별도의 100층 수동 입력은 표에 더하지 않았다. 시작 리더는 모두 노을이다.

| 경로 | 91→100 각 전투 턴 | 피격 HP 손실 / 전투 회복 / 층간·보상 회복 | 직접 1~2콤보 턴 / 전체 | 낙차 없는 저콤보 공격 중 양수 피해 | 정비 둘 다 유효한 층 | 결과와 누적 턴 |
| --- | --- | --- | --- | --- | --- | --- |
| 쉬움 ENTRY | 1·3·2·1·2·1·2·2·2·2 | 15 / 0 / 9 | 18 / 18 | 15 / 15 | 98 | 승리 187, HP 114 |
| 보통 하트 후 ENTRY | 1·4·3·3·4·3·3·2·2·2 | 300 / 73 / 131 | 25 / 27 | 21 / 21 | 91·94·98 | 100층 패배 315, HP 0 |
| 보통 PUZZLE | 1·2·2·1·2·1·2·2·1·3 | 102 / 30 / 31 | 8 / 17 | 2 / 2 | 91 | 승리 193, HP 73 |
| 어려움 TACTICAL | 1·3·1·1·2·1·2·2·1·3 | 101 / 36 / 51 | 6 / 17 | 1 / 1 | 91 | 승리 240, HP 90 |

공격 표본은 [사후 집계](../../src/sim/campaign/observe.ts)의 직접 1~2묶음에 출전 공격색이 있고 낙차가 없는 턴이다. 모두 리더 효과가 켜졌다. 구간의 낙차 묶음은 표 순서로 3·4·18·21개다. 모든 입력이 클린 피니시 +15%를 받았다. 30회 상한 도달과 잔여 매치는 표본에서 없었다. 자동 정책은 회전·Shift·Space를 계획하지 않는다. 조작 실수와 숙고 시간, 사람의 관찰이나 숙련을 대표하지 못한다.

- **익히고 되짚기**. 91층은 모두 한 턴, 92층은 2~4턴이었다. 보통 하트 후 ENTRY는 왼쪽을 먼저 끊고도 오른쪽에서 27을 받았다. 93층은 보통에서 HP 3,527에 목 흡수 1턴을 실제로 거쳤다. 어려움은 3×3 관통이 포함된 한 수에 끝나 흡수를 못 봤다. 94층 보통의 `5→4→3→2`는 테이프와 전선을 피했고 물 한 묶음 1,992 피해였다. 제약을 만났다고 부유를 익혔다고 볼 수는 없다.
- **고비와 휴식**. 보통 하트 후 ENTRY는 95층 평타 14와 강타 68로 HP 38까지 내려간 뒤 R과 Q를 이어 4턴에 끝냈다. 96층은 3턴 동안 맞지 않았다. 나머지 세 경로는 95층 강타 전 2턴, 96층은 1턴에 끝났다. 95층의 자동 회복 후 이미 HP 120인 보통 사례에서는 +160%→+170%와 회복이 실질적인 경쟁 관계가 아니었다.
- **다음 수를 위한 선택**. 97층 보통 하트 후 ENTRY는 약한 선공 6과 중앙의 25를 받았다. 다른 세 경로는 2턴에 끝내 무피격이었다. 98층은 네 경로 모두 2턴 격파라 셋째 턴 강타를 보지 못했다. 99층은 1~2턴, 전부 무피격이었다. 공격 강화를 고르는 95층과 보상 없는 100층을 제외한 정비 여덟 곳씩, 총 32곳에서 회복과 정비가 모두 유효한 경우는 6곳이다. 98층 정비 한 사례의 이득은 재현했지만 자주 선택을 고민하게 되었다는 근거는 부족하다.
- **최종 결전**. 쉬움은 두 턴에 끝나 강타 보호는 데이터 계약으로만 확인했다. 보통 PUZZLE은 둘째 턴에 Q와 광역으로 결속추를 제거하고 근성으로 최종체 HP 1을 남겼다. L자 경감으로 76→57을 받았다. 어려움 TACTICAL은 W의 긴멎음으로 왼쪽만 지연해 오른쪽 40을 받고 HP 54로 살아남았다. 그다음 두 경로 모두 R을 써서 마쳤다. 정책이 표적·스킬·편성을 함께 바꾸므로 같은 보드의 한 변수 실험과 구별한다.
- **통합 검수로 남긴 것**. 69·79층 강타 미조우, 고점에서의 한 턴 통과, 95·98층의 짧은 준비, 공격 +170%와 무효 역전, 정비 양자택일 6/32→3/32→6/32→6/32의 원인을 전 구역에서 다시 봐야 한다. 쉬움의 실제 입문 공격감과 회복 여유, 보통 후반 전략의 필요성, 어려움의 조합 숙련은 아직 평가하지 않았다. 하위 난이도를 간신히 마친 사람이 다음 난이도에서 느끼는 익숙함 5~7할은 [학습 목표](../09-dungeon-100-floor-design.md#퍼즐과-전략은-어떻게-다음-난이도로-이어지는가)다. 층 수·승률로 환산하지 않는다.

## 실제 화면과 입력

M3 Max, 헤드리스 Chrome의 새 프로필, 앱 소리 OFF와 `--mute-audio`, 1280×720 DPR 1, 디버그 OFF. 시스템 볼륨은 유지했다. 코어가 위 하트 경로로 쓴 91층 저장을 넣고 [이어하기](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/9f177c5d401ad41890ec3689800a22f7255caa6a/manual/images/resume.webp)를 클릭했다. **브라우저는 91층부터** 마우스·키보드 입력을 재생했다. [92층 세 문지기](../../manual/images/sentinels.webp), 93층 목 전환, 94층 합법 경로, 95층 HP 38·마지막 강화, 97층 장벽, [98층 회복과 정비](../../screenshots/slice-p9e-01-service.webp), [100층 정찰](../../screenshots/slice-p9e-02-scout.webp)을 거쳤다.

[오른쪽 표적](../../manual/images/summit.webp) → [장벽 해제와 강타 104](../../manual/images/zenith-charge.webp) → [HP 14와 공세 3턴](../../manual/images/counter.webp) → [결속추 격파, 남은 암 적](../../manual/images/unfolded.webp) → [결전 5턴과 누적 318턴](../../screenshots/slice-p9e-03-victory.png). 저장 키가 비었고 새로고침 뒤 이어하기가 사라졌다. [새 캠페인 설정](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/9f177c5d401ad41890ec3689800a22f7255caa6a/manual/images/settings.webp)과 [쉬움 첫 판](../../manual/images/first-move.webp)도 같은 조건으로 촬영했다. 다른 난이도·시드·보드·해상도에서의 UI, 성능·메모리, 실제 사람의 전 구간 플레이와 배포는 이번 확인 범위 밖이다.

## 제작 출처와 재현

[원경과 중경](../../tools/blender/origin_spire/plates.py), [모델과 동작](../../tools/blender/origin_spire/instruments.py)은 이 프로젝트에서 직접 만든 Blender 원본이다. 상용 자산과 음악은 사용하지 않았다. 관문의 어두운 실내에서 탑 사이로 열린 [일출](../../public/assets/origin/dawn.webp)로 바꿨다. 초기 원형의 지붕 모양이 반복돼 가까운 탑은 양 갈래 버팀날과 깊은 홈으로 실루엣을 갈랐다. 같은 카메라에서 [테라스](../../public/assets/origin/terrace.webp)를 투명하게 분리했다. 빛 변화는 원경에만 준다.

[전령](../../public/assets/models/enemy_origin_pinion.glb)은 뒤로 뻗은 얇은 날, [결속추](../../public/assets/models/enemy_origin_plumb.glb)는 무게추를 감싼 두 껍질, [문](../../public/assets/models/enemy_origin_portal.glb)은 빈 공간이 남는 두 기둥, [최종체](../../public/assets/models/enemy_origin_zenith.glb)는 중심축과 부채꼴 날을 갖는다. 회랑의 가공 도구·카메라·부유 그림자·여덟 동작의 재생 규약을 공유했다. [페이즈 관절](../../src/adapters/three25d/stoneKeeper.ts)은 충전과 공세를 재생하는 관절의 부모로 두었다. 네 기체를 열 층에서 돌려 쓴다. 특히 굴절추와 결속추는 같은 형상이고 공세와 속성 전환은 자세만으로 구별하기 어렵다. 정확한 장벽 상태와 강타 시점은 카드도 읽어야 한다. 전체 경로를 촬영한 뒤 97층의 ‘흡수 무효’에서 마지막 글자만 다음 줄에 남는 문제를 고쳤다. 적 셋의 방어 안내를 단어 단위로 감싸고, 같은 1280×720 조건에서 해당 전투 상태를 받은 [카드](../../src/adapters/svelte/components/EncounterCards.svelte)만 실제 폭 519.2px로 다시 확인했다.

Blender 5.3.1과 `cwebp`를 썼다. `out`은 새 빈 작업 폴더로 지정한다.

```sh
blender --background --factory-startup -noaudio --python-exit-code 1 --python tools/blender/build_origin_spire.py -- "$out" --only plates
blender --background --factory-startup -noaudio --python-exit-code 1 --python tools/blender/build_origin_spire.py -- "$out" --only models
mkdir -p public/assets/origin
for image in dawn terrace; do
  cwebp -quiet -q 87 -m 6 -alpha_q 96 "$out/plates/$image.png" -o "public/assets/origin/$image.webp"
done
pnpm run assets:compress --in "$out/raw" --out public/assets/models
```

## 확인 방법

아래 계약은 [90층 이후의 정산과 보상](../../tests/origin-spire.test.ts), 역대 저장, 90층의 기존 두 갈래와 경계 이동을 함께 고른다. 이번 확인에서는 정비 갈래를 추가하기 전 46건을 실행하고 그 갈래 1건을 따로 실행했다. 타입 검사와 매뉴얼 빌드도 확인했다.

```sh
pnpm test tests/origin-spire.test.ts tests/campaign-checkpoint.test.ts tests/wave-gate.test.ts tests/campaign-audit.test.ts -t 'P9e|continues the published|advances fd17f7a|reads .* unchanged|preserves failed historical|resumes the settled|matches the manual|P9d only moves|P9d 90F'
pnpm run typecheck
node manual/build.mjs
```

네 경로의 표를 다시 만들 때는 아래처럼 [캠페인 코어](../../src/sim/campaign/campaign.ts)와 실제 90층 입력을 쓴다. 기본 보통 ENTRY의 실패는 위 계약에서 별도로 확인한다. 저장은 읽기만 한다.

```sh
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runnerImport } from 'vite'

const load = async file => (await runnerImport(resolve(file))).module
const { beginRun, playFloor } = await load('src/sim/campaign/campaign.ts')
const { decodeCheckpoint } = await load('src/config/campaign-checkpoint.ts')
const { crossWave } = await load('tests/replay-summit.ts')
const saved = decodeCheckpoint(readFileSync('tests/fixtures/81f-v0.30.0.json', 'utf8').trimEnd())
if (saved.kind !== 'ready') throw Error('81F')

for (const [level, policy] of [
  ['easy', 'ENTRY'], ['normal', 'ENTRY'], ['normal', 'PUZZLE'], ['hard', 'TACTICAL']
]) {
  const { run, state } = beginRun(level, 4242)
  const heart = level === 'normal' && policy === 'ENTRY'
  let s = heart ? saved.state : state
  const floors = [], choices = []
  while (s.phase === 'SCOUT') {
    if (heart && s.floorIndex === 89) {
      s = crossWave(s, run).next
      continue
    }
    const { record, settled, next } = playFloor(s, run, policy)
    if (record.floor > 90) {
      floors.push(record)
      if (settled.pendingBonusOptions.some(x => x.id === 'service')) choices.push(record.floor)
    }
    s = next
    if (record.outcome !== 'CLEAR') break
  }
  const turns = floors.flatMap(f => f.turns)
  const short = turns.filter(t => t.direct.length >= 1 && t.direct.length <= 2)
  const low = short.filter(t => t.attackMatches && !t.skyfall)
  const sum = field => turns.reduce((n, t) => n + t[field], 0)
  console.log(level, policy, s.phase, s.playerHp, s.totalTurnsPlayed,
    floors.map(f => f.turns.length), sum('lost'), sum('heal'),
    floors.reduce((n, f) => n + f.floorHeal, 0), short.length, turns.length,
    low.filter(t => t.damage > 0).length, low.length, choices, sum('skyfall'))
}
JS
```
