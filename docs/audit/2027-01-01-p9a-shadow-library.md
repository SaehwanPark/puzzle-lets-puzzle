# 음영 도서관 · 구현 전 기준

2027-01-01 · [#43 P9a 인계](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43#issuecomment-8286213777) · [설계](../09-dungeon-100-floor-design.md)

## 변경 전 출시본

[실제 v0.26.0 ec26102](https://github.com/SaehwanPark/puzzle-lets-puzzle/tree/ec261029e55b74969cf43707e8053a65e6e614c5)에서 코드·버전을 바꾸기 전에 저장했다. 보통 4242, 노을 시작, 5행 6열·15초·낙차 ON·음소거. `beginRun`에서 `playFloor`의 ENTRY 입력을 적용하고 빈 메모리 저장소에 `browserCheckpoint(false, …)`로 승리와 보상 확정 전이를 전달했다. 저장 때 쓴 원문에 파일 끝 줄바꿈 하나만 더했다. 실행마다 saveId가 달라진다.

| 정찰 | 누적 턴 | HP | 보유 | 원문 check |
| --- | ---: | ---: | ---: | ---: |
| [11층](../../tests/fixtures/11f-v0.26.0.json) | 37 | 109 | 8 | 3486302464 |
| [21층](../../tests/fixtures/21f-v0.26.0.json) | 67 | 98 | 12 | 3423448882 |
| [31층](../../tests/fixtures/31f-v0.26.0.json) | 108 | 106 | 16 | 3768420427 |
| [41층](../../tests/fixtures/41f-v0.26.0.json) | 138 | 91 | 16 | 4254798480 |

50층 종료 표시까지 포함한 규칙과 전체 경로의 검사값은 쉬움 262032493, 보통 3178406498, 어려움 4159670292다. 이때 보통의 마지막 진화 후 누적 164턴, HP 107, 진화 6기였다.
