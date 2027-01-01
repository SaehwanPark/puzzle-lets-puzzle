# 흑백 정렬실 · P9c 검수 기록

2027-01-01 · [#43 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43#issuecomment-8287827885)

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
