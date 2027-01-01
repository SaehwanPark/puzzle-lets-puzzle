# P3 · 일반 적 2체의 표적과 반격

2027-01-01 · [#37](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/37) · [PR #49](https://github.com/SaehwanPark/puzzle-lets-puzzle/pull/49) · v0.11.0 후보

**[검증 범위]** 기존 단일 적 15층은 유지했다. 별도 선택으로 [1층만 바꾼다](../../src/config/trial-openers.ts). 편대는 같은 보드, 같은 드롭 보충 난수와 한 턴을 공유한다. [규칙과 후속 설계](../09-dungeon-100-floor-design.md) §4.

## 실제 화면에서 재현하기

M3 Max의 로컬 `pnpm run dev`에서 격리된 Chrome을 `--mute-audio`로 실행하고 앱 **소리 OFF**를 확인했다. 1280×720, 쉬움, 5행×6열, 15초, 낙차 ON, 기본 시드 4242, 클릭 토글. 브라우저 입력 자동화 한 경로이며 게임 상태를 주입하지 않았다. 칸 번호는 왼쪽 위 0부터 행 우선으로 29까지다.

1. **2체 검증 · 1층만**을 눌러 [정찰](../../screenshots/slice-p3a-01-scout.png)에 들어간다. 너울 왕관의 불 5콤보 예시는 왼쪽 초계기부터 공격한다. 노을 5,000(3,000+2,000), 너울 3,761(3,000+761). 이 수치는 낙차·스킬·시간 보너스를 뺀 비교용 판이다. Esc로 취소하고 노을로 출격한다.
2. [오른쪽 숲 파수기 모델](../../screenshots/slice-p3a-02-target.png)을 클릭한다. 두 기의 카드에서 표적과 경감 전 공격 예고를 확인한다. 아래 경로대로 잡고 움직인 다음 마지막 칸에서 놓는다.

| 턴 | 실제 입력 | 결과 | 플레이어 HP |
| --- | --- | --- | --- |
| 1 | 7→8 | 숲 파수기 2,000→0, 불꽃 초계기 3,000→2,944. 초계기만 6 반격 | 114 |
| 2 | 26→20 | 초계기 2,944→2,342, 다시 6 반격. [3턴 진입](../../screenshots/slice-p3a-03-survivor.png) | 108 |
| 3 | Q 붓질 후 18→19→20→21→22→23→17 | 마지막 적 격파. 1F CLEAR, 영입 후보 가늠·밀물·검은창 | 120 |

밀물을 Tab과 Enter로 영입했다. 2층 정찰에서 봉인 기체 하나(HP 6,500), 보관함 밀물 1기, Q 대기 3턴을 확인했다. 실제 이동 속도에 따라 붓질과 클린 피니시가 달라질 수 있다.

## 코어에서 확인한 경계

[고정 입력](../../tests/encounter.test.ts)은 이동마다 120ms, 정산마다 250ms를 주입한다. 위 1턴의 순서와 반격은 [패킷 계산](../../src/domain/packet-resolution.ts)과 [적 시계](../../src/domain/encounter.ts)에서 확인했다.

- 파수기에 1,470과 523이 들어가 HP 7이 남는다. 세 번째 타격 306 중 7만 차감한다. 네 번째 타격은 불 속성 초계기에게 다시 계산해 56을 깎는다. 실제 순피해는 2,056이다. 파수기의 공격 시계는 더 진행하지 않는다.
- 두 적을 살려 두고 0→1, 1→0으로 무매치 두 턴을 보내면 초계기 6, 다음 턴에는 초계기 6과 파수기 12 순으로 맞는다. 두 턴 누적은 24로 기존 단일 적 18보다 높다. HP 합 5,000과 동시 피해 상한 18은 검증용 수치다.
- 기본 표적에서 Q 후 0→1→2→3→4→5→11→10→9→8→7→6→12로 두 기가 한 턴에 쓰러져도 반격 없이 `BATTLE_WON`, `FLOOR_CLEARED`, `DRAFT_OFFERED`가 순서대로 한 번씩 발생했다. 3턴 경로에서도 보상 단계에 추가 TICK을 보내면 제시가 반복되지 않는다.
- 잡은 동안 표적 변경, 죽은 표적 재선택, 중복 ID 및 편대에 보드 방해 스크립트 지정은 거부한다.

## 단일 적 대조와 한계

- [변경 전 리플레이](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/62d5f26/tests/encounter.test.ts)는 `389f611`의 쉬움 4242에서 7→8, 14→20, 19→13→14→8→2→1→7→8→14→15를 기록했다. 변경 후 같은 세 턴의 콤보 2/0/3, 피해 2,430/0/2,570, 플레이어 HP 120/102/120, 적 공격 시계 1/2/2, 보충 난수와 영입 후보가 같았다. 추가로 보드 색·패킷 속성/피해/결과·이벤트 종류와 순서도 대조했다. 상태와 이벤트에는 새 개체 ID가 있다.
- [북마크 복원](../../src/sim/run/run-runner.ts)은 `s5555__WORST_DRAFT_NO_COUNTER__SKILLED__F3` 한 건이다. 같은 기본 설정으로 `389f611` 소스와 후보의 `replayBookmarkToScout` 반환값을 JSON으로 비교했다. 실행 기록과 3층 정찰이 같았다. 총 2턴, HP 120, 리더 슬롯 3(0부터), 틈걸음 대기 3턴이다.
- 일반 적 2체와 단일 적의 제한된 회귀만 확인했다. 전 난이도·15층 완주율, 사람 체감, 음향 및 다른 해상도는 확인하지 않았다. 광역·2Way 다중 타격, 편대의 개별 기믹·공용 장애물 소유권, 특수 공격 스케줄, 새 아트는 포함하지 않는다.

```sh
pnpm test tests/encounter.test.ts
pnpm test tests/resolution.test.ts tests/movement-hazards.test.ts tests/slice6a.contract.test.ts tests/deck-comparison.test.ts tests/run.test.ts \
  -t 'enforces priority|applies follow-up|ENEMY_DELAY freezes|15F boss transitions|moves only the crown|clamps inter-floor'
pnpm run typecheck
```
