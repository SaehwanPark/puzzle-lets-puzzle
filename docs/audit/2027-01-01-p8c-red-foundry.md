# 적열 제련실에서 한 번 더 생각할 때 얻는 것

2027-01-01 · v0.26.0 · [#42 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/42#issuecomment-8285380202) · [PR #69](https://github.com/SaehwanPark/puzzle-lets-puzzle/pull/69) · [09 §5의 층별 학습 목표](../09-dungeon-100-floor-design.md#5-100층-전수-배치-초안) · [전투 데이터](../../src/config/red-foundry.ts)

**판정** 40층 이후 저장과 50층 마지막 진화까지 이어진다. 보통에서 46층 정비로 47층의 큰 평타를 막았고, 50층에서는 같은 경로에 부유를 더해 제련핵 피해를 2,486 늘렸다. 정비 두 선택이 동시에 유효했던 경우는 40건 중 4건이다. 손실 없이 제련실을 끝낸 쉬움 사례와 강타 전에 끝난 어려움 쌍보스 사례도 있다. 공략의 필요성과 사람의 숙련도 전이는 미확인이다. 51~100층은 계획이다.

## 같은 판의 경로가 만든 차이

[실제 런 입력](../../src/sim/campaign/campaign.ts)으로 도달한 정찰에서 분기했다. 기본은 보통 4242 입문, 노을 리더와 출전 네 기 모두 A 진화, 5행 6열, 15초, 낙차 ON이다. 왼쪽 위 0부터 행 순으로 29까지 센다. 한 칸 이동 후 750ms씩 진행하고 놓는다. 표에는 경로 또는 시간이 바뀌었을 때의 결과를 적었다. [고정 입력 계약](../../tests/red-foundry.test.ts)은 출전 네 기·강화·관련 대기만 재구성해 42·46→47·49·50층을 검증한다. 42층과 49~50층 첫 세 턴의 계약은 빠른 입력(칸당 120ms)으로 같은 결과를 확인했다. 적 피해는 HP가 실제 줄어든 양이다.

| 층 | 바꾼 입력 | 변화와 비용 |
| --- | --- | --- |
| [41](../../screenshots/slice-p8c-01-ladle.webp) | Q 후 3→9→15 또는 21→15→9→3 | 불 셋 한 묶음은 4,022 피해, HP 428이 남는다. 한 칸 더 움직여 빛 셋과 불 넷을 맞추면 4,450으로 격파하고 초과 6,774는 사라진다. 둘 다 낙차 0. |
| 41 | 같은 판에서 Q 후 14→13→12→13→14→15→16→17, 칸당 390ms | 일곱 번 움직여 가로 한 줄을 만들었다. 불 여섯 한 묶음, 낙차 0, 리더 ×3, 격파 후 초과 4,348. 긴 경로에만 처치 보상이 있지는 않다. |
| 42 | 보통 퍼즐 4242의 Q 준비 판. 왼쪽을 고르고 Q 11→10→9에서 놓거나 8까지 한 칸 연장 | 불 셋 집중은 왼쪽만 잡아 오른쪽 HP 3,150. 불 다섯 광역은 오른쪽 HP 1,140. 같은 판 Q 29→23→17→11은 불 넷 직선으로 둘 다 잡았다. 세 경우 모두 직접 한 묶음, 낙차 0. |
| 43 | 14→20→26으로 물 셋을 맞춘 뒤 Q. 13→14→15→16 또는 8→9→10→11, 칸당 500ms | 잠긴 드롭이 14로 옮겨 왔다. 첫 길은 칠이 끊겨 무매치, 둘째 길은 불 셋으로 2,011 피해. 낙차 0. |
| 48 | 43층에서 처음 잠겼던 두 칸이 이번엔 룰렛이다. 2→8 뒤 2,000ms 또는 2,500ms에 놓기 | 주기 1,200ms 경계 전후다. 물 셋만 맞으면 1,684 피해, 물 셋과 빛 셋에 하트 셋 낙차까지 나오면 5,177 피해다. 후자의 총피해에는 낙차가 섞였다. |

### 45층에서 버티고 46층에서 무엇을 준비할까

- 보통 입문은 45층 3턴째 강타 73을 맞아 HP 47이 남았다. 4턴째 R을 쓰고 하트 회복 18과 층간 회복 30으로 HP 95, 공격 강화 +110%→+120%를 택했다. 제련실에서 공격 강화는 여기 한 번이다. 회복을 택하면 이 기회는 지나간다.
- 어려움 공략 4242는 44층 먹돌의 3×3 관통을 쓴 뒤 45층 W 자리에 멎음을 넣었다. 29→28→22→16→15→14→20→19→13, Q 17→16→15→21→27 후 HP 99다. 3턴째 3→9→15→16→22에서 스킬을 쓰지 않거나 W로 지연하면 불 셋·물 셋과 낙차 목 셋으로 모두 6,545 피해, 적 HP 4,966이다. 그대로는 강타 101에 패배한다. W를 쓰면 HP 99에 지연 1턴이 남고 5턴째 이겼다. 대신 R을 쓰면 하트 넷·물·불에 낙차 두 묶음으로 먼저 격파해 HP 120이다. R은 보드도 바꾸므로 이 차이 전부를 경감 효과로 돌릴 수 없다.
- 보통 입문의 46층은 HP 95, Q 대기 1, R 대기 3에서 시작한다. 칸당 1초로 21→20→19→18에서 하트로 18을 채우고 Q 11→17→23으로 격파했다. 35층처럼 25%를 먼저 주면 HP 120이 되어 정비만 남는다. 여기서는 쉬운 전투 뒤 25%를 **선택**으로 남겼다. [실제 선택 화면](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/service.webp)은 HP 113→120과 Q·R 대기 2→1이다.

[47층 첫 판](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/targets.webp)에서 모두 5→4, 그다음 Q를 누르고 0→1→2→3으로 움직인다. 낙차는 없다. 첫 두 행은 **정비 여부만**, 아래 두 행은 **표적만** 다르다.

| 46층 선택 | 47층 표적 | 첫 턴의 피해 | 둘째 턴 종료 시 적 HP 왼쪽·오른쪽 | 내 HP |
| --- | --- | ---: | --- | ---: |
| 회복 | 오른쪽 | 4,214 | 3,700 · 936 | 120−11−22 = 87 |
| 정비 | 오른쪽 | 4,214 | 3,324 · 0 | 113−11 = 102 |
| 정비 | 왼쪽 | 0 | 1,593 · 5,150 | 113−11−22 = 80 |

회복을 고르면 둘째 턴에도 Q 대기 1이라 같은 길이 무매치가 된다. 정비하고 오른쪽을 고르면 붓질로 화력체를 잡아 피해 22를 막는다. 왼쪽은 첫 턴에만 불을 흡수한다. 회복을 고른 자동 경로는 왼쪽을 치고 다음 턴에 **다른 길** 11→10으로 물과 낙차 세 묶음을 맞춰 둘 다 잡았다. 정비가 항상 이긴다고 해석할 수 없다.

### 49층의 첫 턴과 50층의 공세 창

보통 49층은 28→22→16→10으로 불·암 두 묶음을 만들면 첫 턴 흡수를 넘긴다. 이후에는 흡수 없이 차지한다. 평타를 맞고도 둘째 턴에 격파한 경우 강타는 오지 않는다. 50층은 새 흡수나 보드 방해를 덧붙이지 않았다.

1. 50층 왼쪽 표적, 10→9→8 뒤 2→3. [둘째 턴의 장벽](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/foundry.webp)은 제련핵 방어 +195에 남은 1턴, 이후 만료된다. 두 적의 3턴째 강타는 12+75다. HP 103에서 스킬 없이 20→21을 입력하면 무매치로 16이 남는다. R을 먼저 쓰면 하트 셋과 낙차 빛 셋, 상한까지 17을 채우고 7+41을 받아 72가 남는다. 두 경우 모두 공세 창은 2턴이다.
2. R을 쓴 [넷째 턴](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/opening.webp)에서 오른쪽 제련핵을 고르고 Q. 7→6→7→8→9→15→21→27→28→29, 칸당 350ms다. **9에서 Space를 누르고 27에서 떼는 동작만** 바꿨다. 두 입력 모두 같은 아홉 번의 이동, 낙차 0, 리더 보너스 콤보 0이다.

| 이동 | 직접 맞춘 불 | 붉은노을 공격 | 합산 순피해 | 보호기·제련핵 HP |
| --- | --- | ---: | ---: | --- |
| 계속 칠하기 | 10개 한 묶음 | ×3 | 6,135 | 0 · 8,954 |
| [부유로 분리](../../screenshots/slice-p8c-02-split.webp) | 5개와 3개 | ×4.2 | 8,621 | 0 · 6,468 |

가로 한 줄은 쉽게 강한 공격을 만드는 연습이다. 부유는 수맥에서 독을 건너던 동작으로, 여기서는 불을 덜 칠해도 더 큰 두 번째 타격을 만드는 수단이 됐다. 이 판에서 쓴 모양·편성·정비를 진행 조건으로 넣지 않았다.

## 다섯 경로에서 얼마나 자주 기회가 왔나

노을 시작, 5×6·15초·낙차 ON·음소거. [ENTRY](../../src/sim/campaign/moves.ts)는 열마다 출발점 하나에 직선 세 걸음까지, 칸당 1초, 두 묶음까지만 점수를 준다. PUZZLE은 직교 이동 여덟 걸음까지 상위 여섯 경로를 잇고 칸당 0.75초를 쓴다. 둘 다 공급과 방어를 안다. TACTICAL은 여기에 [표적 변경과 카운터 교체·지연](../../src/sim/campaign/choices.ts)을 더한다. 세 정책 모두 턴당 스킬 하나, 공격 강화 우선, 회복과 정비가 동시에 유효하면 회복을 택한다.

표는 **턴 / 피격 횟수 / 적에게 잃은 HP / 매치 회복 / 층간 회복 / 스킬 사용 턴** 순이다. HP는 상한을 적용했다. 40층 회복은 앞 구간에 넣었다. 보통 ENTRY는 아래의 실제 31층 기록에서 재개해 이전 30층 집계와 이었다. 나머지는 1층부터 진행했다. 다섯 경로 모두 마지막 진화까지 완료했다.

| 난이도·정책·시드 | 1~40층 | 41~50층 | 41층부터 한 층당 턴 수 |
| --- | --- | --- | --- |
| 쉬움 ENTRY 4242 | 84 / 12 / 77 / 7 / 70 / 21 | 13 / 0 / 0 / 0 / 0 / 4 | 1 2 2 1 1 1 2 1 1 1 |
| 보통 ENTRY 4242 | 138 / 44 / 892 / 309 / 554 / 45 | 26 / 8 / 156 / 64 / 108 / 10 | 1 4 4 2 4 2 2 2 2 3 |
| 보통 PUZZLE 4242 | 80 / 14 / 312 / 178 / 134 / 18 | 22 / 5 / 76 / 12 / 51 / 6 | 1 1 2 2 3 1 3 4 2 3 |
| 어려움 TACTICAL 4242 | 108 / 27 / 561 / 355 / 206 / 48 | 25 / 6 / 92 / 75 / 17 / 13 | 1 2 3 1 5 1 2 4 3 3 |
| 어려움 TACTICAL 2027 | 106 / 24 / 621 / 333 / 275 / 43 | 23 / 7 / 109 / 39 / 81 / 10 | 1 1 3 1 4 1 2 5 3 2 |

- **쉬움에서 보통으로.** 같은 ENTRY 4242에서 [수맥](2027-01-01-p8b-quiet-waterway.md)은 19→30턴, 손실 19→182였다. 제련실은 13→26턴, 손실 0→156이다. 두 난이도에서 제련실의 모든 턴이 직접 1~2묶음이었다. 그중 공격색을 포함하고 낙차 콤보가 없는 턴은 각각 10·16턴, 리더 발동 10·16턴, 실제 피해 양수 10·15턴이다. 보통 47층의 불 흡수로 한 번은 피해가 없었다. Q 대기는 각각 7·15턴, 그중 시작할 때 불이 세 개 미만이었던 턴은 1·3턴이다. 쉬움은 45·50층 모두 한 턴이라 강타 대응을 연습할 기회가 없었다.
- **정비와 성장.** 다섯 경로 모두 16기로 진입했고 45층 강화로 공격 보너스가 +110%에서 +120%가 됐다. 46층은 1~2턴 무피격이었다. 회복과 스킬 단축이 동시에 남은 곳은 보통 ENTRY 41·46층과 어려움 TACTICAL 2027의 41·49층뿐이다. 수맥 3/72와 제련실 4/40은 대상과 난이도가 다르다. 일부러 피격을 늘리지 않았고, 두 선택을 자주 고민하게 하는 문제는 남았다.
- **어려움의 한계.** 제련실 109턴 중 시작 시 강타가 예정된 턴은 10번, 실제 맞은 턴은 보통 ENTRY 45층 한 번이었다. 어려움 2027은 50층 둘째 턴 하트와 불 직선에 낙차 네 묶음이 더해져 28,146 피해로 끝났다. 4242는 셋째 턴 R과 직접 네 묶음에 낙차 하나로 강타를 끊었다. 보호기 우선과 차지 대처가 모두 유용하지만 두 경로만으로 전략을 필수라 볼 수 없다. 자동 경로의 전투 사이 변수가 많아 정비·표적·스킬 효과는 위의 고정 입력으로 따로 살폈다.
- **검수 한계.** [정산 후 집계](../../src/sim/campaign/observe.ts)에서 제련실의 30연쇄 도달과 잔여 매치는 0건이며 모두 클린 피니시 +15%다. 자동 정책은 입력 실수나 망설임, 회전·부유·대각선 계획을 표현하지 않는다. 하위 난이도를 간신히 통과하는 정책도 확보하지 못했다. [이전 검수](2027-01-01-p8b-quiet-waterway.md)에서 어려움 PUZZLE은 2027·4242 각각 20·30층에서 막혔다. 이번에는 후반을 보기 위해 도달 가능한 경로를 골랐다. [기술 전이 5~7할](../09-dungeon-100-floor-design.md#퍼즐과-전략은-어떻게-다음-난이도로-이어지는가)은 체감 목표다. 100층 구성 뒤 같은 사람의 조작·타이밍·편성 지식을 유지해 다시 확인해야 한다.

<details>
<summary>저장소 루트에서 위 표만 재현하기</summary>

아래는 기존 31층 기록이 없어도 같은 정책으로 표를 재현하도록 첫 층에서 시작한다. 전체 설정 조합을 순회하지 않는다.

```sh
node --input-type=module <<'JS'
import { runnerImport } from 'vite'
import { resolve } from 'node:path'
const { beginRun, playFloor } = (await runnerImport(resolve('src/sim/campaign/campaign.ts'))).module
const cases = [['easy','ENTRY',4242], ['normal','ENTRY',4242], ['normal','PUZZLE',4242],
  ['hard','TACTICAL',4242], ['hard','TACTICAL',2027]]
function totals(rows) {
  const t = rows.flatMap(r => r.turns)
  const sum = field => t.reduce((n,r) => n+r[field],0)
  return [t.length, t.flatMap(r => r.incoming).length, sum('lost'), sum('heal'),
    rows.reduce((n,r) => n+r.floorHeal,0), t.filter(r => r.skill).length].join('/')
}
for (const [level, policy, seed] of cases) {
  let { state, run } = beginRun(level, seed)
  const rows = [], choices = []
  while (state.phase === 'SCOUT') {
    const { record, next, settled } = playFloor(state, run, policy)
    rows.push(record)
    if (record.floor > 40 && settled.pendingBonusOptions.some(o => o.id === 'service'))
      choices.push(record.floor)
    state = next
  }
  const zone = rows.slice(40)
  console.log(level, policy, seed, state.phase, totals(rows.slice(0,40)),
    totals(zone), zone.map(r => r.turns.length).join(' '), choices)
}
JS
```

</details>

## 변경 직전의 실제 저장

[v0.25.0 출시본 25d308e](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/25d308e1293946b9f29258dffb61b95b48307af2)에서 코드·버전을 바꾸기 전에 보통 4242, 노을, 5×6, 15초, 낙차 ON, 음소거로 진행했다. `beginRun('normal', 4242)`에 `playFloor(state, run, 'ENTRY')`의 입력을 적용했다. 빈 메모리 저장소에 `browserCheckpoint(false, …).start` 후 승리와 보상 확정 단계에서 `transition`을 호출했다. 아래 세 파일은 저장소에 쓰인 원문이다. 파일 끝 줄바꿈만 읽을 때 뺀다. saveId는 재실행마다 달라지므로 원문의 check도 달라진다.

| 저장 지점 | 누적 턴 | HP | 보유 | check |
| --- | ---: | ---: | ---: | ---: |
| [11층](../../tests/fixtures/11f-v0.25.0.json) | 37 | 109 | 8 | 3683195609 |
| [21층](../../tests/fixtures/21f-v0.25.0.json) | 67 | 98 | 12 | 2735126303 |
| [31층](../../tests/fixtures/31f-v0.25.0.json) | 108 | 106 | 16 | 2668384240 |

당시 보통 캠페인은 40층 138턴째 HP 61, 진화 5기로 끝났다. 전체 설정과 당시 종료 표시를 포함하는 경로 검사값은 쉬움 3585330066, 보통 3732166462, 어려움 1122149814였다.

## 복원과 마지막 진화

- [호환 검사](../../src/config/campaign-checkpoint.ts)는 v0.26.0에서 허용한 출시본만 읽는다. 당시 규칙과 종료층을 포함한 전체 설정, 출시 검사값, 종료 표시 하나를 뺀 현행 앞부분, 당시 존재한 저장 경계와 정찰 상태, 원문의 검사값을 차례로 대조한다. 손상·미지원 기록은 경고하고 보존한다. 검사값은 우발적 변경을 찾기 위한 것이다.
- [실제 저장 계약](../../tests/campaign-checkpoint.test.ts)에서 v0.23.0의 11층, v0.24.0의 11·21층, v0.25.0의 11·21·31층을 중간 설치 없이 재개했다. 조회와 재개, 다음 보상 확정 전까지 원문을 유지하고 다음 정상 구역 정찰에서 한 번 교체했다. v0.25.0의 11→21과 21→31은 같은 출시본의 다음 저장 원문 상태와 대조했다. 원문 검사값·설정·규칙·기존에 없던 경계를 바꾼 기록은 읽히거나 자동 교체되지 않았다.
- 보통 4242의 **40층 전투 기록**은 구경로와 같았다. 과거 HP 61에서 종료하던 승리가 이제 한 번 30을 더해 91이 된다. 다섯 번째 진화를 확정하면 [41층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/resume.webp)이다. 복원 전후 정찰 전체, 첫 전투 보드·적과 Q 21→15→9→3(한 칸 1초)의 정산 상태·사건이 같았다. 같은 진화 입력을 다시 줘도 사건이 없다.
- 그 기록에서 ENTRY로 계속하면 누적 164턴, HP 107이다. 50층은 층간 회복 없이 여섯 번째 진화를 확정한 뒤 `UNIT_EVOLVED`와 `RUN_WON`이 한 번씩 나온다. 완료한 런의 저장 한 칸만 비우고 51층은 만들지 않는다.

## 브라우저에서 확인한 범위

실제 기본 페이지, Chrome 헤드리스 `--mute-audio`와 게임 소리 OFF, 1280×720 DPR 1, 디버그 OFF. 시스템 볼륨은 건드리지 않았다. 첫 화면의 [설정](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/settings.webp), [쉬움 1층 7→8](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/first-move.webp), [영입 비교](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/recruit.webp)와 [2층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/party.webp)은 매뉴얼 확인용으로 분리했다.

보통 4242는 출시본 31층 원문에서 **코어로 40층을 정산해 얻은 41층 저장**을 전용 프로필에 넣고 시작했다. 제목에서 새 설정은 보통 6×7, 이어하기는 보통 5×6·HP 91이었다. 이어하기부터 마우스·키보드 입력을 자동 재생했다. 1층부터 사람이 완주한 기록은 없다.

- 42층에서 정산 도중 일찍 누른 Q가 적용되지 않아 세 번째 턴에 22를 받았다. 다음 턴 오른쪽을 지정하고 Q로 불 넷을 맞춰 HP 84로 마쳤다. 45층에서는 예고 73대로 HP 120→47, 이후 R로 회복하고 46층에서 정비를 골랐다. 47층은 오른쪽을 잡고 HP 102가 남았다. 48층 2→8 후 약 2.47초에 놓았을 때 적 HP 1,273을 확인했다.
- [50층 장벽과 합산 87](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/foundry.webp), R과 회복 후 [HP 72·공세 창](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/opening.webp), [부유로 분리 후 남은 적](../../screenshots/slice-p8c-02-split.webp)을 확인했다. 다섯째 턴 남아 있던 붓질로 끝내고 서리 A를 확정했다. [종료](../../screenshots/slice-p8c-03-victory.png)는 누적 167턴, HP 72, 16기, 진화 6기, 공격 +120%다. 해당 저장은 지워지고 새 게임의 6×7은 유지됐다.
- 브라우저의 50층은 보통 한 경로만 봤다. 대체 입력·이전 출시본 여섯 저장의 호환성·어려움 대처는 코어에서 확인했다. 다른 해상도·기기, 성능·메모리와 전체 조합, 실제 Pages 배포는 검수 범위에 넣지 않았다.

## 제작 출처와 재현

[제련실 생성기](../../tools/blender/build_red_foundry.py)에서 이 저장소의 회랑 재질·메시와 리그 도구를 재사용했다. [원경·중경 원본](../../tools/blender/red_foundry/plates.py)과 [세 기체 원본](../../tools/blender/red_foundry/instruments.py)은 이 작업에서 직접 작성했다. 외부 모델·상용 화면·텍스처·음악을 사용하지 않았다. 사운드 변경은 없다.

- 원경 용광로와 높은 창, 중경의 철골과 주형 레일을 분리했다. 초기 사선 보의 끝이 허공에 떠 보여 가로 보에 연결했다. [합성](../../src/adapters/three25d/galleryPlates.ts)은 양옆 쇳물 위의 먼 배경만 일렁이게 한다. 위험 표시와 보드 불을 구별하려고 열기는 좁은 호박색으로 제한했다.
- 기울어지는 운반통, 포개지는 내화판, 들어 올리는 압력축을 각각 제작했다. 장벽 방향은 실제 송수신자 ID로 결정한다. 42층은 같은 운반기 두 기라 코어와 카드를 함께 읽어야 한다. 43·48층 회전체와 49층 진자는 기존 자산이고, 44·47층과 45층에는 쌍보스의 두 구조를 먼저 보여 준다.
- 첫 45층 차지 때 압력축 끝이 예고 패널에 가렸다. [한 기일 때의 크기](../../src/adapters/three25d/stoneKeeper.ts)를 0.85로 낮추고 바닥 위치를 유지했다. 수정 뒤에는 보통 45층의 두 입력 14→8→2, 27→28→29 후 상태를 실제 렌더러와 HUD로 따로 그려 축 위 여백을 확인했다. 쌍보스의 크기와 위치는 그대로 두었다. 이 수정 뒤에 41~50층 전체를 반복하지 않았다.

Blender 5.3.1에서 아래 두 작업을 각각 실행했다. `out`은 작업자가 만든 빈 디렉터리의 절대 경로다. [경량 배경](../../public/assets/foundry)과 [압축 GLB](../../public/assets/models)는 저장소에 포함했다.

```sh
for part in plates models; do
  blender --background --factory-startup -noaudio --python-exit-code 1 \
    --python tools/blender/build_red_foundry.py -- "$out" --only "$part"
done
pnpm run assets:compress --in "$out/raw" --out public/assets/models
for layer in stacks tapping; do
  cwebp -quiet -q 87 -alpha_q 96 -m 5 "$out/plates/$layer.png" -o "public/assets/foundry/$layer.webp"
done
```

## 집중 계약

[기본 경로](../../tests/campaign-audit.test.ts), [수맥의 구성](../../tests/quiet-waterway.test.ts), [저장](../../tests/campaign-checkpoint.test.ts), [제련실](../../tests/red-foundry.test.ts)에서 관련 14건을 나눠 확인했다. 아래는 같은 대상을 모아 실행하는 명령이다.

```sh
pnpm test tests/{campaign-checkpoint,campaign-audit,quiet-waterway,red-foundry}.test.ts \
  -t '25d308e|historical checks|fd17f7a|reads |42F focus|46F heal|49F absorb|manual opener|investment and three|leaving a gap'
pnpm run typecheck
node manual/build.mjs
```
