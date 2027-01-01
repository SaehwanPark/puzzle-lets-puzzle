# P8a · 천칭 첨탑과 구역 경계

2027-01-01 · v0.24.0 · [#42 검수 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/42#issuecomment-8283745196) · [층 데이터](../../src/config/balance-spire.ts) · [전투와 보상 기준](../09-dungeon-100-floor-design.md) · [미술 기준](../10-enemy-art-direction.md)

**[당시 v0.24.0]** 이 문서의 전투·저장·재현 절차는 [30층 종료 시점](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/fd17f7a1c072d06f367bb254c84300351e67f1ad)의 기록이다. 다음 버전은 [수맥 보고서](2027-01-01-p8b-quiet-waterway.md)를 참조한다. 당시 기본 캠페인은 30층 진화로 끝났다. 21~30층에는 두 편대, 근성·강타, 휴식과 빛에서 암으로 바뀌는 보스를 넣었다. 31~100층은 계획이다. 수치와 난이도는 잠정이다.

## 이전 기록과 한 번의 정산

[배포본 b9b60f2](https://github.com/SaehwanPark/puzzle-lets-puzzle/commit/b9b60f2081b00e7aac6ac8fdfc353e2aff04518e)에서 코드 변경 전 쉬움 4242를 `PUZZLE` 입력으로 진행했다. 11턴에 10층 너울 A 진화를 확정한 직후, 기존 브라우저 저장 어댑터에 메모리 저장소를 연결해 [원문](../../tests/fixtures/11f-v0.23.0.json)을 확보했다. [93126fd](https://github.com/SaehwanPark/puzzle-lets-puzzle/commit/93126fd)에서 원문을 먼저 보존했다. 본문 체크섬은 3879539987이다.

- [저장 검증](../../src/config/campaign-checkpoint.ts)은 v0.23.0 → v0.24.0만 예외로 허용한다. 당시 전체 게임 설정과 20층 경로의 구성값은 쉬움 1500470170, 보통 4711174, 어려움 1264968515다. 현재 자료로 세 값을 재현했다. 현재 쉬움 30층은 1042602237로 달라졌다. 첫 두 구역에서 20층 종료 표시만 과거와 맞춘 뒤 정의 전체를 대조한다. 과거 경로의 경계·층 ID·규칙·정찰 상태와 본문 체크섬 검증도 거친다. 우발적 손상 검사용이며 임의 변조를 막지 않는다.
- [원문 이전 계약](../../tests/campaign-checkpoint.test.ts)에서 제목 조회·재개·11층 미리보기·첫 입력과 20층 진화 직전까지 원문 쓰기 0회. 20층 볕담 A 확정 → 21층 정찰에서 한 번 교체했다. 중복 확정은 무시했다. 복원한 HP·로스터·편성·벤치·진화·대기·강화·난수·첫 보드와 `5→4→10→16` 공격 후 영입 후보·이벤트가 연속 진행과 일치했다. 훼손·지원하지 않는 버전은 이어하기를 거부하고 원문을 남겼다.
- [어려움 4242의 기존 입력](../../tests/gallery-campaign.test.ts) 54턴째에 쌍보스를 격파한 전투 HP는 **25/120**. 같은 전투를 이전 종결 규칙으로 정산하면 회복 0, 마지막 진화 후 25다. 현재 20층은 중간 층이라 +30을 한 번 받고 **55**가 됐다. 세 번째 진화 이벤트 한 번, 승리 이벤트 0회. 21층 복원 후에도 55였고 첫 행동이 같았다. 30층의 중복 확정은 승리 한 번, 31층 저장은 없다.

## 두 시드의 실제 런 입력

노을 리더, 5×6, 15초, 낙차 ON. [기존 입력 정책](../../src/sim/campaign/moves.ts)을 1층부터 실제 런 리듀서에 넣었다. 입문은 한 방향 최대 세 칸, 퍼즐·공략은 최대 여덟 칸을 옮긴다. 한 칸마다 1초 또는 0.75초를 주고 입력 실수는 없으며 남은 시간 보너스가 유리하다. 초암흑 드롭도 교환하지만 가린 색은 이동 점수에 넣지 않는다. 실제 매치·낙차와 사후 집계는 코어 결과다. 공략만 공개된 적에 맞춰 W 교체와 표적·카운터를 쓴다. 기본 정책은 성장 때 공격을, 정비 두 선택이 모두 유효할 때 회복을 택한다.

각 칸은 **턴 수 / 실제 피격 HP 합**이다. 회복이 있으면 한 층의 손실 합이 120을 넘을 수 있다. 끝 HP와 총 턴은 런 전체 기준이다.

| 난이도·정책·시드 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 결과 · HP · 총 턴 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 쉬움 입문 4242 | 2/0 | 1/0 | 2/0 | 1/0 | 2/8 | 1/0 | 3/0 | 1/0 | 2/0 | 4/9 | 승 · 111 · 65 |
| 쉬움 입문 2027 | 1/0 | 1/0 | 3/0 | 1/0 | 2/8 | 3/0 | 2/0 | 1/0 | 2/0 | 2/9 | 승 · 111 · 65 |
| 보통 퍼즐 4242 | 2/0 | 2/0 | 2/0 | 1/0 | 5/74 | 1/0 | 3/0 | 3/13 | 2/0 | 4/94 | 승 · 62 · 63 |
| 보통 퍼즐 2027 | 1/0 | 3/13 | 1/0 | 1/0 | 2/16 | 1/0 | 2/0 | 2/0 | 2/0 | 4/94 | 승 · 80 · 56 |
| 보통 공략 4242 | 2/0 | 1/0 | 2/0 | 1/0 | 7/48 | 1/0 | 2/0 | 1/0 | 2/0 | 4/18 | 승 · 120 · 61 |
| 보통 공략 2027 | 1/0 | 1/0 | 1/0 | 1/0 | 3/16 | 1/0 | 2/0 | 1/0 | 2/0 | 6/60 | 승 · 96 · 55 |
| 어려움 퍼즐 4242 | 2/0 | 3/18 | 3/0 | 3/19 | 7/135 | 1/0 | 3/0 | 4/19 | 7/72 | 3/102 | 30층 패 · 0 · 81 |
| 어려움 퍼즐 2027 | – | – | – | – | – | – | – | – | – | – | 20층 패 · 0 · 46 |
| 어려움 공략 4242 | 2/0 | 1/0 | 3/0 | 3/19 | 8/88 | 1/0 | 3/0 | 1/0 | 5/48 | 9/95 | 승 · 106 · 85 |
| 어려움 공략 2027 | 2/0 | 3/18 | 1/0 | 1/0 | 3/20 | 1/0 | 2/0 | 1/0 | 4/24 | 10/95 | 승 · 97 · 76 |

- 쉬움 입문은 첨탑 37턴 중 낙차 없이 1~2개를 직접 맞추고 공격색을 포함한 28턴 모두 리더가 발동했고 실제 피해가 양수였다. 입문자의 조작 실수·판독·형태 고점과 사람의 성공률은 알 수 없다.
- 보통은 두 퍼즐 경로가 모두 이겼다. 30층 공략은 받은 피해를 줄였으나 2027에서는 오히려 두 턴 더 썼다. 어려움 퍼즐 2027은 20층에서 탈락해 첨탑 관측에서 제외했다. 첨탑 9개 경로에서 30회 연쇄 상한과 잔여 매치는 관측하지 못했다.

## 같은 판에서 달라지는 선택

아래는 왼쪽 위 0부터 행 우선 0~29번 칸이다. 달리 적지 않으면 4242를 썼다. [집중 계약](../../tests/balance-spire.test.ts)은 실제 관측한 출전 4기·진화·강화·HP·대기를 분리해 재현한다. 별도 대조에서는 두 스킬을 함께 누르기도 했다.

- **22·23층** — 어려움 22층 같은 표적과 `10→11→17→23→22→28→27→26→20`에서 E 없이 불 흡수를 받아 적 HP 653이 남고 E를 쓰면 8,100을 깎아 끝났다. 23층 첫 `21→15→14→8→7`에서 새벽을 먼저 치면 두 적의 HP가 0·5,517, 저녁을 먼저 치면 4,450·939였다.
- **24층 정화와 25층 진입** — 보통에서 Q와 `15→16→10→16→17→16→22→28`로 불 십자를 만들었다. 가려진 두 개 중 남은 한 개의 초암흑을 3턴 줄였다. 어려움 퍼즐의 24층 승리 HP 101에서 회복은 120·Q 대기 2, 정비는 101·Q 대기 1이다. 같은 다음 세 이동에서 무대처 시 전자는 25층 강타 104 뒤 HP 14, 후자는 0이었다. 정비 쪽에서 둘째 턴 Q, 셋째 턴 R을 쓰면 HP 42·적 HP 10,511로 공세 창에 들어간다. R만 쓴 대조에서는 HP 42·적 HP 12,114였다. 어려움 공략 2027은 25층 둘째 턴 근성으로 적 HP 1이 남아 다음 턴에 끝냈다.
- **성장과 휴식** — 25층의 단 한 번뿐인 강화로 +90%에서 +100%가 됐다. 어려움 퍼즐은 전투 HP 63에 층간 30을 받아 93이었다. 응급 복구 선택 시 120·+90%다. 강화 선택 후 26층에서 한 턴에 매치 회복 18, 층간 회복 9로 120이 됐다. 영입 후보는 21·23·26·28층에서 3·3·2·1명이었다. 28층에 16기를 채웠으므로 후보가 없는 경우는 [포화 대체 계약](../../tests/campaign-growth.test.ts)에서만 확인했다.
- **27~29층** — 어려움 27층은 빛이 첫 턴 잠금, 암이 둘째 턴 초암흑 두 칸을 남겼다. 28층 퍼즐은 무효로 막힌 타격이 있어 4턴이 걸렸다. 공략은 먹돌 W의 3×3 관통으로 한 턴에 끝내고 29층에 먹돌을 쉬게 해 대기가 3에서 0으로 줄었다. 29층 룰렛 두 칸은 2턴 후 사라졌다. 넷째 턴 적 HP 4,729에서 3콤보 이하 흡수가 켜졌다. 다음 턴 퍼즐은 불 한 묶음으로 적을 1,863 회복시켜 7턴, 공략은 E와 다른 경로로 5턴에 끝났다. 두 정책은 조작과 편성도 달라서 차이 전체를 스킬 효과로 볼 수 없다.

### 보스의 차지와 전환

보통과 어려움에서 Q를 쓰고 `12→18→19→13→7→8→2→3→9`, 이어서 `1→7→8`을 옮겼다. 셋째 턴에 같은 `1→7→13`을 넣었다. HP 기준은 행동과 반격을 모두 마친 뒤다.

| 조건 | 셋째 턴 | 적 HP | 내 HP | 결과 |
| --- | --- | --- | --- | --- |
| 보통 · 암으로 전환, 적 5,185 | Q | 6,978 | 26 | 불 흡수, 강타 76 |
| 같은 상태 | Q와 E | 3,392 | 26 | 흡수 무효, 강타 76 |
| 같은 상태 | R | 5,185 | 78 | 회복 후 120, 강타 42 |
| 어려움 · 전환 전, 적 17,235 | Q | 15,502 | 0 | 공격은 성공했지만 HP 81에 강타 112 |
| 같은 상태 | R | 17,235 | 55 | 회복 후 117, 강타 62 |

어려움 R 경로는 출전 교체 없이 공세 창에 `12→18→24`를 옮겨 적 HP를 15,037로 낮췄다. 5턴에 암 전환과 불 흡수 2턴, 6턴 E, 7턴 R, 8턴 Q로 마쳤다. HP 53, 마지막 진화 중복 입력에도 승리 한 번이다. 이 한 사례에서 영입 카운터를 쓰지 않고도 이겼다. 흡수와 강타가 겹칠 때 스킬 의존도, 사용자가 전환을 읽을 시간, 무강화·다른 리더·진화별 체감은 미확인이다.

## 실제 화면과 범위

- Chrome과 앱을 음소거하고 디버그 없이 **1280×720, DPR 1** 한 설정에서 진행했다. 기본 메뉴의 쉬움 5×6으로 [첫 이동](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/first-move.webp) `7→8`, [밀물 영입 전 비교](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/recruit.webp) 631→42와 [2층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/party.webp)을 확인했다.
- 같은 별도 프로필에서 코어가 만든 쉬움 4242 입문 경로의 21층 정찰을 현재 인코더로 넣고 새로고침했다. [저장된 쉬움·5×6과 새 캠페인의 보통·6×7](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/resume.webp)을 구별하고 이어하기로 출격했다. 21~30층은 실제 마우스와 Q 키 입력을 자동 재생했다. 브라우저와 코어의 조작 시간은 다르다. 1~30층 수동 플레이나 세 난이도의 브라우저 검수는 하지 않았다.
- [전령](../../screenshots/slice-p8a-01-courier.webp), [자매 프리즘의 두 예고](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/targets.webp)와 재조준, 25층 강화 한 번, 26·28층 후보 수를 확인했다. [보스 첫 턴](../../screenshots/slice-p8a-02-light.webp)에서 세 번 이동해 [4턴째 암 전환과 강타 예고](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/balance.webp)를 확인했다. 실제로는 `9→15`로 강타 전에 격파했다. 마지막 진화 확정 직전까지 21층 원문이 남았고 [완료 화면](../../screenshots/slice-p8a-03-victory.png)은 누적 65턴, HP 111, 영입 포함 16기·진화 4기다. 진행 키는 사라지고 환경설정은 남았다. 실제 강타 피격·흡수 대조는 코어 결과다.
- 전령 날개 끝은 중경 사선과 가깝고 두 자매는 같은 형상이다. 속성 코어와 카드로 구분한다. 24층 회전체와 25·27·29층 수문은 기존 모델이다. 별도 캐릭터·음악 추가, 다른 해상도·성능·메모리 검증은 하지 않았다. 로컬 개발 서버에서 브라우저의 기본 `favicon.ico` 요청은 404였다. 전투용 모델·배경 요청 실패는 없었다.

## 제작 출처와 재현

Blender 5.3.1에서 [두 기체](../../tools/blender/balance_spire/instruments.py)와 [첨탑 원경·테라스 중경](../../tools/blender/balance_spire/plates.py)을 직접 설계했다. 프로젝트의 소재·경첩·축과 컷 생성 함수를 재사용했다. 외부 이미지, 다른 게임의 디자인·모델·음악을 가져오지 않았다. 전령은 코어를 받치는 두 겹의 날개, 보스는 눈금이 새겨진 양팔과 명암이 다른 두 추로 구별했다. 전령 5개·보스 8개 클립을 내보냈다. [렌더러](../../src/adapters/three25d/stoneKeeper.ts)에서 축과 추는 실시간 전환, 가림판은 공격 단계에 맞춘다.

```sh
OUT=$(mktemp -d "$PWD/node_modules/.p8a.XXXXXXXX")
for PART in models plates
do
  blender --background --factory-startup -noaudio --python-exit-code 1 \
    --python tools/blender/build_balance_spire.py -- "$OUT" --only "$PART"
done
pnpm run assets:compress --in "$OUT/raw" --out public/assets/models
for PLATE in dusk meridian
do
  cwebp -quiet -q 87 -alpha_q 96 -m 5 "$OUT/plates/$PLATE.png" -o "public/assets/spire/$PLATE.webp"
done
```

## 집중 검수와 재현

검증한 서로 다른 계약은 11건이다. 전체 테스트나 54런 묶음을 실행하지 않았다. 아래 세 명령에서 선택한 사례로 재현한다.

```sh
pnpm test tests/campaign-checkpoint.test.ts tests/gallery-campaign.test.ts -t 'b9b60f2|historical checks|P8a hard|never saves'
pnpm test tests/balance-spire.test.ts tests/campaign-audit.test.ts tests/campaign-growth.test.ts -t '24F|30F|moves only|manual opener|finishes after recruiting'
pnpm test tests/slice6a.contract.test.ts -t '15F boss preview'
```

[기본 진단](../development.md#시뮬레이션-결과-읽기)의 한 경로만 보려면 아래 세 인수를 위 표의 난이도(`easy`·`normal`·`hard`), 시드, 정책(`ENTRY`·`PUZZLE`·`TACTICAL`)으로 바꾼다. `--pressure`와 `--growth`는 과거 20층 비교용이다.

```sh
node --input-type=module <<'JS'
import { resolve } from 'node:path'
import { runnerImport } from 'vite'
const { module: sim } = await runnerImport(resolve('src/sim/campaign/campaign.ts'))
const run = sim.auditRun('hard', 4242, 'PUZZLE')
console.log(run.outcome, run.floors.at(-1).floor)
for (const f of run.floors.slice(20)) {
  console.log(f.floor, f.turns.length, f.turns.reduce((sum, t) => sum + t.lost, 0), f.hpOut, f.pick)
}
JS
```
