# 쌍궤 회랑 · 구현 전 기록

2027-01-01 · [#43 P9b 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43#issuecomment-8287068837)

## 구현 전 출시 기록

[실제 v0.27.0](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/1e8620acddadcfb3f6abf7a0012f54325f8d730d)의 원래 실행 코드와 설정에서 보통 4242, 노을 시작, 5행 6열, 15초, 낙차 ON, 음소거로 먼저 확보했다. `beginRun`에서 `playFloor`의 ENTRY 경로를 따라 `browserCheckpoint(false, …)`에 매 층 정산 및 보상 전이를 전달했다. 전용 메모리 저장소에 쓴 원문을 파일 끝 줄바꿈 하나와 함께 보존했다. 실행마다 바뀌는 저장 ID 때문에 원문 검사값도 달라진다.

| 정찰 | 누적 턴 | HP | 로스터 | 원문 check |
| --- | ---: | ---: | ---: | ---: |
| [11층](../../tests/fixtures/11f-v0.27.0.json) | 37 | 109 | 8 | 4057471637 |
| [21층](../../tests/fixtures/21f-v0.27.0.json) | 67 | 98 | 12 | 84959729 |
| [31층](../../tests/fixtures/31f-v0.27.0.json) | 108 | 106 | 16 | 1461272653 |
| [41층](../../tests/fixtures/41f-v0.27.0.json) | 138 | 91 | 16 | 1408002394 |
| [51층](../../tests/fixtures/51f-v0.27.0.json) | 164 | 120 | 16 | 1368786522 |

60층 종료 표시까지 포함한 당시 규칙과 전체 경로의 구성 검사값은 쉬움 4045596991, 보통 4122997048, 어려움 2416685124다. 보통 ENTRY는 60층의 일곱 번째 진화 뒤 누적 191턴, HP 48로 종료했다.
