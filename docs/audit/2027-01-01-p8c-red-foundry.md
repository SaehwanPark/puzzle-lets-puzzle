# 적열 제련실 · 구현 전 기준

[검수 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/42#issuecomment-8285380202) · [계획](../09-dungeon-100-floor-design.md) · 2027-01-01

## 변경 직전의 실제 저장

[v0.25.0 출시본 25d308e](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/25d308e1293946b9f29258dffb61b95b48307af2)에서 코드·버전을 바꾸기 전에 보통 4242, 노을, 5×6, 15초, 낙차 ON, 음소거로 진행했다. `beginRun('normal', 4242)`에 `playFloor(state, run, 'ENTRY')`의 입력을 적용했다. 빈 메모리 저장소에 `browserCheckpoint(false, …).start` 후 승리와 보상 확정 단계에서 `transition`을 호출했다. 아래 세 파일은 저장소에 쓰인 원문이다. 파일 끝 줄바꿈만 읽을 때 뺀다. saveId는 재실행마다 달라지므로 원문의 check도 달라진다.

| 저장 지점 | 누적 턴 | HP | 보유 | check |
| --- | ---: | ---: | ---: | ---: |
| [11층](../../tests/fixtures/11f-v0.25.0.json) | 37 | 109 | 8 | 3683195609 |
| [21층](../../tests/fixtures/21f-v0.25.0.json) | 67 | 98 | 12 | 2735126303 |
| [31층](../../tests/fixtures/31f-v0.25.0.json) | 108 | 106 | 16 | 2668384240 |

당시 보통 캠페인은 40층 138턴째 HP 61, 진화 5기로 끝났다. 전체 설정과 당시 종료 표시를 포함하는 경로 검사값은 쉬움 3585330066, 보통 3732166462, 어려움 1122149814였다.
