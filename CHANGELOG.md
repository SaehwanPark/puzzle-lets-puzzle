# Changelog

버전 형식은 `a.b.c`를 따른다. 상세 규칙은 [docs/conventions/workflow-and-versioning.md](docs/conventions/workflow-and-versioning.md)를 본다.

- 코드베이스·런타임 수정 없음: 버전 변화 없음
- 수직 슬라이스 1개 완료: `c++`
- 엔드유저 기준 의미 있는 행동·경험 변화: `b++` (`c=0`)
- 메이저 릴리즈 변경: `a++` (`b=0`, `c=0`)


## `0.34.0` — 2027-01-01 (층 정찰 자동 저장)

- 2~100층 각 층의 보상 정산을 마치고 다음 정찰에 들어갈 때 최근 한 지점을 자동 저장한다. 전투 중간과 정찰에서 바꾼 편성은 저장하지 않는다.
- 다시 실행하면 출격 준비에서 저장된 층의 **이어하기**와 1층부터 **새로 시작** 중에 고른다. 새로 시작과 화면 위 **재시작**은 화면 안 확인 뒤 기존 기록을 지운다. 패배·완주 시 기록을 지우며 저장 지점으로 되돌아갈 수 없다.
- v0.23.0~v0.33.0의 기존 저장은 이전 구성·규칙판·체크섬을 대조해 이어간다. 전투 규칙과 보상은 그대로다.

## `0.33.0` — 2027-01-01 (덱 편성 정보 개선)

- [#82](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/82) 영입·교체·리더 변경·진화 비교를 최소 발동 및 주력 발동 예시로 통일했다. 원피해·조건·순피해·회복·경감·충전과 스킬 대응 변화를 표시하며 같은 판 상세 비교도 유지한다.
- 정찰에서 공개된 기믹, 출전 스킬 준비·대기, 보관함 후보, 퍼즐/전략 대안, 보유 스킬 도구 모음을 확인할 수 있다. 편성 강제 없이 판단을 돕는다.
- 전투·성장·난이도 규칙 변경 없음. 이전 v0.31/0.32 규칙판 저장을 유지한다.

## `0.32.1` — 2027-01-01 (보상 비교)

- [전투 출력과 스킬 정비](docs/audit/2027-01-01-p10c-rewards.md)를 고르기 전에 다음 적을 상대로 한 예시 순피해와 보스전까지 스킬을 아낄 이유를 보여 준다. 속성 흡수에는 적 회복을 표시한다.
- 전투와 보상 규칙은 그대로다. v0.32.0의 두 규칙판과 기존 형식 1 기록을 이어갈 수 있다.

## `0.32.0` — 2027-01-01 (보통 98층과 이전 도전 이어하기)

- 새 보통 도전의 98층 ‘닫힌 천문’이 평타 다음 턴에 강타한다. [정찰과 차지 예고](screenshots/README.md#77-규칙별-이어하기와-98층-v0320)를 읽고 먼저 격파하거나 강타를 견딘 뒤 두 턴 동안 반격할 수 있다. [어려움 초반과 후반 공격 성장량은 유지했다.](docs/audit/2027-01-01-p10b-combat.md)
- [이전 규칙 v0.31](manual/images/resume.webp)로 이어가는 도전은 다음에 저장해도 이전 시계를 유지한다. 새 도전과 재시작에만 현재 규칙을 쓴다.

## `0.31.1` — 2027-01-01 (첫 출격)

- [#76](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/76) [출격 준비](manual/images/settings.webp)에서 설정 키가 없는 경우에만 쉬움을 먼저 고른다. 노을의 불 세 개와 Q 붓질을 안내한다. 선택한 난이도와 [저장된 도전의 규칙](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/767513f0e062883f01549af26a0e6c89275dae3e/manual/images/resume.webp)은 따로 유지한다.
- v0.31.0의 100층 구성과 이전 여덟 버전의 저장을 검증해 이어간다. 전투와 보상은 그대로다. [첫 정찰과 복원 확인](screenshots/README.md#76-첫-출격-v0311)

## `0.31.0` — 2027-01-01 (P9e · 근원의 첨탑)

- [#43](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43) 기본 캠페인에 [근원의 첨탑 91~100층](src/config/origin-spire.ts)을 이었다. 90층에서 진화를 확정하면 [91층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/9f177c5d401ad41890ec3689800a22f7255caa6a/manual/images/resume.webp)을 저장한다. v0.23.0~v0.30.0의 호환 기록도 바로 읽는다.
- [세 문지기](manual/images/sentinels.webp)에서 표적과 공격 범위를 고르고, 95층에서 마지막으로 강화한다. [98층에서 회복과 정비](screenshots/slice-p9e-01-service.webp)를 선택할 때 99층에서 남길 스킬까지 고려할 수 있다. 세 적의 방어 안내가 단어 단위로 줄바꿈된다.
- [100층](manual/images/summit.webp)에서는 장벽을 풀고 합동 강타에 대비한 뒤 [공세 창](manual/images/counter.webp)을 쓴다. 두 적을 쓰러뜨리면 추가 진화 없이 [승리](screenshots/slice-p9e-03-victory.png)하고 해당 저장을 지운다. [매뉴얼](manual/index.html)과 [같은 판에서 달라진 선택 및 한계](docs/audit/2027-01-01-p9e-origin-spire.md)를 갱신했다.

## `0.30.0` — 2027-01-01 (P9d · 파동 관문)

- [#43](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43) 기본 캠페인에 [파동 관문 81~90층](src/config/wave-gate.ts)을 이었다. 80층 진화 뒤 [81층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/46d086c8f0397a687b3166fa4f681e731976d5e2/manual/images/resume.webp)을 한 번 저장한다. v0.23.0~v0.29.0의 호환 기록을 바로 읽고 90층 마지막 진화를 확정하면 [완료](screenshots/slice-p9d-03-victory.png)한다.
- [세 갈래 파동](manual/images/chorus.webp)에서 먼저 끊을 적을 고르고 84층 교대 흡수, 85층 강타 뒤 [86층 정비](screenshots/slice-p9d-01-service.webp)를 거친다. 85층에 한 번 강화할 수 있다. [88층](manual/images/passage.webp)은 테이프와 전선 사이에 길을 남겼다. 자동 정책도 테이프를 우회한다.
- 87·90층은 제공자의 남은 HP에 따라 장벽을 해제한다. [두 보스의 합산 예고](manual/images/resonance.webp)와 반격까지의 판단을 [매뉴얼](manual/index.html)에서 볼 수 있다. [같은 판의 표적·회복과 공세 창](docs/audit/2027-01-01-p9d-wave-gate.md)에 실제 선택과 생략된 연습 기회를 기록했다.

## `0.29.0` — 2027-01-01 (P9c · 흑백 정렬실)

- [#43](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43) 기본 캠페인에 [흑백 정렬실 71~80층](src/config/alignment-hall.ts)을 이었다. 70층 진화 뒤 [71층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/cbcd8815bc882808f39acb13db8d8810596df3d6/manual/images/resume.webp)을 저장한다. v0.23.0~v0.28.0의 호환 기록은 바로 이어진다. 80층 마지막 진화를 확정하면 [완료](screenshots/slice-p9c-03-victory.png)한다.
- [72층의 별과 초승달](manual/images/contrast.webp)을 보고 표적을 고른다. 75층에서 한 번 강화하고 [76층 회복과 정비](manual/images/service.webp)로 [77층 호위와 흡수](screenshots/slice-p9c-01-escort.webp)에 대비한다.
- [중심체](manual/images/axis-light.webp)는 반전하면 [세로축과 초승달](manual/images/axis-dark.webp)이 보인다. 보통·어려움에서 콤보 흡수와 큰 타격 무효를 다른 턴에 둔다. [플레이어 매뉴얼](manual/index.html)에 예시 풀이를, [검수 기록](docs/audit/2027-01-01-p9c-alignment-hall.md)에 같은 판에서의 선택과 남은 과제를 담았다.

## `0.28.0` — 2027-01-01 (P9b · 쌍궤 회랑)

- [#43](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43) 기본 캠페인에 [61~70층](src/config/twin-orbit.ts)을 이었다. 60층 진화 뒤 [61층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/b566c47a53fd9c6b7ee23f5276143248c8dd2251/manual/images/resume.webp)을 저장한다. v0.23.0~v0.27.0의 호환 기록을 바로 읽는다. 70층 마지막 진화에서 승리한다.
- [두 중계기의 상호 장벽](manual/images/relay.webp)과 엇갈린 강타를 소유자별로 표시한다. 65층에서 한 번 강화하고 [66층 정비](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/b566c47a53fd9c6b7ee23f5276143248c8dd2251/manual/images/service.webp)로 67층의 룰렛과 포격에 대비한다. 68층은 전선과 룰렛을 다른 턴에 둔다.
- 새 선로와 [세 기체](screenshots/slice-p9b-01-supply.webp)가 등장한다. [매뉴얼](manual/index.html)에서 70층의 공세 창 예시를 펼쳐 볼 수 있다. [검수 기록](docs/audit/2027-01-01-p9b-twin-orbit.md)에 같은 보드의 표적·직선 길이 비교와 한계를 남겼다.

## `0.27.0` — 2027-01-01 (P9a · 음영 도서관)

- [#43](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43) 기본 캠페인에 [음영 도서관 51~60층](src/config/shadow-library.ts)을 이었다. 50층 진화 뒤 [51층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/1e8620acddadcfb3f6abf7a0012f54325f8d730d/manual/images/resume.webp)을 저장한다. v0.23.0~v0.26.0의 호환 기록을 바로 읽는다. 60층 마지막 진화에서 승리한다.
- 52층 십자와 53층 표적 선택을 [57층의 가림](manual/images/dark.webp)과 [58층 장벽](manual/images/targets.webp)에서 다시 쓴다. 55층에서 한 번 강화할 수 있다. 60층은 속성이 바뀐 뒤 한 턴을 온전히 주고 보통·어려움의 큰 타격 무효를 켠다.
- 새 서가와 기록 장치, [기록핵의 판 반전](manual/images/reversal.webp)을 만들었다. 진행 막대는 전체 진행과 현재 구역을 함께 보여 준다. [매뉴얼](manual/index.html)에 예시 입력을, [검수 기록](docs/audit/2027-01-01-p9a-shadow-library.md)에 같은 판 비교와 한계를 남겼다.

## `0.26.0` — 2027-01-01 (P8c · 적열 제련실)

- [#42](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/42) 기본 캠페인에 [적열 제련실 41~50층](src/config/red-foundry.ts)을 연결했다. 40층 승리 후 회복과 진화를 거쳐 [41층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/resume.webp)을 저장한다. v0.23.0~v0.25.0의 호환 기록은 바로 이어간다. 50층에서 마지막 진화를 마치면 승리한다.
- 42층 집중·분산, 43층 잠금과 48층 룰렛, 45·49층 강타를 연습한다. 45층에서 한 번 강화할 수 있다. [46층 정비](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/service.webp)로 47층 흡수와 평타에 대비한다. 쉬움은 보드 방해와 흡수·무효를 뺐다.
- 새 원경과 중경에 [불씨 운반기](screenshots/slice-p8c-01-ladle.webp), [내화 보호기와 제련핵](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/ec261029e55b74969cf43707e8053a65e6e614c5/manual/images/foundry.webp)을 배치했다. [매뉴얼](manual/index.html)에 쌍보스 공세 창에서 부유로 불을 나누는 예를 실었다. [입력 비교와 한계](docs/audit/2027-01-01-p8c-red-foundry.md)에 정비 기회와 난이도별 관찰을 남겼다.

## `0.25.0` — 2027-01-01 (P8b · 고요한 수맥)

- [#42](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/42) 기본 캠페인에 [고요한 수맥 31~40층](src/config/quiet-waterway.ts)을 연결했다. 30층 진화 뒤 [31층 정찰](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/25d308e1293946b9f29258dffb61b95b48307af2/manual/images/resume.webp)을 저장하고, 40층에서 마지막 진화를 확정하면 승리한다. v0.23.0과 v0.24.0의 호환 기록은 중간 버전 설치 없이 이어간다.
- [수로 전령](screenshots/slice-p8b-01-skimmer.webp)과 [수문 거신](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/25d308e1293946b9f29258dffb61b95b48307af2/manual/images/sluice.webp)을 새 배경에 올렸다. 32·37층 독, 33·38층 편대, 36층 고정 구름으로 경로와 표적 선택을 다시 묻는다. 쉬움에서는 강제 보드 방해를 뺐다. 수맥에서 공격 강화는 34층 한 번이다.
- 정찰과 전투에서 구름 아래 색이 새지 않게 가렸다. [캠페인 진단](docs/audit/2027-01-01-p8b-quiet-waterway.md)은 가려진 색을 경로 평가에서 제외하며 독과 피격, 매치와 층간 회복을 나누어 센다. 두 시드에서 정비와 회복이 둘 다 유효한 기회는 드물었다. [매뉴얼](manual/index.html)과 [기술 전이 검수 기준](docs/09-dungeon-100-floor-design.md#퍼즐과-전략은-어떻게-다음-난이도로-이어지는가)을 갱신했다.

## `0.24.0` — 2027-01-01 (P8a · 천칭 첨탑)

- [#42](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/42) 석조 회랑·정밀 기관실에 [천칭 첨탑 21~30층](src/config/balance-spire.ts)을 잇는다. 20층 진화 후 층을 이어가고, 30층 천칭 모놀리스를 쓰러뜨린 뒤 마지막 진화를 확정하면 끝난다.
- [출전 스킬 정비와 회복](docs/02-run-and-deck.md)은 22·24·27·29층, 첨탑 공격 강화는 25층에만 준다. 남은 영입 후보 수를 표시한다. [부유 전령](screenshots/slice-p8a-01-courier.webp)과 [천칭의 전환](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/balance.webp)을 전용 원경·중경에 올렸다.
- [이어하기](https://github.com/SaehwanPark/puzzle-lets-puzzle/blob/fd17f7a1c072d06f367bb254c84300351e67f1ad/manual/images/resume.webp)는 11·21층 중 최근 정찰 한 곳을 저장한다. v0.23.0의 유효한 11층 기록은 이전 구성과 원문을 검증해 복원한다. [입력 대조와 한계](docs/audit/2027-01-01-p8a-balance-spire.md)를 참조한다.

## `0.23.0` — 2027-01-01 (P7b · 구역 사이 이어하기)

- [#41](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/41) 기본 캠페인에서 10층 진화 확정 후 11층 정찰을 자동 저장한다. [이어하기](screenshots/slice-p7b-01-resume.png)는 저장된 덱·전투 규칙을 복원하고 현재 입력과 소리 설정을 유지한다.
- 저장은 한 칸이다. 캠페인 완료·패배 시 해당 기록만 지우고, 새로 시작할 때는 삭제를 확인한다. 손상·비호환·저장 실패는 화면에 알린다. [입력 대조와 한계](docs/audit/2027-01-01-p7b-zone-checkpoint.md)를 참조한다.

## `0.22.1` — 2027-01-01 (P7a · 장기 보상 모형과 큰 타격 무효 안내)

- [#41](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/41) 기본 캠페인의 [강화 카드](screenshots/slice-p7a-03-void.png)에서 다음 적의 큰 타격 무효를 알린다. 1–20층의 공격·층간 회복·벤치와 레거시 보상 수치는 유지했다.
- [`sim:campaign --growth`](docs/audit/2027-01-01-p7a-long-run-rewards.md)에서 20층 뒤 보상만 정산한다. 구역당 강화 한 곳, 영입·진화 후보 소진 후 대체 보상, 회복과 부분 충전의 선택을 검증했다. 21층 이후 전투와 진행 저장은 포함하지 않는다.

## `0.22.0` — 2027-01-01 (P6c2b · 캠페인 20층 강타와 대처)

- [#40](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/40) 보통·어려움에서 과부하 거상의 강타가 38→54, 96→100으로 바뀌었다. 중계체와 동시에 치면 경감 전 합계는 각각 64, 116이다. 쉬움과 1~19층, 입문 리더, 성장·회복 보상은 유지했다.
- 어려움에서 [HP 100으로 맞으면 치명적인 공격](screenshots/slice-p6c2b-01-forecast.png)도 [하트 세 개를 맞춰](screenshots/slice-p6c2b-02-heal.png) 버틸 수 있다. [후반 비교](docs/audit/2027-01-01-p6c2b-campaign-pressure.md)에서 거상 선집중과 회복 후 반격을 확인했다. `sim:campaign --pressure`로 이전 강타와 보상 축소안, 현행 수치를 재현한다.

## `0.21.0` — 2027-01-01 (P6c1 · 최소 회복 보충)

- [#40](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/40) 빈칸에 회복을 보충할 때 같은 줄이 자동으로 계속 지워지는 문제를 수정했다. 즉시 매치가 될 자리는 일반 추첨에 맡긴다. 낙차 OFF는 기존 안전색과 무득점 정리를 유지한다.
- 어려움 황동 진자 4242에서 [회복 1콤보](screenshots/slice-p6c1-01-one-combo.png)로 강타를 버티고 [HP 12](screenshots/slice-p6c1-02-settled.png)로 다음 턴을 맞는다. [같은 입력 비교](docs/audit/2027-01-01-p6c1-heal-refill.md)에서 기존 27턴·54턴 캠페인 계약은 유지됐다. 다른 입력은 난수 진행이 달라질 수 있다.

## `0.20.0` — 2027-01-01 (환경설정 복원)

- [#58](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/58) 같은 브라우저 프로필과 출처에서 [마지막 설정](screenshots/slice-58-01-restored.png)을 복원한다. 난이도·보드·잡기 방식·조작 시간·낙차·마우스 안정화 세 값·소리를 기억한다. 음소거는 첫 입력 전에 적용한다.
- 레거시 북마크의 어려움·5×6은 해당 플레이에만 쓴다. 도중에 시간을 바꿔도 [새 캠페인](screenshots/slice-58-02-battle.png)은 이전에 고른 난이도와 보드로 시작한다. 런 진행은 저장하지 않는다.
- 손상된 항목은 기본값으로 복구하고, 저장에 실패하면 설정 패널에 안내한다. [Chrome 종료 후 재실행 기록과 예외 계약](docs/audit/2027-01-01-settings.md)을 남겼다.

## `0.19.0` — 2027-01-01 (P6b · 정밀 기관실과 20층 캠페인)

- [#40](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/40) 기본 경로는 10층에 층간 회복·휴식과 진화를 거쳐 11층으로 이어진다. 20층 협력 쌍보스와 최종 진화 뒤 저장 없이 끝난다. 10층 회랑 비교와 15층 레거시·북마크는 유지한다.
- 정밀 기관실에 [구동축과 회전체](screenshots/slice-p6b-01-rotor.png), [13층 세 기](screenshots/slice-p6b-02-trio.png), 15층 무효 방벽과 16층 정비, [20층 장벽과 강타](screenshots/slice-p6b-03-barrier.png)를 배치했다. 정찰에서 출격 버튼을 보관함 위 HP 옆으로 옮겼다.
- [대표 입력과 한계](docs/audit/2027-01-01-p6b-engine-room.md)에 어려움 4242의 54턴 진행과 세 난이도 배치를 구분했다. 회복 낙차 상한과 저콤보·회복·강화 분포는 P6c에 남긴다.

## `0.18.0` — 2027-01-01 (P6a · 석조 회랑 1–10층)

- [#40](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/40)의 첫 구역을 시작 화면에서 따로 선택할 수 있다. [3·7층 편대](screenshots/slice-p6a-03-pair.png), 5층 석문과 진화, 6층 정비, 10층 중심체와 마지막 진화를 연결했다. 기본 15층과 기존 북마크를 보존했다.
- 구역·배경·조형과 난이도별 공격·적 기믹·보드 방해를 층 데이터로 지정한다. [날개를 접는 초계기](screenshots/slice-p6a-02-patrol.png)를 파수기·수문·진자와 같은 회랑에 배치했다.
- [고정 입력과 실제 화면](docs/audit/2027-01-01-p6a-gallery-campaign.md)에 10층 종료와 1–3층 브라우저 확인을 구분했다. 11–20층, 밸런스 분포, 회복 낙차 상한 수정은 후속 범위다.

## `0.17.0` — 2027-01-01 (P5b · 황동 진자와 장벽 수호자)

- [#39](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/39)의 1층 검증 전투 두 곳에서 [황동 진자](screenshots/slice-p5b-02-pendulum.png)가 축을 세워 강타를 예고하고, 내려친 뒤 한쪽으로 물러난다.
- [쌍보스](screenshots/slice-p5b-03-twins.png)에서는 왼쪽 수호자의 겹문과 오른쪽 진자 사이에 장벽의 방향을 표시한다. 격파·만료로 보호가 끝나면 선과 막이 꺼진다. 공격 규칙, 보드와 기본 15층의 보스는 유지했다.
- [전후 화면·무음 동작·한계와 제작 원본](docs/audit/2027-01-01-p5b-gallery-bosses.md)을 기록했다. 초계기와 다른 구역의 조형은 남아 있다.

## `0.16.0` — 2027-01-01 (P5a · 석재 파수기와 석조 회랑)

- [#39](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/39)의 첫 장면으로 [기본 1층](screenshots/slice-p5a-02-after.png)의 골렘을 부유하는 석재 파수기로 바꿨다. 공격 한 턴 전에 아치가 벌어지고, 반격 때 내려찍은 뒤 격파 시 양쪽 돌이 풀린다.
- 1구역 왼쪽에 직접 제작한 원경과 중경을 합성한다. 석판 바닥에 파수기의 부유 높이와 움직임을 반영한 그림자를 더했다. 보드와 전투 수치는 그대로다.
- [전후 비교·무음 동작·제작 원본과 재현 방법](docs/audit/2027-01-01-p5a-stone-gallery.md)을 남겼다. 다른 적의 기단과 보스 미술은 남아 있다.

## `0.15.0` — 2027-01-01 (P4b · 장벽 수호자와 황동 진자)

- [#38](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/38)의 **쌍보스 · 1층만**을 추가했다. 수호자의 한시 장벽과 잠금을 먼저 끊거나 진자에 집중해 큰 강타를 막을 수 있다. 두 보스를 격파하면 영입을 한 번 거쳐 기존 2층으로 이어진다.
- 정찰·전투에 보스별 예고와 합산 피해, 경감·회복 후의 예상 HP를 표시한다. 왕관 비교에도 장벽과 2Way 관통을 적용한다.
- 새 전투와 표적 선택에 따른 대응을 플레이할 수 있어 `0.15.0`을 적용했다. [난이도별 잠정값과 검증 범위](docs/audit/2027-01-01-p4b-twin-bosses.md)에 4턴 경로와 대안을 기록했다.

## `0.14.0` — 2027-01-01 (P4a · 황동 진자의 강타와 공세 창)

- [#38](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/38)의 단일 보스를 **보스 강타 · 1층만**으로 연결했다. 난이도별로 평타·차지·강타·공세 창, 적 기믹, 보드 예고를 각각 설정한다. 기본 15층의 공격 주기와 편대 선택은 유지했다.
- 정찰에 첫 공격 시점과 경감 전 합계를, 전투에 남은 턴과 위험도·경감 전후·예상 HP와 직전 피격을 표시한다. 쉬움 강타에는 HP 1 생존 보호를 적용한다.
- 보스의 예고에 맞춰 먼저 격파하거나 회복·경감으로 버티는 선택이 생겨 `0.14.0`을 적용했다. [대표 화면과 대처별 결과](docs/audit/2027-01-01-p4a-boss-rhythm.md)를 기록했다. 수치는 잠정이며 쌍보스 협력은 후속 범위다.

## `0.13.0` — 2027-01-01 (P3c · 적별 기믹과 공용 보드)

- [#37](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/37)의 **기믹 2체 · 1층만**에서 불 흡수와 무효, 생존자의 속성 전환과 근성을 시험한다. 기본 15층과 일반 2·3체 선택은 유지한다.
- 지연은 선택한 적에게, 예고 정지는 모든 적에게 적용한다. 적을 쓰러뜨리면 해당 예고가 취소되고 이미 생긴 장애는 원래 규칙대로 남는다.
- 정찰과 전투에 소유자별 예고·대응법을 표시하고 덱 비교에서 실제 흡수 회복과 무효를 구분한다. [5턴 실플레이와 제한](docs/audit/2027-01-01-p3c-owned-hazards.md)을 기록했다. 새 검증 전투와 판독 방식이 추가돼 `0.13.0`을 적용했다.

## `0.12.0` — 2027-01-01 (P3b · 일반 적 3체와 분산 공격)

- [#37](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/37) 후속. 시작 화면의 **3체 검증 · 1층만**에서 일반 적 세 기와 싸운다. 기본 15층 런과 2체 검증 선택을 유지한다.
- 2·3체에서 같은 공격색 3개는 집중, 정확히 4개 직선은 2Way, 한 묶음 5개 이상은 광역을 발동한다. 표적 2몫·그 외 각 1몫으로 원피해를 나눈다. 타격마다 중복 대상과 초과분 이월을 막는다.
- 왕관 비교에 4개·5개 직선 예시와 적별 타격을 보탰다. 전투에서는 실제 HP 감소, 초과분과 재조준을 표시한다. [대표 입력과 한계](docs/audit/2027-01-01-p3b-trio.md)에 검증용 비중과 화면을 기록했다. 표적과 매치 선택에 따른 전투 경험이 달라져 `0.12.0`을 적용했다.

## `0.11.0` — 2027-01-01 (P3 · 일반 적 2체 검증)

- [#37](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/37)의 첫 구현. 시작 화면에서 **2체 검증 · 1층만**을 선택할 수 있다. 기본 런과 북마크의 15층 구성은 유지한다.
- 정찰과 왕관 비교에서 두 적의 정보를 확인하고 구슬을 잡기 전 첫 표적을 바꿀 수 있다. 개체별로 피해와 공격 시계를 정산한다. 격파 뒤 남은 타격은 생존자에게 넘어가며 전멸 시 한 번만 보상을 제시한다.
- [기존 입력 대조와 실제 3턴 경로](docs/audit/2027-01-01-p3a-encounter.md)를 기록했다. 편대의 광역 공격과 개별 특수 기믹은 미구현이다. 표적 선택과 전투 방식이 달라져 `0.11.0`을 적용했다.

## `0.10.0` — 2027-01-01 (P2 · 왕관과 A/B 진화 비교)

- [#36](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/36) 후속. 정찰 왕관을 누르면 출전 위치와 스킬을 유지한 채 새 리더의 피해, 발동 조건, 경감·조작 지원을 비교한다. 리더 확정으로 왕관을 옮긴다.
- 진화 보상에서 같은 다음 적에 대한 A와 B의 정산을 나란히 볼 수 있다. 보관함 유닛은 그대로 두거나 같은 슬롯에 넣어 비교한다. 확정하면 진화만 적용된다. 보상에서는 초기 기믹까지, 정찰에서는 공개된 예고까지 첫 턴 대응을 표시한다.
- [실제 선택 경로와 고정 입력 검증](docs/audit/2027-01-01-p2b-leader-evolution.md)을 기록했다. 전투·진화 수치와 보상 처리는 유지했다. 리더와 진화를 확정하는 방식이 달라져 `0.10.0`을 적용했다.

## `0.9.0` — 2027-01-01 (P2 · 영입과 교체 전 덱 비교)

- [#36](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/36) 첫 슬라이스. 영입 후보마다 보관함 합류와 덱 비교를 구분했다. 정찰에서 출전 슬롯과 보관함 유닛을 선택하면 먼저 교체안이 열리고 확정해야 교체된다. 플레이어의 선택 과정이 달라져 `0.9.0`을 적용했다.
- 같은 적과 공개 예시 판에서 두 편성의 실제 정산 결과, 리더 발동, 회복·경감, 스킬 대기와 첫 턴 대응을 비교한다. 8종 매치와 5가지 공격색을 고를 수 있다. 상세에는 주·부속성별 타격과 리더 지원, 휴식·남은 대기가 있다.
- [실측과 화면](docs/audit/2027-01-01-p2a-deck-comparison.md)에 매치에 따라 결과가 뒤집히는 예시와 영입→정찰→교체→출전 과정을 기록했다. 전투 수치, 영입 결과, 왕관과 진화 선택 규칙은 유지했다.

## `0.8.0` — 2027-01-01 (P1 후속 · 붓질 대기 중 다음 공격 안내)

- [#35](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/35)의 후속으로 런에서 구슬을 잡기 전에 불 붓질 잔여 시간과 재사용까지 남은 턴을 따로 보여 준다. 불이 모자라면 다른 공격색, 불 적의 약점을 노릴 수 있으면 너울로 교체, 다음 붓질로 가로줄을 만드는 방법을 안내한다.
- 플레이어가 전투 중 선택할 수 있는 경로를 보여 주는 HUD 변화로 `0.8.0`을 적용했다. 리더·진화·배수·공급 CD와 봇은 유지했다. [동일 판 비교와 실제 런 화면](docs/audit/2027-01-01-p1-supply-gaps.md)에 30턴의 원인과 반복 관측, 짧은 붓질의 실패, 물·가로줄과 회복의 득실을 남겼다.

## `0.7.0` — 2027-01-01 (P1 · 첫 편성의 공격 리더)

- [#35](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/35)에서 첫 정찰부터 노을·너울·볕담으로 쉬운 공격을 시작하고 불 두 묶음·가로줄·회복십자를 노릴 수 있게 했다. 출전 공격색에 완충 배수를 주고 세 A분기의 강화 경로를 유지했다.
- 노을의 불 붓질을 5초에서 6초로 늘렸다. 너울·거센너울의 가로줄 또는 3×3으로 피해를 주면 남은 대기가 3턴 이상인 붓질 서브를 한 번에 1턴 충전한다.
- 정찰에서 리더별 목표와 배수를 보여 준다. 첫 입력 전까지 샌드박스 설명이 남는 문제를 고쳤다. [화면과 재현 결과](docs/audit/2027-01-01-p1-starter-leaders.md)에 기존 108/108 완주와 NOVICE 0/36 완주, 저콤보 공격 개선과 공급 공백을 함께 기록했다.

## `0.6.1` — 2027-01-01 (P0 · 15층 저콤보 진단)

- [#34](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/34)의 내부 진단 슬라이스로 패치 버전을 올렸다. 플레이어 조작·화면·전투 규칙과 수치는 유지했다.
- `pnpm run sim:run --audit`에서 세 난이도의 기존 108런과 짧은 조작의 NOVICE 36런을 비교한다. 첫 매치와 낙차·리더 보너스, 적 HP 감소, 공급 스킬·잔여 효과·CD, 보상·기믹·종료 원인을 분리했다.
- 층당 턴 상한에 걸린 모든 런을 정체로 집계하던 오류를 고쳤다. 진행 중 상한과 마지막 3턴 연속 무진전은 모두 기존 하드 게이트에서 실패한다.
- [대표 시드 실측과 한계](docs/audit/2027-01-01-p0-low-combo.md)에 기존 108/108 완주, NOVICE 0/36 완주 및 [쉬움 1층 교환 화면](screenshots/slice-p0-01-low-combo.png)을 기록했다. 관련 계약 7건과 타입 검사, 변경 코드 린트·포맷을 확인했다.

## `0.6.0` — 2026-12-31 (설정 패널 · 마우스 안정화 슬라이더 · 기본 조작 시간 15초)

> 설정 메뉴 분리와 플레이어가 직접 조절하는 안정화 슬라이더·15초 기본값은 엔드유저 체감 UX 변화이므로 버전 규칙(`b++`, `c=0`)에 따라 `0.5.0` → **`0.6.0`** 으로 올렸다. `[사용자 결정]` 2026-12-31.

- **설정 패널 (`SettingsPanel.svelte`, `TopBar.svelte`, `AppShell.svelte`, `svelteOverlay.ts`, `ports/overlay.ts`)**:
  - 상단 바 오른쪽 컨트롤을 `설정` 버튼과 `재시작`만 남기고, 조작 시간·마우스 안정화 3종·낙차 콤보·잡기 방식·소리·`기본값으로`를 드롭다운 패널로 옮겼다. 바깥 클릭·`Escape`로 닫으며 게임은 멈추지 않는다.
- **마우스 안정화 슬라이더 (`src/config/input-stability.ts`, `heldMoveTarget.ts`, `browserInput.ts`, `bridge.svelte.ts`)**:
  - 기본 0.4칸 스텝 임계값, 0.25칸 역방향 히스테리시스, 0.15칸 축 전환 여유를 각각 0.20–0.60 / 0.00–0.50 / 0.00–0.40, 0.05칸 간격 슬라이더로 조절한다. 값은 세션 동안 유지된다.
- **기본 조작 시간 100% = 15초 (`src/config/rules.ts`, `move-time.ts`)**:
  - `turnDurationMs`를 `8000` → `15000`으로 바꿔 50%–400%가 7.5초–60초가 되고, 튜토리얼 200%는 30초가 된다. 시뮬레이션·밸런스 하네스도 같은 15초 기준을 쓴다.
- **검증·문서**: `format:check`, `typecheck`, `lint`, `test`(24파일 121테스트), `build`, `sim:balance` 하드 게이트 PASS(진단 경고 4건은 기존과 동일). `README.md`, `AGENTS.md`, `docs/01`, `03`, `05`, `07`을 동기화했다.


## `0.5.0` — 2026-12-31 (Shift 전용 대각 이동 · 마우스 드래그 안정성 · README 조작법)

> Shift를 누르지 않으면 대각 이동이 불가능해지고 드래그 실수가 줄어드는 엔드유저 체감 변화이므로 버전 규칙(`b++`, `c=0`)에 따라 `0.4.0` → **`0.5.0`** 으로 올렸다. `[사용자 결정]` 2026-12-31.

- **Shift 전용 대각 이동 (`src/adapters/input/heldMoveTarget.ts`, `src/domain/movement.ts`)**:
  - Shift를 누르지 않으면 대각 스텝을 무시하고 우세한 직교 축 하나로만 이동한다. 빠른 플릭 경로도 직교(L자)만 걷는다.
  - Shift 홀드 중에는 기존처럼 대각만 허용하고 직교 입력은 무시한다. 도메인 `MOVE_CURSOR` 계약에서도 같은 규칙을 강제한다.
- **드래그 안정성 (`heldMoveTarget.ts`, `browserInput.ts`)**:
  - 스텝 임계값 `0.3칸 → 0.4칸`, 역방향 히스테리시스 `0.15칸 → 0.25칸`, 축 전환 시 다른 축이 `0.15칸` 이상 앞서야 축을 바꾼다.
  - `getCoalescedEvents()` 좌표는 모두 추적하되 목표 판정과 경로 이동은 마지막 샘플로 `pointermove`당 한 번만 처리한다. 다칸 경로 뒤에도 마지막 칸 기준 가드를 유지한다.
  - Shift/Space 전환과 창 이탈 시 포인터 캐시·가드를 초기화하고, 키 전환 순간에는 스왑을 만들지 않는다.
- **문서·테스트**: `README.md`에 우클릭·Shift·Space·QWER 중심의 조작법 표를 추가하고 현재 상태·결정 기록(`docs/07-decisions-and-open-questions.md`, `docs/01-concept-and-controls.md`, `AGENTS.md`)을 동기화했다. `tests/session-options.test.ts`와 `tests/movement-hazards.test.ts`에 직교 전용·Shift 대각·축 우세·히스테리시스 계약 테스트를 갱신·추가했다.

## `0.4.0` — 2026-12-31 (튜토리얼 · 난이도 · 6×7 보드 · 대각 이동)

> 엔드유저가 시작 화면에서 난이도·보드·튜토리얼을 고르고 대각 이동이 너그러워졌으므로 버전 규칙(`b++`, `c=0`)에 따라 `0.3.0` → **`0.4.0`** 으로 올렸다. `[사용자 결정]` 2026-12-31.

- **시작 화면 (`StartView.svelte`, `main.ts`, `session-options.ts`)**:
  - 난이도(쉬움/보통/어려움), 보드(5×6 / 6×7), 튜토리얼, 런 시작을 고른다. 기본값은 **어려움 · 5×6**. 선택값은 세션 동안만 유지한다.
- **난이도 투영 (`src/config/difficulty.ts`)**:
  - 쉬움은 보드·전투 기믹과 15F 페이즈 기믹 교체를 제거한다. 보통은 1–5F 기믹 없음, 6–10F 층마다 기믹 1종(`[PROVISIONAL]`: 6F 잠금, 7F 대미지 무효, 8F 룰렛, 9F 테이프, 10F 근성), 11–15F 현재 다중 기믹. 어려움은 기존 층 데이터 그대로다. 적 HP·보상·진화·드래프트는 바꾸지 않는다.
  - `sim:balance` / `sim:run`은 계속 어려움·5×6을 쓴다.
- **6×7 보드**: 시작 화면에서 고르면 런·튜토리얼·샌드박스가 `{ rows: 6, cols: 7 }`로 생성된다. 렌더러는 현재 보드 dims로 칸·프레임을 맞추고, 보드가 줄어들면 바깥 보석을 치운다. 세로 회복·가로 1줄은 현재 보드의 한 줄 전체다.
- **대각 이동 (`heldMoveTarget.ts`, `browserInput.ts`)**: 든 드롭은 칸 모서리 쪽으로만 움직여도 대각 이웃이 선택된다. Shift 중 직교 이동은 무시하고, 빠른 이동은 직교 칸을 강제 경유하지 않는다. 도메인 `MOVE_CURSOR` 인접 계약은 유지한다.
- **튜토리얼 연습실**: 보드 7종·전투 4종, 기믹 하나만, 조작 시간 200%(`16초`), 재시도·메뉴 복귀. 연습 HUD는 보드 위쪽 오른쪽에 짧게 둔다.
- **구슬 이동음 (`heldMoveTarget.ts`, `browserInput.ts`, `webAudioGraph.ts`, `webAudioCues.ts`)**: 이동음은 구슬이 실제로 칸을 바꿀 때만 낸다. 연속 재생의 핵심 원인은 0.3칸 조기 이동 판정 때문에 A→B 스왑 직후 같은 포인터 위치가 B의 역방향 임계값을 이미 넘어 B→A로 즉시 되돌아가는 왕복이었다. 이전 칸으로 되돌아가려면 포인터가 그 칸 중심 쪽으로 `0.15칸` 이상 후퇴해야만 허용하는 히스테리시스를 두어 왕복을 막았다. 함께 이동·잡기·붓질음은 보이스마다 하나만 다시 울리고, 같은 오디오 시각의 연속 스왑은 한 번만 내도록 오디오 겹침도 제한한다.

## `0.3.0` — 2026-12-30 (Slice 7c 낙차 콤보 토글 · 콤보 피날레 · 적 격파 연출)

> 사용자 요청(2026-12-30: 적 소멸 연출을 분명히 보여 준 뒤 다음 층 진행 · 유닛별 콤보 누적 데미지가 마지막에 튀며 리더스킬이 적용된 피해로 이어지는 연출 · 낙차 콤보 지원과 OFF 선택 옵션)을 기존 슬릭·모던·쿨 옵시디언/백금 톤 안에서 구현한 수직 슬라이스다.

- **적 격파 연출 후 다음 층 진행 (`main.ts`, `effectsView.ts`, `enemyView.ts`, `three25dRenderer.ts`, `svelteOverlay.ts`, `BattleHud.svelte`)**:
  - 공격 패킷 도착 시간 기준으로 `ENEMY_DAMAGED`/`BATTLE_WON`을 지연 전달하고, 적 소멸 시 충격파 링·버스트·파편·숫자 텍스트와 `격파` 배너를 순차 재생한다. 적 모델은 피격 대기 후 스케일·틸트·페이드·림 플래시로 사라진다.
  - 도메인 `VICTORY` 즉시 전이와 시뮬레이션 계약은 유지하고, `main.ts`의 `victoryHold`(2000ms)로 전투 화면을 유지한 뒤 `syncRunUi()`로 보상/다음 층을 동기화한다.
- **유닛별 콤보 누적 → 피날레 → 리더스킬 피해 (`domain/turn.ts`, `view-models.ts`, `PartyDock.svelte`, `card-frames.css`, `webAudioCues.ts`)**:
  - 마지막 콤보 스텝 뒤 `COUNTUP_FINALE` 단계(`resolveFinaleMs: 420`)를 두고, 카드가 위로 튀며 리더 카드에 `리더스킬` 태그가 붙고 누적 숫자가 최종 팝한다. 리더 티어별 Web Audio 큐 뒤에 공격 패킷과 적 피해가 발행된다.
  - 리더 스킬 배수는 기존 도메인(`leaderEval`/`unitLeaderFactor`)이 이미 데미지에 반영하므로, 이번 변경은 최종 팝·발사 시점의 시각·청각 연출이다.
- **낙차 콤보 지원 + OFF 선택 (`domain/matching.ts`, `domain/resolution.ts`, `domain/turn.ts`, `config/skyfall.ts`, `TopBar.svelte`)**:
  - `resolveSkyfallChain`으로 리필 연쇄 전체를 미리 결정론적으로 계산해 파동별 클러스터를 모두 콤보로 합산하고, 파동 종료마다 보드를 공개하며 최종 보드를 `skyfallFinalBoard`로 확정한다.
  - `SKYFALL_DEFAULT_ENABLED = true`로 기본 ON, 상단 바 `낙차 콤보: ON/OFF` 버튼으로 세션 동안 끌 수 있다(`withSkyfallEnabled`). OFF 동작은 기존 `clear-without-score` 정책을 유지한다.
- **계약 테스트·문서 동기화**: 낙차 기본 ON에 맞춰 기존 기대값을 갱신하고 연쇄·피날레·토글 계약 테스트를 추가했다. `sim:balance` 하드 게이트 PASS(소프트락 0, 2턴즉사 0, FLOOR 3콤보+ 추락률 0.00%), `typecheck`/`lint`/`format:check`/`test`(101)/`build` 통과.

## `0.2.0` — 2026-12-30 (기본 조작 시간 슬라이더)

> 엔드유저가 기본 조작 시간을 직접 조절할 수 있게 되었으므로 버전 규칙(`b++`, `c=0`)에 따라 `0.1.0` → **`0.2.0`** 으로 올렸다. `[사용자 결정]`(2026-12-30): 기본 조작 시간을 슬라이더로 바꾸고, 범위는 현재 값의 50%부터 최대 400%까지이며 디자인의 통일감을 지킨다.

- **조작 시간 슬라이더 (`TopBar.svelte`, `src/config/move-time.ts`, `src/main.ts`)**:
  - 상단 바 오른쪽에 `조작 시간` 슬라이더를 두었다. 범위는 **50%–400%**, 기본값은 **100%**(`turnDurationMs: 8000` = 8초)이며, 50%는 4초, 400%는 32초다.
  - 슬라이더는 표시 숫자만이 아니라 실제 질주 타이머의 기본 시간에 반영된다. 리더·스킬 보너스 시간은 스케일된 기본값 위에 그대로 더해진다. 이미 시작된 턴의 남은 시간은 유지하고, 다음 이동 시작부터 새 기본 시간을 쓴다.
  - `PROVISIONAL_CONFIG.turnDurationMs`와 `sim:balance`/`sim:run`은 8000ms를 유지한다. 100%에서는 기존과 같이 동작한다.
  - 기존 설정 영속화 패턴이 없어 선택값은 세션 동안만 유지하고, 새로고침하면 100%로 돌아간다.
- **검증**: 슬라이더 계약만 작은 단위 테스트 2건(`tests/move-time.test.ts`)으로 확인했다. 전체 스위트와 15층 시뮬레이션은 이번 변경이 기본 밸런스 수치를 바꾸지 않아 다시 돌리지 않았다.

## `0.1.0` — 2026-12-30 (Slice 7a 슬릭·모던 UI 비주얼 정리)

> 엔드유저 체감 시각 경험 전체가 개편되었으므로 버전 규칙(`b++`, `c=0`)에 따라 `0.0.25` → **`0.1.0`** 으로 올렸다. 전투 규칙·밸런스·유닛 이름·적 대사·6×5 보드·낙차 OFF는 변경하지 않았다(`src/domain/`·`src/config/` 0줄 수정). 사용자 방향(`[사용자 결정]`: 주변 UI 탈채도·슬릭/모던·적 공간 배경 추가·보드 바닥 단차·성인 취향)을 우선 따르고, 구체 색값·채도 하한·형태 토큰 등은 `[Gemini 제안]`을 출발점으로 실제 스크린샷을 보며 조정했다.

- **UI 디자인 토큰·형태 언어·상단 바 (`src/styles.css`, `src/adapters/svelte/card-frames.css`, `TopBar.svelte`, `index.html`, `package.json`)**:
  - 쿨 옵시디언 계층(`#0b0d12` 바탕 / `#131720` 카드 / `#1a202c` 호버 / `rgba(220,227,238,0.11)` 헤어라인 테두리)과 단일 강조색(백금 `#dce3ee` + 저채도 아이스 시안 `#6bb8c9`)으로 정리하고 네온 발광 `box-shadow` 및 `999px` 알약 버튼을 절제된 `3~8px` 각진 모서리로 교체했다.
  - `0.1.0 · PROVISIONAL` 배지와 `취약 런 로드…`/`취약 조합 로드…` 개발 도구는 제거하지 않고, 기본 플레이 화면에서는 숨긴 뒤 `?debug=1`에서만 다시 보이게 했다.
  - 층 진행 표시를 다색 원형 점에서 `Z1/Z2/Z3` 구간 눈금 바(`1F / 15F` 판독 + 완료/현재/중간보스/보스 다이아몬드 눈금, 단일 `44px` 행)로 교체했다.
- **전투 HUD · 파티 독 · 모달 화면 (`BattleHud.svelte`, `PartyDock.svelte`, `CardFrameOrnament.svelte`, `UnitCard.svelte`, `ScoutView.svelte`, `ScoutRosterCard.svelte`, `BonusView.svelte`, `NextFloorPreviewBar.svelte`, `UpcomingBossBanner.svelte`, `SpeechBubble.svelte`)**:
  - **HP 바 슬림화**: 적 HP(`8px`, 뮤트 크림슨 `#b84a52`)·아군 HP(`7px`, 백금 `#dce3ee`, 35%↓ 앰버·20%↓ 크림슨) 수치를 바 위/옆 `tabular-nums`로 분리해 50% 페이즈 임계 눈금과 숫자 겹침 및 `ScoutView` 백금 바 위 흰 글씨 저대비를 함께 해소했다.
  - **유닛 카드**: 5px 금속·무지개 테두리와 장식 리벳/빛 띠/별표를 걷어내고 `1px` 중립 테두리 + 좌측 짧은 `3px` 주/부속성 인디케이터 바로 통일했다. 리더는 `1px` 뮤트 샴페인 골드(`#bfa36f`) 테두리 + 카드 상단 정렬 왕관/`리더` 버튼으로, 진화 A/B는 절제된 `1px` 골드/아이스 시안 상단 헤어라인으로 정리했다.
  - **기믹 배지 & 말풍선**: 15F 보스 밝은 헤일로가 배지 텍스트 뒤로 비치지 않도록 불투명 다크 배경을 적용하고, 앵커 말풍선 상단 하한(`132px`)을 보정했다. 말풍선 4종 색도 옵시디언/크림슨/골드/시안 토큰에 맞췄다.
  - **드래프트/보너스/진화/정찰**: 영입 버튼 3개(`영입하기`)를 밝은 시안 채움 대신 어두운 토널 버튼(호버 시 아이스 시안 점등)으로 바꿨다.
- **3D 구역 배경 · 보드 바닥/베젤 · 각면 보석 · 1구역 적 톤다운 (`src/adapters/three25d/zoneBackdrop.ts`, `zoneTheme.ts`, `constants.ts`, `materials.ts`, `boardView.ts`, `boardOverlay.ts`, `boardOverlayLines.ts`, `enemyView.ts`, `rouletteRingPool.ts`, `hazardView.ts`, `timeStopOverlay.ts`, `tools/blender/build_gems.py`, `build_board.py`, `enemies/{golem_stone,gear_hazard,boss_colossus,z2_phase_prism,z2_circuit_warden}.py`)**:
  - **좌측 적 공간 구역별 배경(`ZoneBackdrop3D`)**: 채도 15% 이하·명도 10~22%의 저대비 GLSL 건축 실루엣 + 안개/광선을 3구역 모두에 추가했다(1구역 `석조 회랑` 현무암 기둥·아치·미스트·사선 광선 / 2구역 `정밀 기관실` 다크 스틸 아치·하부 앰버 반사광+회전 황동 링 / 3구역 `천칭 첨탑` 인디고 모놀리스 첨탑·수직 백금 광선).
  - **보드 바닥 단차 & 무광 베젤**: 바닥 체크를 `#0b0d12` 바탕과 구분되는 저대비 다크 슬레이트(`#181d27`/`#1e2431` 등, `MeshStandardMaterial` 무광)로 조정하고, 보드 외곽의 시안/보라 발광 띠를 제거해 무광 건메탈·황동·티타늄 베젤 + 슬림 `0.036` 타이머 라인(백금/아이스 시안/앰버/크림슨)으로 바꿨다.
  - **6속성 각면 보석 & 1구역 적 재질**: `build_gems.py`에서 불꽃(각진 불꽃 다이아몬드)과 회복(직선 각면 기하학 하트)을 정제하고, 6속성 팔레트(`#d44740`/`#3f8cc7`/`#3ca670`/`#d8be6e`/`#8b5ec4`/`#d06a89`)와 Three.js 재질(`clearcoat 1.0→0.34`, `roughness 0.19~0.34`, `metalness 0.08~0.14`)로 사탕 광택을 줄여 색상·실루엣 구분을 유지했다. 1구역 석재 기단·골렘·기어·거상 및 2구역 아머의 밝은 금색/베이지도 현무암·건메탈·앤틱 브라스(`#9e8758`)로 톤다운했다.
  - `pnpm run assets:build` 재빌드·Meshopt 압축 결과: 28종 GLB **`12.86 MB` → `2.91 MB` (`-77.4%`)**.
- **시각 리뷰 후속 (`0.1.0` 유지)**: Gemini Neon 피드백을 반영해 정찰 보드를 6속성 실루엣 SVG와 `3px` 호박/크림슨 전선으로 바꾸고, 정찰 출격·드래프트 영입 버튼 대비와 리더 `리더` 버튼을 키웠다. 전투 요약 바와 활성 리더 버튼에 남아 있던 `LEADER` 표기도 `리더`로 맞췄다. 보드 바닥은 `#1b212d`/`#212836` 근처로 올려 바탕과 단차를 유지하고, 전투 전선은 두꺼운 에너지 리본·작은 끝단·연속 구간당 남은 턴 배지 1개로 정리했다. 잠금 아이콘은 칸 우측 하단으로 옮기고, `준비`·조작 힌트 대비를 올렸다. 기믹 배지는 단색 선 SVG, 드래프트 속성 칩은 어두운 토널, 적 이름은 배지와 겹치는 괄호 속성을 표시에서만 뺐다. 정찰 범례는 점+텍스트로 바꾸고, 1구역 배경 기둥·안개 깊이를 조금 올렸다. 1구역 골렘 모델은 그대로 두었다.
- **검증 & 스크린샷**: `format:check`, `typecheck`, `lint`, `test`(21파일 97테스트), `build` 전부 `EXIT 0`, 헤드리스 Chrome 콘솔 에러 `0건`, 대표 3장(`screenshots/slice-7a-01-zone1-battle.png` ~ `03-scout.png`). 이 환경의 15F 시뮬레이션 계약은 기본 5초 제한을 넘겨 `vite.config.ts` 테스트 제한을 `30s`로 두었다.

## `0.0.25` — 2026-12-29 (Slice 6c 프로토타입)

> 사용자 결정(2026-12-29: *"어떤 조합에서도 불합리하게 약하거나 힘들다는 느낌이 들지 않게 한다"*, 승인된 15층·16기·5F/10F 진화·유물 보류·6×5 보드·낙차 기본 OFF·순우리말 2~4자 이름·함축 대사·느낌표 금지) 및 `[Gemini 제안]` 기반의 **Slice 6c**(15층/3구역 `sim:run`·`sim:balance` 지표 확장 · `11~15F` 취약 런 북마크 브라우저 연결 · `10F` 독 통로 해제 및 3구역/15F 보정 · 유닛 4기 차별화 · 기본 10시드 + 독립 30시드 이중 검증) 수직 슬라이스다. 다른 유닛 숨김/드래프트 축소, 기존 하드 게이트/진단 기준 완화, 봇 평가 왜곡, 유물 추가, 6c 이후 작업은 하지 않았다.

- **`sim:run` / `sim:balance` 15층·3구역 지표 확장 (`src/sim/run/run-policy-types.ts`, `run-battle-driver.ts`, `run-runner.ts`, `run-diagnostics.ts`, `run-aggregate.ts`, `cli-run.ts`, `src/sim/balance-zone3.ts`, `src/sim/cli.ts`)**:
  - `sim:run`: 구역 난이도 절벽 비교를 `Z1 vs Z2`에서 **`Z1 vs Z2 vs Z3`**(`Z2/Z1`, `Z3/Z2`, `Z3/Z1`)로 확장하고, **11F 진입 즉사 하드 게이트 8번(`no-zone3-entry-death`)**, **15F 진행 및 2페이즈 전환율 추적(`phaseTransitionTriggered`)**, **10F 2차 진화 상위 조합 요약**을 추가했다(기존 하드 게이트 1~7번과 진단 기준 미완화).
  - `sim:balance`: 기존 1800시나리오 매트릭스와 진단 경고 4건을 그대로 보존하고, 실전 `11~15F` 층 프리셋(`resolveFloorEnemyPreset`) 및 15F 50% 페이즈 전환 도달률을 점검하는 보조 진단(`runZone3BalanceDiagnostic`)을 추가했다.
- **독립 30시드 `10F` 패배 2건 원인 규명 및 설정 데이터 보정 (`src/config/floors.ts`, `src/config/floors-zone3.ts`, `src/config/units.ts`, `src/config/units-new.ts`)**:
  - **원인**: `10F`(`과부하 거상 (암)`)의 중앙 `tape` `(1,2)-(2,2)`와 `wire` `(1,3)-(2,4)` 봉쇄선 직하에 `poison` `(3,2)-(3,3)`이 배치되어 있고 `hazardScriptOverride`가 없어 `combo_hazards`의 중앙 방해 스크립트가 누적됐다. 그 결과 `WORST_DRAFT_NO_COUNTER × SKILLED`에서 `s111`/`s1555`가 턴당 독 `19~38`타(한 턴 HP 120→81 급락)를 맞고 4턴 만에 패배했다.
  - **`10F` 보정**: 초기 독 좌표를 중앙 통로에서 외곽 하단 `(4,0),(4,2)`로 이동하고 10F 전용 외곽 순환 `hazardScriptOverride`(`roulette`/`lock`/`poison`)를 명시했다.
  - **3구역(`11~15F`) 보정**: `11F`(`17500 → 20500` + `COMBO_ABSORB 4/2T`), `12F`(`18500 → 21500`), `14F`(`20500 → 23000`), `15F` 최종 보스(`24000 → 28000` + 1페이즈 `RESOLVE 0.5`). 2페이즈 사양(`50%` 암 전환·`빛 흡수 2T`+`5C↓ 흡수 2T`)과 `6×5`·낙차 OFF는 유지.
  - **유닛 4기 차별화(각 A진화 아래 유지, 샌드박스 `control` 프리셋 무수정)**: `밀물`(`cd 4 → 3`), `매듭`(런 풀 한정 `cd 4 → 3`), `그늘숲`(`baseAtk 175 → 190`, `BRUSH_PAINT wood 6s → 6.5s`), `빛갈래`(`unlockAll: true`, `cd=3` 유지).
- **조정 전/후 실측 요약 (기준 미완화)**:
  - **기본 10시드 `sim:run` (80런)**: 전 `80/80` 클리어·게이트 7종 PASS(`SCOUT 39.4T <= NO_SWAP 44.3T & WORST 69.65T`, `Z1 2.61 / Z2 3.78 / Z3 3.67`, `15F 5.74T`·2페이즈 `62.5%`) → 후 **`80/80` 클리어·게이트 8종 PASS**(`SCOUT 41.3T <= NO_SWAP 46T & WORST 65.4T`, `Z1 2.61 / Z2 3.70 / Z3 3.83`, `Z2/Z1 1.42x`, `Z3/Z2 1.04x`, `Z3/Z1 1.47x`, `11F 2.31T` 최저HP `85%`, **`15F 6.34T`·2페이즈 `80/80 = 100.0%`**, `SCOUT` 진화 `A=20/B=20`). 진단 경고 2건 유지: `전체 1.0x 321/4054턴 (7.9%)`, 10시드 미출전 `[proto-moss-scribe(0/22), proto-crimson-smelter(4/30)]`.
  - **독립 30시드 `sim:run` (240런)**: 전 `238/240` 클리어·패배 2·`EXIT 1`(Gate 2 `28/30=93.3%` FAIL, Gate 4 `WORST` 클리어율 `0.933<1` FAIL, `10F` 최저HP `0%`, `밀물 0/84=0%`) → 후 **`240/240` 클리어·패배 0·`EXIT 0`·게이트 8종 PASS**(`SCOUT 42.82T <= NO_SWAP 47.15T & WORST 67.15T`, `Z1 2.64 / Z2 3.91 / Z3 3.80`, `10F` 최저HP `47%`·패배 `0`, **`15F 6.14T`·2페이즈 `238/240 = 99.2%`**, `SCOUT` 진화 `A=60/B=60`, **죽은 유닛 `0기` — 16기 전원 활성**: `밀물 0/84→11/75(15%, 출전7)`, `그늘숲 19/85(출전7)→23/76(30%, 출전23)`, `매듭 13/94→17/90(19%, 출전13)`, `빛갈래 20/84→22/83(27%, 출전22)`, `가늠 44/188→46/182(25%, 출전33)`). 진단 경고 1건 유지: `전체 1.0x 1037/12425턴 (8.3%)` (`3콤+ 1.0x 0/11287턴`).
  - **`sim:balance` (5시드 1800시나리오 + 3구역 보조 진단)**: 기존 1800시나리오 동일(`EXIT 0`, 하드 게이트 PASS, 진단 경고 4건 유지 — 밸런스 통과 아님). 3구역 보조 진단: `11F 3.43T / 12F 3.07T / 13F 7.30T / 14F 5.03T / 15F 8.60T`, `30/30` 클리어, `15F` 2페이즈 `30/30 (100.0%)`.
- **11~15F 취약 런 북마크 & 테스트·문서·스크린샷**:
  - `src/config/bookmarks.ts`: `15F`(`s1337 WORST BASELINE`), `13F`(`s1337 RANDOM BASELINE`), `12F`(`s3141 WORST BASELINE`), `10F`(`s4242 WORST SKILLED`), `3F`(`s5555 WORST SKILLED`)로 갱신해 브라우저 `취약 런 로드…` 드롭다운에서 11~15F를 직접 열 수 있게 연결했다.
  - `tests/slice6c.contract.test.ts` 추가(총 **21파일 97테스트 통과**), `package.json`(`0.0.25`), `index.html`, `TopBar.svelte`(`Slice 6c · PROVISIONAL`), `README.md`, `AGENTS.md`, `docs/04-units-evolutions-balance.md`, `docs/07-decisions-and-open-questions.md`, `screenshots/README.md`, `screenshots/slice-6c-01-draft-adjusted-units.png`~`slice-6c-03-15f-boss-battle.png`.

## `0.0.24` — 2026-12-29 (Slice 6b 프로토타입)

> 사용자 결정(2026-12-29 09:52 ET 성인·슬릭·모던 아트/대사, 16:35 ET 승인된 15층 확장·16기·5F/10F 진화·6×5 보드·낙차 OFF·유물 보류, 17:18 ET 순우리말 2~4자 이름·함축 대사·느낌표 금지) 및 `[Gemini 제안]` 기반의 **Slice 6b**(3구역 `천칭 첨탑` 2.5D 테마 · 하이폴리곤 3구역 적 2종 + 15F 부유 모놀리스/프리즘 코어 최종 보스 GLB · 15F 50% 페이즈 전환 코어 발광 전환 · 1~3구역 지연 로딩/프리페치 및 GPU 리소스 정리 점검 · 15F HP 표시 점검) 수직 슬라이스다. 15층 밸런스 튜닝(6c)은 범위 밖이며, `src/domain/`·`src/domain/run/`·sim 기준·하드 게이트는 수정하지 않았다.

- **0. 15F 보스 HP 표시 점검 (버그 아님 확인, 로직 무수정)**:
  - `screenshots/slice-6a-03-15f-boss-after-phase.png` 확대본 및 실제 브라우저 검증(`data-role="enemy-hp-text"` vs `enemy.hp / enemy.maxHp`)에서 `2664 / 24000`(5자리)으로 정상 표시됨을 확인했다(`15F enemyMaxHp = 24000`, 피해 `-21,336` → `24000 - 21336 = 2664`). 50% 임계선(`phase-pin-line`)이 `/`와 `24000` 부근을 지나 작게 볼 때 오독될 수 있었던 것이며, HP 로직은 변경하지 않았다.
- **3구역(`천칭 첨탑`, 11~15F) 2.5D 테마 (`src/adapters/three25d/zoneTheme.ts`, `src/ports/renderer.ts`, `tools/blender/build_board.py`)**:
  - 1구역(`석조 회랑`, 석재·청백 림), 2구역(`정밀 기관실`, 흑요석·황동·앰버 림)과 구분되는 3구역 테마 추가: 무광 티타늄·깊은 인디고·유리 프리즘 기단(`enemy_pedestal_z3.glb`), 브러시드 티타늄·인디고 보드 베젤 및 미세 눈금 각인/보라 코너 인레이(`board_frame_z3.glb`), 차가운 백금/아이스 림 라이트(`0xcbe8ff`) + 보라 포인트 바운스(`0x8b5cf6`), 배경 저불투명 회전 링. 우측 6×5 보드 내부 격자는 저채도 다크 슬레이트(`0x222938` / `0x161b26`)를 유지해 6속성 보석 가독성을 지킨다.
- **3구역 전용 하이폴리곤 GLB 3종 & 15F 페이즈 전환 코어 발광 (`tools/blender/enemies/z3_*.py`, `build_enemies.py`, `src/adapters/three25d/constants.ts`, `enemyArchetype.ts`, `enemyView.ts`, `materials.ts`)**:
  - `FLOOR_ENEMY_MODEL_MAP`의 11~15F 임시 재사용 모델을 전용 GLB로 교체: `11F/14F` `enemy_z3_prism_arbiter.glb`(압축 후 `164.4 KB`), `12F/13F` `enemy_z3_veil_sentinel.glb`(`331.8 KB`), `15F` 최종 보스 `enemy_z3_boss_monolith.glb`(`307.4 KB` — 부유 무광 티타늄 모놀리스 쌍 + 다면 유리 프리즘 코어, 과장된 얼굴 없음). 3종 모두 `Idle`/`Telegraph`/`Hit`/`Defeat` 4상태 NLA 클립과 `speech_anchor`를 포함한다.
  - `enemy_z3_boss_monolith`는 HP 50% 페이즈 전환 시 프리즘 코어·심부·외곽 림이 백금/빛(`#e0f2fe`/`#67e8f9`)에서 짙은 자수정/어둠(`#7c3aed`/`#c084fc`, 림 `0xa78bfa`)으로 바뀌며, 전환 직후 `telegraph`(`턴 1`)에서도 보라 발광이 붉은색에 덮이지 않도록 유지했다.
  - `pnpm run assets:build` Meshopt 압축 결과: 전체 **28종 GLB** 압축 전 **`12.87 MB`** → 압축 후 **`2.91 MB` (`-77.4%`)**.
- **1~3구역 지연 로딩/프리페치 & GPU 리소스 정리 점검 (`src/adapters/three25d/assetLoader.ts`, `boardView.ts`, `enemyView.ts`, `three25dRenderer.ts`)**:
  - `ASSET_LOAD_TIERS.zone3`(5파일) 분리 및 `core` → `zone1Extra` → `zone2` → `zone3` 순차 백그라운드 프리페치(단일 취소 가능 타이머, `ensureZoneLoaded(3, ...)` 즉시 로드 및 중복 요청 방지). `BoardView3D.ensureBoardTiles`의 치수 변경 시 기존 `tileGeo` dispose 보강, `EnemyView3D`의 `disposeClonedMaterials` + `mixer.uncacheRoot` 유지.
  - 헤드리스 Chromium 실측: 초기 1F 진입 시 `zone2`/`zone3` 미로드 확인, `1F→6F→11F→15F` 2회 왕복 시 `geometries 336↔338`, `textures 23` 고정(누수 없음), 콘솔 에러 `0건`.
- **테스트·버전·문서·스크린샷 동기화**:
  - `tests/slice5c.contract.test.ts` 갱신 및 `tests/slice6b.contract.test.ts` 추가(11~15F 3구역 모델 매핑, 1·2·3구역 테마 분기, 3구역 GLB 매니페스트/`EXT_meshopt_compression`/4클립/`speech_anchor`, 6×5 보드·낙차 OFF·느낌표 없는 대사; `vite.config.ts`에 `assetsInclude: ['**/*.glb']` 추가) — 총 **20파일 92테스트 통과**.
  - `package.json`(`0.0.24`), `index.html`, `TopBar.svelte`(`Slice 6b · PROVISIONAL`), `src/config/floors-zone3.ts` 주석, `README.md`, `AGENTS.md`, `docs/05-audiovisual.md`, `docs/06-tech-stack-and-architecture.md`, `docs/07-decisions-and-open-questions.md`, `screenshots/README.md`, `screenshots/slice-6b-01-zone3-battle.png`~`slice-6b-03-15f-boss-after-phase.png`.
- **검증 결과 (기준 미완화, 15층 밸런스 튜닝은 6c)**:
  - `typecheck`/`lint`/`format:check`/`test`/`build`: 전부 `EXIT 0`.
  - `sim:balance`(5시드 1800시나리오): `EXIT 0`, 하드 게이트 PASS, 기존 진단 경고 4건 유지(밸런스 통과 아님).
  - `sim:run`(10시드 80런, 15층): `EXIT 0`, 80/80 클리어, 하드 게이트 7종 PASS, 기존 진단 경고 2건 유지(`전체 1.0x 321/4024턴`, 미출전 `proto-moss-scribe`).

## `0.0.23` — 2026-12-29 (Slice 6a 프로토타입)

> 사용자 결정(2026-12-29 16:35 ET 승인된 15층 확장 · `1/3/6/8/11/13F` 드래프트 · `2/4/7/9/12/14F` 보너스 · `5/10F` 보스 후 A/B 진화 · 6×5 보드·낙차 기본 OFF·유물 보류, 17:18 ET 순우리말 2~4자 이름·함축 대사·느낌표 금지) 및 `[Gemini 제안]` 기반의 **Slice 6a**(10F 진화 후 11F `SCOUT` 전이 · 11~15F 3구역 런 흐름 · 13/14F 15F 보스 예고 중복 제거 · 15F 최종 보스 HP 50% 페이즈 전환 및 임계 눈금 · 15층 상단 진행 바 `Z1/Z2/Z3`) 수직 슬라이스다. 3구역 전용 3D 아트/모델(6b)과 15층 밸런스 튜닝(6c)은 범위 밖이다.

- **10F 진화 → 11F `SCOUT` 전이 (`src/config/floors.ts`, `src/config/floors-zone3.ts`)**:
  - 기존 `run-evolution.ts` / `run-rewards.ts`의 동적 최종 층 판정(`floorIndex >= floors.length - 1`)에 따라 15층 구성에서 10F 보스 격파 후 A/B 진화 선택(및 진화 가능 유닛 없음 폴백 `BONUS_REWARD`)이 `RUN_VICTORY` 대신 `11F SCOUT`으로 이어진다. 5F 진화 유닛이 10F 후보에서 제외되는 기존 규칙을 그대로 유지했다.
- **11~15F 3구역 추가 (`src/config/floors-zone3.ts`, `src/adapters/three25d/constants.ts`)**:
  - 빛·어둠 속성 중심, 기존 7종 방해 기믹 조합(새 방해 종류 없음), 기존 1·2구역 3D 적 모델 임시 재사용: `11F 순환 심판체 (빛)`(`draft_3`, 룰렛+잠금+전선, `17,500`), `12F 암막 포식체 (암)`(`bonus_choice`, 초암흑+구름+독, `18,500`), `13F 경계 차단기 (빛)`(`mid_boss`·`draft_3`, 콤보 흡수+무효+테이프+잠금+룰렛, `20,000`), `14F 굴절 중계체 (암)`(`bonus_choice`, 빛 흡수+전선+룰렛, `20,500`), `15F 천칭 최종체 (빛)`(`boss`·`none → RUN_VICTORY`, 진화 없음, `24,000`).
- **15F 최종 보스 HP 50% 페이즈 전환 (`src/domain/enemy-phase.ts`, `src/domain/types.ts`, `src/domain/reducer.ts`, `src/domain/turn.ts`, `src/adapters/three25d/enemyView.ts`)**:
  - 순수 결정론적 `applyEnemyPhaseTransition()` 추가: HP가 50% 이하가 되면 1회 한정으로 빛→암 전환, 이름·기믹 교체(`빛 흡수 2T` + `5C↓ 흡수 2T`), 비치사 보드 변조(`룰렛`+`초암흑`), `ENEMY_PHASE_CHANGED` 및 함축 대사 `'결이 바뀐다.'`(느낌표·직접 설명 금지)를 발생시킨다. 전환 턴에는 신규 기믹 턴 수가 바로 차감되지 않도록 보존하고(`phaseTransitionedThisTurn`), 예고 없는 즉사/추가 공격/전환 피해를 배제했다. 전환 턴의 `telegraph` 대사가 페이즈 전환 대사를 덮어쓰지 않도록 보존했다.
  - HP 바 상·하단 50% 임계 눈금(`phase-pin`, 전환 전 골드/전환 후 보라) 및 `2페이즈` 배지 추가(`BattleHud.svelte`, `src/styles.css`).
- **보스 2층 전 예고 & 15층 상단 진행 바 (`src/domain/run/run-battle-bridge.ts`, `src/adapters/svelte/formatters.ts`, `TopBar.svelte`, `src/styles.css`)**:
  - `getUpcomingBossPreview()`가 `phaseTransition`의 방해/속성 전환 정보(`50% 암 전환`)를 포함하도록 확장했다. `13F`(2층 전) 드래프트/정찰 및 `14F` 정찰에 15F 보스 예고를 표시하며, `14F` 보너스 화면에서는 `NextFloorPreviewBar`와 중복되는 `UpcomingBossBanner`를 기존 규칙대로 생략한다.
  - 상단 진행 바를 15층(`Z1`/`Z2`/`Z3`)으로 확장하고 `1280×720`에서 1F·10F·15F 모두 **단일 46px 행**(줄바꿈·잘림·가로 스크롤 0)으로 유지했다.
- **실측 결과 (기준 미완화, 15층 밸런스 튜닝은 6c)**:
  - `sim:run`(10시드 80런, 15층): `EXIT 0`, **80/80 클리어**, 하드 게이트 7종 **PASS** (`SCOUT 39.4T <= NO_SWAP 44.3T & WORST 69.65T`, `WORST×SKILLED 15F 10/10`, `3콤+ 1.0x 0/3660턴`, `Z2/Z1 1.45x`, `11~15F` 평균 `2.04/2.01/5.86/2.70/5.74T`). 기존 진단 경고 2건(`전체 1.0x 321/4024턴`, 미출전 `proto-moss-scribe`) 유지.
  - `sim:balance`(5시드 1800시나리오): `EXIT 0`, 하드 게이트 **PASS**, 기존 진단 경고 4건 유지(밸런스 통과 아님).
- 테스트·버전·문서·스크린샷 동기화: `tests/slice6a.contract.test.ts` 추가 및 기존 10층 계약 테스트 갱신(총 19파일 88테스트), `src/dev/runDebugHook.ts`(`stepOneTurn` 추가), `package.json`(`0.0.23`), `index.html`, `TopBar.svelte`(`Slice 6a · PROVISIONAL`), `README.md`, `AGENTS.md`, `docs/02-run-and-deck.md`, `docs/04-units-evolutions-balance.md`, `docs/07-decisions-and-open-questions.md`, `screenshots/README.md`, `screenshots/slice-6a-01-10f-evolve-to-11f.png`, `screenshots/slice-6a-02-15f-boss-before-phase.png`, `screenshots/slice-6a-03-15f-boss-after-phase.png`.

## `0.0.22` — 2026-12-29 (Slice 5e 프로토타입)

> 사용자 결정(2026-12-29: *"어떤 조합에서도 불합리하게 약하거나 힘들다는 느낌이 들지 않게 한다"*, 유물 보류·6×5 보드·낙차 기본 OFF·10F 보스 후 A/B 진화→`RUN_VICTORY`·순우리말 2~4자 이름·함축 대사 유지) 및 `[Gemini 제안]` 기반의 **Slice 5e**(유닛 선택 밸런스 진단 · 유닛 4기 차별화 보정 · 봇 평가 버그/편향 수정 · 10층 5속성 균형 배치 · 독립 30시드 검증) 수직 슬라이스다. 다른 유닛을 숨기거나 드래프트 선택지를 줄이지 않았으며, 기존 하드 게이트/진단 기준 완화와 15층 확장은 하지 않았다.

- **유닛 성능·역할 차별화 (`src/config/units.ts`, `src/config/units-new.ts`, `src/config/evolutions-new-a.ts`)**:
  - `벼림`(`proto-crimson-smelter`): 가로 1줄 `LINE_CONVERT`에 `unlockTarget: true` 추가·`cd 3 → 2`, 리더 저점 `3콤+ ×1.9 → ×2.2`·`5개+ ×2.6 → ×2.8`·`가로 1줄 ×4.2/+1C → ×4.4/+2C`(`겹벼림 A`는 2줄 잠금 해제·`5개+ ×3.0`·`3콤+ ×2.3`으로 상향 계단 유지). 실측: `노을→벼림` 상시 교체 `SKILLED` `39.50T → 27.40T`(`-12.1T`, 스타터 대비 `-0.70T`).
  - `검은창`(`proto-void-lancer`): `BYPASS_ABSORB` `cd 4 → 3` (스타터 `너울` `cd=4`와 차별화, `꿰뚫는창 A` `2T cd=3` 아래 유지).
  - `그늘숲`(`proto-moss-scribe`): `BRUSH_PAINT wood 6s` `cd 3 → 2` (스타터 `노을` `5s cd=3` 대비 고속 독 정화 붓질, `깊은숲 A` `7s cd=2` 아래 유지).
  - `밀물`(`proto-tide-aegis`): `baseAtk 145 → 165` (스타터 `볕담` `130`과 역할 중복 구간 화력 보정, `큰밀물 A` `185` 아래 유지).
- **10층 5속성 균형 배치 (`src/config/floors.ts`)**:
  - 기존 10층(`암 5, 빛 2, 목 2, 물 1, 불 0`)에서 드래프트 직후 4개 층(`2/4/7/9F`)과 `10F` 보스가 전부 `암`/`빛`이어서 `불`·`목`·`물` 유닛이 2× 유리 구간을 전혀 얻지 못하던 편중을 해소: `2F 봉인 기체 (불)`, `4F 고압 톱니기 (물)`, `7F 장갑 중추체 (목)` `enemyAttrOverride` 추가(전 10층: `불 1, 물 2, 목 3, 빛 1, 암 3`; 드래프트 직후: `불, 물, 목, 빛`; `sim:balance`용 `PROVISIONAL_ENEMY_PRESETS` 무수정).
- **봇 평가 버그/편향 수정 (`src/sim/run/run-scout-eval.ts`, `src/sim/run/run-policies.ts`, `src/sim/profiles.ts`)**:
  - `scoreSubForScout`: `cd<=2 (+0.7)`, `cd===3 (+0.3)` 쿨타임 가동률 반영.
  - `pickDraft`: `nextFloor 1.25 / bossFloor 1.1` → `1.4 / 0.55` 현실화, `scoreLeaderForScout` 기반 리더 승격 이득(`×0.65`) 반영, `skillToolKey` 도입으로 `LINE_CONVERT:row` vs `LINE_CONVERT:square_3x3`·`BRUSH_PAINT:fire` vs `wood` 중복 페널티 오탐 제거.
  - `profiles.ts`: `buildGoalsForProfile`가 하드코딩 `leaderSkill.id` 대신 `HEAL_MATCH`/`ANY_SHAPE` 티어 조건을 읽고, `pickSkilledSkillSlot`이 `LINE_CONVERT` 및 잠금 중 `ROTATE_RESET_OR_FREE_HOVER`를 발동하도록 보완.
- **실측 결과 (기준 미완화)**:
  - `sim:run` (기본 10시드 80런): **80/80 클리어**, 하드 게이트 7종 **PASS** (`SCOUT 28.15T <= NO_SWAP 29.8T & WORST 38.55T`, `Z2/Z1 1.47x`, `3콤+ 1.0x 0/2259턴`, `SCOUT SKILLED 25.50T / 최종 HP 114.2`). 활성 비스타터 `9기 → 11기`: `밀물 5→75%`, `검은창 0→44%`, `벼림 0→14%`, `돌개 11→31%`, `새벽 100→38%`. 유일한 미선택 `그늘숲(0/10)`은 해당 10시드에서 `3F(4F·5F 물)`에 0회 제시된 표본 편차이며(`1F:2, 6F:4, 8F:4`), 독립 30시드(60런) 교차 검증에서 **비스타터 12기 전원 활성**(`그늘숲 7/46=15%`, `매듭 5/55=9%`, `가늠 30/160=19%`, `밀물 11/47=23%`, `빛갈래 12/49=25%`, `벼림 16/52=31%`, `검은창 16/46=35%`, `멎음 16/46=35%`, `돌개 40/80=50%`, `서리 22/43=51%`, `먹돌 40/64=63%`, `새벽 25/32=78%`)을 확인했다.
  - `sim:balance` (5시드 1800시나리오): 하드 게이트 **PASS**, 진단 경고 4건 동일 유지(`FLOOR 1.0x 149/2656턴` 전부 `0~2콤보`, `3콤+ 1.0x 0/2476턴`; `TTK 4.30x / DPS 4.26x`는 의도적 `weak` 파티 vs `absorb_resolve`).
- 테스트·버전·스크린샷 동기화: `tests/slice5e.contract.test.ts` 추가(총 18파일 82테스트), `package.json`(`0.0.22`), `index.html`, `TopBar.svelte`(`Slice 5e · PROVISIONAL`), `README.md`, `AGENTS.md`, `docs/04-units-evolutions-balance.md`, `docs/07-decisions-and-open-questions.md`, `screenshots/README.md`, `screenshots/slice-5e-01-draft-adjusted-units.png`, `screenshots/slice-5e-02-scout-7f-wood.png`.

## `0.0.21` — 2026-12-29 (Slice 5d 프로토타입)

> 사용자 결정(2026-12-29: *"어떤 조합에서도 불합리하게 약하거나 힘들다는 느낌이 들지 않게 한다"*, 10층 우선 밸런스 검증 후 15층 확장, 6×5 보드·낙차 기본 OFF·유물 보류·10F 보스 후 A/B 진화→`RUN_VICTORY`, 17:18 ET 순우리말 이름·함축 대사 유지) 및 `[Gemini 제안]` 기반의 **Slice 5d**(10층 런 하네스 10시드 확장 · 16기 제시/선택/출전 감사 · 5F/10F 진화 A/B 편향 해소 · `sim:balance` 진단 4건 원인 규명 · 9F 데이터 기반 보정 · 10F 취약 북마크 브라우저 검증) 수직 슬라이스다. 15층 확장과 기존 하드 게이트/진단 기준 완화는 하지 않았다.

- **`sim:run` 10층·10시드 확장 및 10F 규모 하드 게이트 (`src/config/balance.ts`, `src/sim/run/run-policy-types.ts`, `run-runner.ts`, `run-diagnostics.ts`, `run-aggregate.ts`, `cli-run.ts`)**:
  - `PROVISIONAL_RUN_SEEDS` 10시드(`[1001, 2025, 4242, 7777, 9999, 1337, 3141, 5555, 6868, 8642]`) 기본 적용(총 **80런**; `sim:balance`는 기존 5시드 유지).
  - 4회 드래프트(`1/3/6/8F`), 5F/10F 진화, 2구역 룰렛(`6/8/10F`), 10F 보스 후 진화→`RUN_VICTORY`를 검증.
  - **16기 유닛 제시/선택/출전 통계**, **층별(1~10F) 전투 중 최저 HP 및 1~5F vs 6~10F 구역 난이도 절벽 지표**, **5F/10F 분리 A/B 진화 집계**를 추가하고 `dead-units` 하드코딩 문구(`5시드`/`10기`)를 동적화.
  - 기존 하드 게이트 5종·진단 기준을 완화하지 않고 10층 규모 하드 게이트 2종(`6. 6F 진입 즉사 0건`, `7. 런 내 3콤보+ 1.0x 추락률 ≤ 3%`)과 진단 1종(`5. 구역 난이도 절벽 Z2/Z1 ≤ 2.0x`)을 추가.
- **런 봇 평가 버그 및 10F 진화 폴백 수정 (`src/sim/run/run-policies.ts`, `src/sim/run/run-scout-eval.ts`)**:
  - 10F 진화 시 `nextFloorPreview`/`bossFloorPreview`가 `null`이라 `SCOUT`과 `WORST`가 모두 `eligibleUnitIds[0]:A`를 고정 반환하던 버그를 `currentFloorPreview`(10F 보스) 평가로 수정.
  - `scoreSubForScout`에서 Slice 5b 신규 스킬(`LINE_CONVERT` 속성 상성·버스트, `ROTATE_RESET_OR_FREE_HOVER` 변환 속성·독 부유, `HAZARD_PAUSE` 상시 방해·룰렛 정지) 누락을 보완하고 `TIME_SCALE` 중복 가산에 상한(`4.8`)을 두어 편향 제거.
  - 결과: `SCOUT` 평균 총 턴이 `NO_SWAP`보다 실제로 단축됨(`28.4T < 29.4T`, `SKILLED` `26.30T` vs `28.10T`), 죽은 유닛 `6기 → 3기`(`매듭` 53%, `먹돌` 45%, `돌개` 11%, `밀물` 5% 활성; 남은 3기 `그늘숲`·`검은창`·`벼림`은 모두 `제시 후 미선택` — 속성 분포·스타터 중복 원인), `WORST` 5F/10F 모두 비최적 진화 경로 검증(`5F: A=0/B=20, 10F: A=18/B=2`), `SCOUT` 진화 `A=20/B=20`(`5F: A=20/B=0, 10F: A=0/B=20`).
- **9F 데이터 기반 보정 (`src/config/floors.ts`, `src/config/bookmarks.ts`)**:
  - 10시드 실측에서 `9F`(`절연 과부하체 (빛)`, `16000 HP`, `COMBO_ABSORB 5/3T`)가 `WORST 9.50T`(전체 `6.59T`)로 10F 보스(`5.95T`/`5.30T`)를 역전하는 현상을 확인해 **`13000 HP` · `COMBO_ABSORB 4/2T`**로 보정 → `9F` 전체 평균 `5.26T`(`SCOUT 3.85T`, `WORST 7.95T`), `Z2/Z1 1.59x → 1.49x`.
  - `PROVISIONAL_WEAK_RUN_BOOKMARKS`를 10시드 결과 상위 5건(`10F` 2건 + `3F` 3건)으로 갱신.
- **검증 및 `sim:balance` 진단 4건 원인 규명**:
  - `sim:balance`(5시드 1800시나리오): 하드 게이트 **PASS**, 진단 경고 4건 유지(기준 미완화). `FLOOR 1.0x` 149턴은 **전부 `0~2콤보` 턴**(`c=0:3, c=1:34, c=2:112`, `3콤+ 1.0x = 0/2476턴`). `TTK 4.30x / DPS 4.26x`는 의도적 취약 파티 `weak`(ATK 110·부속성 없음·불 2기 중복·카운터 없음) vs `absorb_resolve`(불 흡수+근성)에서 발생하며, `default+control` 기준 `absorb_resolve BASELINE`은 `1.70x / 1.67x`.
  - `tests/run-sim.test.ts`: 10F 결정론(4드래프트·2진화·`offeredUnitIds`), 불가능한 10F 보스 하드 게이트 FAIL, `PROVISIONAL_WEAK_RUN_BOOKMARKS` 전원 결정론적 리플레이 계약 테스트 보강(총 17파일 78테스트 통과).
  - 헤드리스 Chrome 검증: 10F 취약 북마크 2건(`WORST`/`SCOUT`) 드롭다운 로드 → 덱 스왑 → 10F 격파 → 최종 진화 → `RUN_VICTORY`, 1~10F 전체 런 완주(콘솔/런타임 에러 0건).
- 문서·버전·스크린샷 동기화: `package.json`(`0.0.21`), `TopBar.svelte`(`Slice 5d · PROVISIONAL`), `README.md`, `AGENTS.md`, `docs/04-units-evolutions-balance.md`, `docs/07-decisions-and-open-questions.md`, `screenshots/README.md`, `screenshots/slice-5d-01-bookmark-10f-scout.png`, `screenshots/slice-5d-02-10f-victory.png`.

## `0.0.20` — 2026-12-29 (Slice 5c 프로토타입)

> 사용자 결정(2026-12-29 09:52 ET 성인·슬릭·모던 아트/대사, 16:35 ET 10층·16기·5F/10F 진화·6×5 보드, 17:18 ET 순우리말 유닛명·함축 대사) 및 `[Gemini 제안]` 기반의 **Slice 5c**(2구역 2.5D 비주얼 차별화 · 하이폴리곤 2구역 적 2종 + 10F 아스트롤라베 보스 GLB · 룰렛 본 연출 · GLB Meshopt 압축 및 구역별 지연 로딩) 수직 슬라이스다. 전투 규칙·수치·밸런스·보상 배치·유닛 이름은 변경하지 않았고, 10층 밸런스 튜닝(5d)은 범위 밖이다.

- 2구역(`정밀 기관실`, 6~10F) 2.5D 비주얼 차별화 (`src/adapters/three25d/zoneTheme.ts`, `backdropRings.ts`, `boardView.ts`, `boardOverlay.ts`, `enemyView.ts`, `three25dRenderer.ts`, `tools/blender/build_board.py`):
  - 1구역(`석조 회랑`, 1~5F)은 기존 다크 슬레이트·라임스톤 기단·청백 림 라이트·무광 석재 베젤을 유지.
  - 2구역은 흑요석·브러시드 황동 기단(`enemy_pedestal_z2.glb`), 황동 헤어라인·앰버 트림 보드 베젤(`board_frame_z2.glb`), 따뜻한 앰버/구리 림 라이트, 좌측 디오라마 배경의 저불투명 회전 기하학 링(`BackdropRings3D`)을 적용. 우측 6×5 보드 내부 격자는 저채도 다크 슬레이트 톤을 유지해 6속성 보석 대비 보존.
  - 구역/적 전환 시 `disposeClonedMaterials` + `AnimationMixer.uncacheRoot`로 GPU 리소스 누수 차단(1F↔10F 6회 전환 `geometries 362↔365`, `textures 14` 고정 실측).
- 하이폴리곤 2구역 적 2종 & 10F 보스 GLB (`tools/blender/enemies/z2_phase_prism.py`, `z2_circuit_warden.py`, `z2_boss_astrolabe.py`, `src/adapters/three25d/constants.ts`, `enemyArchetype.ts`):
  - `FLOOR_ENEMY_MODEL_MAP`으로 1~10F 모델 매핑 명시화(6~10F가 기존 적 3종을 재사용하지 않고 2구역 전용 모델만 사용): 6F/9F `enemy_z2_phase_prism.glb`(40,568 tris), 7F/8F `enemy_z2_circuit_warden.glb`(54,608 tris), 10F 보스 `enemy_z2_boss_astrolabe.glb`(77,920 tris — 겹쳐 회전하는 브러시드 황동 아스트롤라베 링·중앙 흑요석 코어·절제된 앰버 발광·과장된 눈/입 없음).
  - 3종 모두 `Idle`/`Telegraph`/`Hit`/`Defeat` 4상태 NLA 클립과 `speech_anchor` 포함. 얇은 링·트림·코어에 Inverse Hull 외곽선을 생략해 검은 덩어리를 방지하고, 피격 시 림 강조로 형태 유지(10F 보스 피격 화면 확인).
  - `enemy_z2_circuit_warden.glb`의 후면 커패시터 코일/스파크 좌표를 `Euler` 행렬로 보정해 로드 끝과 밀착.
- 룰렛 본 연출 (`src/adapters/three25d/rouletteRingPool.ts`, `hazardView.ts`):
  - 임시 시안 링을 얇은 브러시드 금속 베젤 링·4방위 눈금·회전 위상 포인터·다음 색(`nextRouletteColor`) 전환 글로우로 교체(`HAZARD_PAUSE`/잠금 시 슬레이트 동결). `MOVING` 중 `left-hud` DOM 갱신 0건 및 2D 수학 입력(raycasting 없음) 유지.
- GLB 압축 & 구역별 지연 로딩 (`scripts/build-assets.mjs`, `scripts/compress-glbs.mjs`, `src/adapters/three25d/assetLoader.ts`, `src/adapters/svelte/components/AppShell.svelte`, `bridge.svelte.ts`, `svelteOverlay.ts`, `src/ports/renderer.ts`, `src/main.ts`):
  - 개발 의존성 `@gltf-transform/core`·`extensions`·`functions`·`meshoptimizer` 추가(pnpm), 런타임은 `three` 내장 `MeshoptDecoder` 재사용. `pnpm run assets:build`가 Blender 빌드 후 `quantize` + `reorder` + `meshopt` 압축까지 일관 수행.
  - 용량 실측: 압축 전 23종 **`8.33 MB`** → 압축 후 **`2.05 MB` (`-75.4%`)**(기존 18종 비압축 `4.39 MB` 대비 절반 미만).
  - 1F 초기 로딩 실측(`vite preview`, 캐시 비활성): 기존 17파일 `4,594,556 bytes`(fetch span `33 ms`, 종료 `475 ms`) → 1F 코어 15파일 **`575,940 bytes` (`-87.5%`)**, fetch span **`17 ms`**, 코어 종료 **`438 ms`**, 2구역 5파일(`832,112 bytes`) 백그라운드 프리페치 `2,511→2,525 ms`. 우측 상단 최소 로딩 배지(`data-role="asset-load-badge"`)는 로딩 중에만 이벤트 기반으로 표시.
- 테스트 (`tests/slice5c.contract.test.ts`):
  - 에셋 매니페스트(`MODEL_PATHS` ↔ `public/assets/models/*.glb` · `ASSET_LOAD_TIERS` 분할), 1~10F 층별 모델 매핑(6~10F 2구역 전용), 구역 테마 분기 계약 테스트 추가(총 17파일 78테스트 통과).
- 문서·버전 동기화: `package.json`(`0.0.20`), `index.html`, `TopBar.svelte`(`Slice 5c · PROVISIONAL`), `README.md`, `AGENTS.md`, `docs/05-audiovisual.md`, `docs/06-tech-stack-and-architecture.md`, `screenshots/README.md`, `screenshots/slice-5c-01-zone2-battle.png`~`slice-5c-03-roulette-moving.png`.

## `0.0.19` — 2026-12-29 (Slice 5b 프로토타입)

> 사용자 결정(2026-12-29 16:35 ET 승인: 유닛 **10기 → 16기**, 5F·10F 보스 후 A/B 진화 유지, 6×5 보드·기본 OFF 낙차 유지, 09:52 ET 성인·슬릭·모던 아트/텍스트 방향) 및 `[Gemini 제안]` 기반의 **Slice 5b**(신규 유닛 6기 · A/B 진화 12종 · 소형 전투 스킬 프리미티브 4종 · 2구역 룰렛 기믹 · 드래프트 `control_utility` 3역할 균형 · 9F/4F 보스 예고 중복 정리) 수직 슬라이스다. 7×6 보드 확장은 제외했고, 2구역 비주얼/새 모델(5c)과 10층 밸런스 튜닝(5d)은 범위 밖이다.

- 신규 유닛 6기 & A/B 진화 12종 (`src/config/units-new.ts`, `src/config/evolutions-new-a.ts`, `src/config/evolutions-new-b.ts`, `src/config/units.ts`, `src/config/evolutions.ts`):
  - 총 **16기 / 32진화**(기존 10기 역할 태그 유지).
  - 전체 48프로필(기본 16 + 진화 32)이 표준 3콤보 입력 4종에서 리더 배수 `≥ ×1.8`을 보장한다.
- 후속 텍스트 개편 (`[사용자 결정]` 2026-12-29 17:18 ET, 같은 `0.0.19` 슬라이스 내 반영):
  - **순우리말 유닛 네이밍(2~4자, 공백 없음, 내부 `id` 유지)**: 기존 10기(`노을`, `틈걸음`, `너울`, `볕담`, `멎음`, `매듭`, `밀물`, `그늘숲`, `새벽`, `검은창`), 신규 6기(`벼림`, `서리`, `돌개`, `빛갈래`, `먹돌`, `가늠`), A/B 진화 32종(예: `붉은노을`/`숲노을`, `겹벼림`/`고른벼림`, `된서리`/`찬이슬`, `칼돌개`/`감돌개`, `맑은갈래`/`넓은갈래`, `짙은먹돌`/`물든먹돌`, `깊은가늠`/`뜬가늠`), 샌드박스 최악 편성 4기(`잔빛`, `불씨A`, `불씨B`, `잔그늘`)로 교체. 옛 유닛 이름이 들어간 스킬 이름도 새 이름에 맞춰 정리했다.
  - **진화 후 표시 이름 일관화 (`src/domain/run/run-evolution.ts`)**: `resolveEvolvedUnit`이 `name: branchDef.title`을 반환하도록 변경해 진화 후 정찰·전투 카드·리더 바에서 진화 `title`이 일관되게 표시되도록 했다.
  - **함축적 적 대사 (`src/adapters/svelte/formatters.ts`, `svelteOverlay.ts`)**: 비기믹 대사 7종(`intro`, `hit`, `bigCombo`, `miss`, `skill`, `attack`, `victory`)은 빈 문자열로 비워 말풍선이 뜨지 않게 처리(이전 기믹 말풍선도 정리)하고, 기믹 대사 13종(`voidPierced`, `voided`, `absorbed`, `resolve`, `telegraph`, `hazardTelegraph`, `lockBroken`, `locksClearedByL`, `darkCleansedByCross`, `tapeBlocked`, `wireZapped`, `enemyDelayed`, `hazardPaused`)은 해결법(`L자`/`십자` 등)을 직접 언급하지 않는 짧고 함축적인 문장(느낌표 없음)으로 다듬었다.
- 소형 전투 스킬 프리미티브 4종 & 리더 조건 확장 (`src/domain/types.ts`, `src/domain/skill-primitives.ts`, `src/domain/skills.ts`, `src/domain/leader.ts`, `src/domain/movement.ts`, `src/domain/resolution.ts`, `src/domain/run/run-evolution.ts`):
  - `LINE_CONVERT`(커서 행/2줄/3×3 변환, 선택적 잠금 해제·보호막·`leader_main`/`held` 동적 색), `BOARD_REFRESH_6COLOR`(독 정화·선택적 전체 잠금 해제·든 드롭 유지 6색 균등 재배치), `GRAVITY_DAMAGE`(적 현재 HP 고정 비율 삭감, 최소 HP 1 유지 + 무료 부유·세로 회복 1줄), `ROTATE_RESET_OR_FREE_HOVER`(우클릭 회전 쿨 초기화 + 회전 시 1칸 색 변환 버프 / 무료 부유 버프). 기존 `TIME_SCALE`에 선택적 `healCount` 추가.
  - 리더 조건 `SHAPE_SETS`, `HP_BELOW_RATIO`, `rotateCooldownOverrideMs` 추가.
- 2구역 룰렛 기믹 `ROULETTE` (`src/domain/hazards.ts`, `src/domain/reducer.ts`, `src/domain/run/run-battle-bridge.ts`, `src/config/rules.ts`, `src/config/floors.ts`):
  - 셀 고정 방해 `rouletteByCell`. `MOVING` 중 `rouletteIntervalMs: 1200ms` 주기로 비잠금 드롭 색을 6색 순환. `TIME_SCALE` 감속 비례 연동, `HAZARD_PAUSE` 동결, `IDLE`/`HOLDING` 중 정지.
  - 배치: `6F 순환 봉인 구역`(룰렛+잠금, `위상 봉인체 (목)`), `8F 순환 고압 망`(룰렛+전선+구름, `회로 중계체 (암)`), `10F 복합 제어 보스`(룰렛+기존 기믹, `과부하 거상 (암)`). 적 HP 미변경.
  - 3D 임시 표시(`src/adapters/three25d/hazardView.ts`, `hazardLines.ts`): 셀 위 얇은 회전 시안 링 + 잔여 턴 배지(`MOVING` 중 Svelte/DOM 갱신 0건 유지). `GimmickIcon.svelte`, `MiniBoard.svelte`, `formatters.ts`, `styles.css`에 룰렛 아이콘/칩/미니보드 표시 추가.
- 드래프트 3역할 축 균형 (`src/domain/run/run-draft.ts`, `src/adapters/svelte/formatters.ts`, `src/styles.css`):
  - `UnitRoleTag`에 `control_utility` 추가. `rollDraftCandidates`가 `offense_engine`·`counter_survival`·`control_utility` 세 축을 여유가 있는 한 1기씩 보장해 중복 없이 결정론적으로 추출.
- 5a 검토 메모 반영 (`src/adapters/svelte/components/BonusView.svelte`, `DraftView.svelte`):
  - 다음 층이 곧 보스 층(`floorsRemaining === 1`)일 때 `NextFloorPreviewBar`와 중복되던 `UpcomingBossBanner`를 생략(4F/9F 중복 해소, 2층 전 예고인 3F/8F 및 `ScoutEnemyPanel` 유지).
- 시뮬레이션 평가기 & 개발 디버그 훅 (`src/sim/run/run-counter-eval.ts`, `run-scout-eval.ts`, `run-policies.ts`, `src/sim/profiles.ts`, `src/dev/runDebugHook.ts`, `src/main.ts`):
  - 신규 스킬/리더 조건/룰렛 위협 플래그 평가 추가(룰렛 타이밍 예측 AI 없음). 하드 게이트·임계값 무변경.
  - `?debug=1` 개발 전용 훅에 `setDevScenario` 추가(프로덕션 번들 미노출).
- 테스트 (`tests/run-draft.test.ts`, `run-evolution.test.ts`, `run-sim.test.ts`, `tests/slice5b.contract.test.ts`):
  - 총 16파일 74테스트 통과(48프로필 저점 보장, 신규 스킬 프리미티브 4종, 룰렛 주기·감속·동결·잠금 스킵, 16기 드래프트 3역할 균형, 6×5 보드 불변식).
- 시뮬레이션 결과 (기준 미완화, 10층 밸런스 튜닝은 Slice 5d 범위):
  - `pnpm sim:run`(5시드 40런): **EXIT 0**, 하드 게이트 5종 PASS (`40/40` 클리어, `SCOUT 31.9T <= NO_SWAP 31.9T & WORST 43.5T`, `3콤+ 1.0x 0/1262턴 (0%)`). 진단 경고 2건 유지(`전체 1.0x 125/1401턴 (8.9%)`, 죽은 유닛 5시드 미출전 6기/미영입 5기 — 풀 10→16기 확장 영향).
  - `pnpm sim:balance`: **EXIT 0**, 하드 게이트 PASS, 기존 수치 기준 진단 경고 4건 미달 유지(밸런스 통과 아님).
- 문서·버전 동기화: `package.json`(`0.0.19`), `index.html`, `TopBar.svelte`(`Slice 5b · PROVISIONAL`), `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/02`, `docs/03`, `docs/04`, `docs/07`, `screenshots/README.md`, `screenshots/slice-5b-01-draft-new-units.png`~`slice-5b-03-new-unit-evolve.png`.

## `0.0.18` — 2026-12-29 (Slice 5a 프로토타입)

> 사용자 결정(2026-12-29 16:35 ET 승인: 목표 15층(우선 10층 구현), 유닛 10→16기(5b), **5F·10F 보스 클리어 후 A/B 진화 선택 — 10층 마일스톤에서도 10F 진화 선택 후 `RUN_VICTORY` 종료**, 1·3·6·8·11·13F 드래프트 3택, 나머지 층 회복/공격력 강화 2택, 유물 보류, 6×5 보드·기본 OFF 낙차 유지, 09:52 ET 아트/텍스트 방향 유지)에 따른 **Slice 5a**(설정 모듈 분할 · 10층 런 구조 · 5F/10F 보스 후 진화 · 보스 2층 전 예고 · 상단 `Z1`/`Z2` 진행 바) 수직 슬라이스다. 전투 도메인(`src/domain/` 비-run 파일)은 **수정하지 않았고(0줄 변경)**, 신규 유닛(5b)·2구역 비주얼/모델(5c)·10층 밸런스 튜닝(5d)은 범위 밖이다.

- 설정 모듈 분할 (`src/config/`):
  - `src/config/provisional.ts`(2,135줄)를 역할별 작은 모듈(`types.ts`, `leaders.ts`, `parties.ts`, `balance.ts`, `enemies-core.ts`, `enemies-hazards-a.ts`, `enemies-hazards-b.ts`, `enemies.ts`, `rules.ts`, `units.ts`, `evolutions-starters.ts`, `evolutions-core.ts`, `evolutions-control.ts`, `evolutions-extra-a.ts`, `evolutions-extra-b.ts`, `evolutions.ts`, `floors.ts`, `bookmarks.ts`, `index.ts` — 파일당 최대 232줄)로 분할하고, `src/config/provisional.ts`는 기존 export를 그대로 re-export하는 배럴로 유지(분할만으로 값/동작 변경 0건).
- 10층 런 구조 및 마지막 층 진화 완료 (`src/config/floors.ts`, `src/domain/run/`):
  - 1구역(1~5F) + 2구역(6~10F). 보상 배치: `1F draft_3`, `2F bonus_choice`, `3F(중간보스) draft_3`, `4F bonus_choice`(기존 4F `evolve_choice` 이동), `5F(보스) evolve_choice → 6F SCOUT`, `6F draft_3`, `7F bonus_choice`, `8F(중간보스) draft_3`, `9F bonus_choice`, `10F(보스) evolve_choice → RUN_VICTORY`.
  - `run-rewards.ts`(`resolveFloorVictory`)·`run-evolution.ts`(`handlePickEvolution`): 마지막 층에 `evolve_choice`가 있으면 진화 가능한 유닛이 있을 때 `EVOLVE_REWARD`로 전이하고, 진화 선택 완료 시 `UNIT_EVOLVED`와 `RUN_WON` 이벤트를 발행하며 `RUN_VICTORY`로 마무리한다. 마지막 층에서 진화 가능한 유닛이 없어 폴백할 때도 `BONUS_REWARD`가 아니라 즉시 `RUN_VICTORY`로 끝난다.
  - 6~10F 임시 적: 기존 전투/보드 기믹 복합 패턴과 기존 3D 모델(적 3종) 임시 매핑(`6F 부식 연무체 (목)`, `7F 장갑 중추체 (암)`, `8F 암막 봉인체 (암)`, `9F 절연 과부하체 (빛)`, `10F 과부하 거상 (암)` → `enemy_boss_colossus`).
  - `src/config/bookmarks.ts`: 10층 기준 `pnpm sim:run` 상위 취약 런 북마크 5건으로 갱신.
- 파생 셀렉터 & 보스 2층 전 예고 (`src/domain/run/run-battle-bridge.ts`, `src/adapters/svelte/`):
  - `getZoneIndex(floorNumber, floorsPerZone = 5)` 및 `getUpcomingBossPreview(floorIndex, runConfig, gameConfig)` 추가(`src/domain/run/run-reducer.ts` re-export).
  - `UpcomingBossBanner.svelte` 신규: `3F·4F` 정찰/보상 화면에 5F 보스(`2층 후` / `다음 층`), `8F·9F`에 10F 보스 기믹·방해 요약을 절제된 톤으로 표시. 보스 층 자체 정찰에서는 기존 보스 정보를 유지.
  - `TopBar.svelte`: 10층 진행 바(`Z1` / `Z2` 구역 구분, `Slice 5a · PROVISIONAL` 배지, `1280×720` 단일 행 48px·가로 오버플로 없음).
  - `EvolveView.svelte`: 최종 층 진화 안내 문구(`최종 진화 분기 선택 (A / B)`, `10F 보스 격파 · 진화 선택 후 런 완료`).
  - `src/styles.css`: `.run-overlay`를 `align-items: flex-start` + 내부 패널 `margin: auto`로 개선해 8F·9F 등 보관함이 늘어난 정찰 화면의 상단 잘림 버그 수정.
- 시뮬레이션 라벨 및 계약 테스트 (`src/sim/run/run-aggregate.ts`, `tests/`):
  - `run-aggregate.ts` 하드 게이트 2 라벨만 `5F` → `${runConfig.floors.length}F`로 최소 수정(기준·임계값 무변경).
  - `tests/run.test.ts`(10층 전체 루프), `tests/run-evolution.test.ts`(5F 진화→6F, 6F 북마크 리플레이, 비최종 진화 폴백) 갱신 + `tests/run-slice5a.test.ts` 신규 5계약 테스트(총 15파일 68테스트).
- 문서·버전 동기화: `package.json`(`0.0.18`), `index.html`, `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/02-run-and-deck.md`, `docs/04-units-evolutions-balance.md`, `docs/07-decisions-and-open-questions.md`, `screenshots/README.md`, `screenshots/slice-5a-01-scout-boss-preview.png`~`slice-5a-03-evolve-10f.png`.
- 시뮬레이션 참고 (기준 미완화, 10층 전체 밸런스 튜닝은 Slice 5d 범위):
  - `pnpm sim:run`: **EXIT 0**, 하드 게이트 5종 PASS (`40/40` 클리어, `SCOUT 31.3T <= NO_SWAP 31.3T & WORST 44.4T`, `3콤+ 1.0x 0/1247턴`). 단 진단 경고 2건 유지(`전체 1.0x 128/1386턴 (9.2%)`, 죽은 유닛 2기: `proto-ward-keeper`, `proto-moss-scribe`).
  - `pnpm sim:balance`: **EXIT 0**, 하드 게이트 PASS, 기존 수치 기준 진단 경고 4건 미달 유지(밸런스 통과 아님).

## `0.0.17` — 2026-12-29 (패키지 관리자 npm → pnpm 전환)

> 사용자 요청(2026-12-29 16:36 ET, `[사용자 결정]`)에 따라 패키지 관리자를 **npm에서 pnpm으로 전환**한 도구 변경이다. 게임플레이·런타임 동작과 `src/` 로직은 바꾸지 않았다(UI 툴팁 문자열 2곳의 명령 이름만 변경).

- 잠금 파일: `pnpm import`로 기존 `package-lock.json`의 잠긴 버전을 이어받아 `pnpm-lock.yaml`(lockfileVersion 9.0)을 생성하고, `package-lock.json`을 제거했다.
- `package.json`: `packageManager` 필드를 `pnpm@12.30.1`로 추가하고 버전을 `0.0.17`로 올렸다.
- 현재 안내 문서 갱신: `AGENTS.md`(패키지 관리자·주요 명령·설치 CLI 목록), `README.md`(빠른 실행·검증 명령·`src/sim/` 설명), `docs/conventions/code-style.md`(TypeScript/Node는 pnpm), `docs/02-run-and-deck.md`·`docs/06-tech-stack-and-architecture.md`(현재 명령 표기), `src/adapters/svelte/components/TopBar.svelte` 툴팁 2곳.
- 역사 기록 유지: 이전 `CHANGELOG.md` 항목, `docs/07-decisions-and-open-questions.md`의 슬라이스 기록, `docs/advisor/`의 Gemini 답변 원문, `src/config/provisional.ts`의 Slice 3c 주석에 남은 `npm run` 표기는 당시 기록이므로 바꾸지 않았다.
- 화면 변화가 없는 도구 변경이라 `screenshots/`에는 새 이미지를 추가하지 않았다.

## `0.0.16` — 2026-12-29 (Slice 4c 프로토타입)

> 사용자 결정(2026-12-29: **2.5D Blender `.glb` + Three.js WebGL2 단일**, **Svelte 5 Runes**, **2026-12-29 09:52 ET 성인 취향의 슬릭하고 모던한 아트워크/대사 선호**) 및 `[Gemini 제안]`(`docs/advisor/gemini-next-after-3d-answer.md` 12절) 기반의 **Slice 4c**(고입체 보석 · 하이폴리곤 적 3종 + 4상태 애니메이션 · 피격 플래시 버그 수정 · 방해 기믹 3D 고도화 · 콤보 포격/시간 정지 연출 · 진화 3D 틸트/홀로그램 · Web Audio LPF/파쇄 SFX · 슬릭/모던 텍스트/말풍선 개편 · 임시 Canvas 2D 렌더러 제거) 수직 슬라이스다. Gate C(총 층수·유닛 수·유물 등) 확정 및 Slice 5 콘텐츠 확장은 제외했고, `src/domain/`, `src/domain/run/`, 기존 `src/sim` 및 게이트 판정 코드는 **수정하지 않았다(0줄 변경).** `src/config/provisional.ts`는 표시용 문자열(`name`, `title`, `label`, `shortLabel`, `tagline`, `description`, `summary`)만 수정했다.

- Blender 5.3.1 CLI 고입체 보석 & 하이폴리곤 적 3종 (`tools/blender/`, `public/assets/models/*.glb` 18종, 총 `4,602,500 bytes`):
  - `build_gems.py`: 6종 보석 전부 **파빌리온(후면 테이퍼) + 베벨 거들 + 다층 크라운 + 상승 정점**의 입체 3D 커팅으로 재제작(6속성 색·실루엣 가독성 유지).
  - `common/hi_poly.py` 신규: 회전 성형(`make_lathe_profile`), 테이퍼 뿔/핀(`make_swept_horn`), 곡면 아치 장갑판(`make_sculpted_plate`), 정밀 톱니 기어(`make_precision_gear`), 양날 챔퍼 블레이드(`make_tapered_blade`), 결정론적 수학 UV 구체(`make_smooth_sphere` — `bmesh.ops.create_uvsphere` 비결정성 제거).
  - `enemies/{golem_stone,gear_hazard,boss_colossus}.py`: 뭉툭한 박스형에서 부드러운 곡면·관절·패널 라인·정밀 기어·할버드·왕관/헤일로 하이폴리곤 아키타입으로 전면 리모델링. 4상태 NLA 클립(`Idle`, `Telegraph`, `Hit`, `Defeat`), `speech_anchor`, 얇은 Inverse Hull 외곽선(`0.012~0.014`, 얇은 링/베젤/트림 제외) 유지.
  - 2회 연속 빌드 SHA-256 **18종 전원 바이트 일치(결정론적)**.
  - 스크린샷 검수 중 발견한 회전축 오류 수정: `chest_bezel`, `eye_inner_ring`, `halo_ring`, `halo_inner`를 정면 XZ 평면(`90° X`)으로 정렬, `crown_band`를 수평으로 교정, `arm_r_upper` 어깨 연결 위치 미세 조정.
- Three.js 2.5D 리파인 & 피격 플래시 버그 수정 (`src/adapters/three25d/`):
  - `materials.ts` / `assetLoader.ts` / `three25dRenderer.ts`: 보석은 `MeshPhysicalMaterial`(clearcoat `1.0`, `ior: 1.68`, `flatShading`, `RoomEnvironment` PMREM 반사) + `ACESFilmicToneMapping`(`1.06`)으로 광택과 입체감 강화. 적은 `MeshStandardMaterial` PBR + 커스텀 Fresnel 림/히트 셰이더(`uHitTint`)로 전환하고, 픽셀화 셀프 섀도잉 블롭 제거를 위해 적 `receiveShadow = false` 및 `shadow.normalBias = 0.08`, `shadow.radius = 2.5` 적용.
  - **피격 플래시 버그 수정 (`enemyView.ts`)**: 기존 이진 `0xffffff` 고강도 emissive(`0.85`/`1.9`)로 형태가 새하얗게 사라지던 문제를 `hitFlash` 비율 연동 Fresnel 림 강조 + 미세 틴트(`emissiveIntensity ≤ 0.14`)로 교체해 피격 순간에도 음영·베벨·실루엣이 선명하게 보이도록 수정.
  - **임시 Canvas 2D 렌더러 제거**: `src/adapters/canvas2d/` 6파일 및 `?renderer=2d` 분기 삭제, `isWebGL2Available()` WebGL2 미지원 안내 추가(`src/main.ts`).
  - 방해 기믹 3D 고도화·풀링(전선 스파크, 잠금 파편, 구름 3×3 투시), 3D 베지어 콤보 포격, 시간 정지 채도/비네팅 경량 셰이더 쿼드.
- 슬릭/모던 텍스트·말풍선 개편 & 글리프 수정 (`src/adapters/svelte/`, `src/adapters/three25d/`, `src/config/provisional.ts`):
  - `formatters.ts` 적 대사 20종 전술적·절제된 톤으로 전면 교체(느낌표 제거), `boardBanner.ts`/`effectEvents.ts`/`ResultView.svelte` 느낌표·유치한 문구 정리.
  - `provisional.ts` 표시 문자열 정리(`견습 화염병 A/B` → `화력 보조 A/B`, `불꽃 화가` → `열선 설계사`, `크로노 워커` → `시차 조율사`, 적 프리셋명 및 `(임시)` 접미사 정리; ID/수치/밸런스 무수정).
  - `SpeechBubble.svelte` 4종을 다크 글래스/전술 콜아웃 디자인으로 개편(뾰족한 노란 폭발·구름·톱니 장식 제거).
  - Malgun Gothic 미지원 두부(`□`) 글리프 교체: `♛` → `★`/`◆`, `☾` → `▼`.
  - `TopBar.svelte` 배지 `Slice 4b` → `Slice 4c`.
- Web Audio 모듈 분할 (`src/adapters/webAudio/`):
  - 스테이징된 Prettier 변경 보존 커밋(`1df56f7`) 후, 525줄로 커진 `webAudioAdapter.ts`를 `webAudioAdapter.ts`(41줄) + `webAudioCues.ts`(187줄) + `webAudioGraph.ts`(163줄)로 분할.
- 문서·버전 동기화: `package.json`(`0.0.16`), `index.html`, `README.md`, `AGENTS.md`, `CHANGELOG.md`, `docs/05-audiovisual.md`, `docs/06-tech-stack-and-architecture.md`, `docs/07-decisions-and-open-questions.md`, `screenshots/README.md`, `screenshots/slice-4c-01-battle.png`~`slice-4c-03-evolution.png`.
- 브라우저 확인 (`chrome-headless-shell` SwiftShader WebGL2, `FONTCONFIG_FILE=/tmp/puzzle-agy/fonts/fonts.conf`, `1280×720`, `?debug=1`, 콘솔/페이지 오류 `0건`):
  - `1F SCOUT` → `1F BATTLE`(고입체 보석·하이폴리 석재 골렘·`"전투 개시. 보드를 조작하라."`) → `MOVING` 시간 정지 비네팅(`movingDomMutations: 0`) → `RESOLVING` 피격 순간(`enemyAnimState: "Hit"`, `activeProjectiles: 4`, 형태·음영 보존 확인) → `Telegraph` → `2F`/`4F` 고압 톱니기(잠금·전선·테이프) → `EVOLVE_REWARD` 3D 틸트/홀로그램(`적열 설계장` / `전환 공학자`) → `5F` 심연 거상 보스 → `RUN_VICTORY`(`"5층 클리어 · 런 완료"`).
  - 샌드박스 `비시너지` 네이밍(`섬광 관측병`, `화력 보조 A/B`, `암영 관측병`) 및 `구름+독` 3×3 투시 확인.
  - `?renderer=2d` 진입 시에도 WebGL2 Three.js 동작(`isWebGL2: true`), WebGL2 차단 시 안내 메시지 정상 표시.
  - 검토용 스크린샷: `/tmp/puzzle-agy/s4c/`.

## `0.0.15` — 2026-12-29 (Slice 4b 프로토타입)

> 사용자 결정(2026-12-29: **UI 프레임워크 = Svelte 5 Runes**, **프로덕션 렌더러 = 2.5D Blender `.glb` + Three.js WebGL2 기본**) 및 `[Gemini 제안]`(`docs/advisor/gemini-next-after-3d-answer.md` 3절) 기반의 **Slice 4b**(Svelte 5 오버레이 · 전투 HUD · 3D 적 머리 투영 2D SVG 만화 말풍선 · 하단 `Q/W/E/R` 파티 카드 · `EVOLVE_REWARD` 상단 층 표시 버그 수정 · 레거시 Vanilla DOM 오버레이 제거) 수직 슬라이스다. Slice 4c(적 4상태 애니메이션·포스트 프로세싱·홀로그램 틸트·Canvas 2D 제거)·15층/유닛풀 확장·유물 추가·`provisional.ts` 분할은 제외했고, `src/domain/`, `src/domain/run/`, `src/config/provisional.ts`, 기존 `src/sim` 및 게이트 판정 코드는 **수정하지 않았다(0줄 변경).**

- Svelte 5 & Vite 플러그인 도입 (`package.json`, `svelte.config.js`, `vite.config.ts`, `tsconfig.json`):
  - `svelte` `5.63.0`, `@sveltejs/vite-plugin-svelte` `7.4.0` devDependency 추가. `tsconfig.json` `types`에 `"svelte"` 추가 및 `src/adapters/svelte/svelte-shims.d.ts` 최소 선언 추가.
- `OverlayUiPort` Svelte 5 어댑터 재구현 (`src/adapters/svelte/` — 레거시 `src/adapters/dom/` 7파일 삭제):
  - 상태 브릿지 및 유틸: `bridge.svelte.ts`(112줄, `$state` Runes + 시그니처/앵커 동등성 가드), `view-models.ts`(184줄), `formatters.ts`(240줄), `svelteOverlay.ts`(243줄, `OverlayUiPort` 기존 시그니처 유지 + `onEvents` 경로 유지).
  - UI 컴포넌트 17종: `AppShell.svelte`, `TopBar.svelte`(모드 전환·5층 진행 바·샌드박스 프리셋·취약 시나리오/약한 런 북마크 로더·잡기 모드·음소거·재시작), `UnitCard.svelte`(공통 카드, 주/부속성 분할 바·역할 태그·리더/스킬·시트 2 정적 A/B 프레임), `CardFrameOrnament.svelte` + `card-frames.css`(시트 2 `DEFAULT` 어두운 금속/리벳·진화 `A` 금색+청록 발광 엣지·진화 `B` 정적 무지개 홀로그램 프레임 공통), `GimmickIcon.svelte`(시트 2 8종 SVG 배지: `absorb`/`void`/`resolve`/`lock`/`wire`/`tape`/`cloud`/`poison`), `NextFloorPreviewBar.svelte`(보상 화면 다음 층 요약+배지 아이콘), `ResultView.svelte`, `BonusView.svelte`, `DraftView.svelte`, `EvolveView.svelte`, `MiniBoard.svelte`, `ScoutEnemyPanel.svelte`(정찰 적 패널 분리, `ScoutView.svelte` 261줄 → 209줄), `ScoutRosterCard.svelte`, `ScoutView.svelte`, `SpeechBubble.svelte`(3D 앵커 기반 2D SVG 만화 말풍선 4종 — `NORMAL` 가로 타원·`EXPLOSION` 노란 바탕/붉은 외곽 폭발 별·`GEAR` 금속 볼트/톱니 프레임·`SWEAT DROP` 구름+파란 땀방울), `PartyDock.svelte`(`Q/W/E/R` 시트 2 금속/진화 A·B 프레임·스킬·쿨타임·대미지 카운트업·왕관/리더 배지), `BattleHud.svelte`.
  - 리뷰 수정(시트 2 정합화):
    - 말풍선 4종 정합화: `OverlayStore.speech`에 어댑터 전용 `textKey`를 추가하고 `resolveSpeechBubbleVariant(tone, textKey)`로 `normal`/`explosion`/`gear`/`sweat` 4종을 매핑(`src/domain/` 무수정). `MOVING` 중 `rAF`/매 프레임 갱신 없음 유지.
    - `Q/W/E/R` 카드 프레임 정합화: `OverlayStore.evolvedUnits`를 런 상태에서 동기화해 하단 `.skill-card`에 `DEFAULT`(어두운 금속+모서리 판/리벳)·진화 `A`(금색 장식+청록 엣지)·진화 `B`(정적 무지개 홀로그램+모서리 별, 4c 틸트/애니메이션 없음) 프레임을 적용하고 진화 비교 카드(`UnitCard.svelte`)에도 동일 프레임을 공유. `src/styles.css`의 구버전 `.skill-card.attr-*` 테두리 색 덮어쓰기를 제거하고 리더 왕관·스파크 위치를 정리.
    - 기믹·방해 배지 8종 SVG 추가: 정찰 화면(`ScoutEnemyPanel.svelte`), 전투 HUD(`BattleHud.svelte`), 보상 화면 다음 층 요약(`NextFloorPreviewBar.svelte`)에 `18px` `GimmickIcon`을 기존 글자 정보와 함께 병기.
    - Svelte 5.63 `class:` 및 `{@const}` deprecation 경고 전부 제거(빌드 경고 0건).
  - `src/main.ts`를 `SvelteOverlay` 단일 경로로 정리하고, `?renderer=2d` Canvas 2D 비교 경로와 `src/adapters/canvas2d/`는 그대로 유지.
  - `data-role`, `data-action` 선택자 및 `?debug=1` / `window.__PUZZLE_DEBUG__` 훅 유지.
  - 버그 수정: `buildFloorSteps()`에서 `EVOLVE_REWARD`를 보상 단계로 포함해 상단 층 진행 바가 `4F ●` 대신 `4F ✓`(클리어)로 표시되도록 수정.
  - 브라우저 검증 중 발견한 Svelte 5 런타임 버그 2건 수정: (1) `$effect` 비동기 타이밍 대신 `mount()` 직후 `querySelector`로 `<canvas>`/`.stage-wrap` 동기 획득, (2) `state` prop/바인딩명이 `$state` 룬을 가리던 문제를 `runState`로 개명해 해결.
- 3D 말풍선 투영 앵커 최소 추가 (`src/ports/renderer.ts`, `src/adapters/three25d/three25dRenderer.ts`, `src/adapters/canvas2d/canvasRenderer.ts`):
  - `StageRendererPort`에 선택적 `getEnemySpeechAnchor?(): ScreenPoint`만 추가. `Three25DRenderer`가 3D 골렘 머리 우상단 로컬 좌표를 카메라 투영으로 2D CSS 좌표로 반환하고, `Canvas2DRenderer`는 비교 경로용 고정 오프셋을 반환한다. 앵커는 초기 로드·리사이즈·상태 전이·말풍선 이벤트 시점에만 갱신(매 프레임 `rAF` 갱신 금지).
- 시각 참고 아카이브 & 문서 동기화:
  - `docs/reference/sheet2-ui-kit.png` (`100644`) 복사 및 커밋.
  - `README.md`, `AGENTS.md`, `docs/05-audiovisual.md`, `docs/06-tech-stack-and-architecture.md`, `docs/07-decisions-and-open-questions.md`, `index.html`, `package.json`(`0.0.15`) 갱신.
- 검증 결과 (EXIT 0 기준):
  - `npm run typecheck`, `npm run lint`, `npm run format:check`: EXIT 0
  - `npm test`: EXIT 0 (14파일 63테스트 통과)
  - `npm run build`: EXIT 0 (Svelte 5 `class:`/`{@const}` deprecation 경고 0건)
  - `npm run sim:balance`: EXIT 0 (하드 게이트 PASS; `FLOOR 3콤+ 1.0x` `0/2476턴 0.00%`; 기존 수치 기준 진단 경고 4건 미달 유지 — `FLOOR 1.0x 5.6%`, 최소 `×1`, `TTK 4.30x`, `DPS 4.26x`, **수치 밸런스 통과 아님**)
  - `npm run sim:run`: EXIT 0 (40/40 클리어, 하드 게이트 5종 PASS: 소프트락 `0건`, `WORST × SKILLED` `5/5`, `SCOUT 10.8T <= NO_SWAP 12T & WORST 16.8T`, 실력 단조성 PASS, 1F~2F 즉사 `0건`; 진단: `WORST vs SCOUT 1.56x`, `3콤+ 1.0x 0/467턴 0%`, 죽은 유닛 `0기`)
- 브라우저 확인 (`chrome-headless-shell`, SwiftShader WebGL2, CDP, `1280×720`, `?debug=1`, 콘솔 오류 `0건`):
  - 말풍선 4종(`NORMAL`, `EXPLOSION`, `GEAR`, `SWEAT DROP`), 카드 프레임 3종(`DEFAULT`, 진화 `A` 금색, 진화 `B` 정적 무지개 홀로그램 — 하단 Q/W/E/R 및 진화 비교 카드), 기믹 배지 8종(`absorb`, `void`, `resolve`, `lock`, `wire`, `tape`, `cloud`, `poison`)을 모두 스크린샷(`/tmp/puzzle-agy/s4b-fix/`)으로 직접 열어 시트 2와 비교 확인.
  - `1F SCOUT` → `1F BATTLE` → `1F DRAFT_REWARD` → `2F SCOUT`/`BONUS_REWARD` → `3F SCOUT` → `4F SCOUT`/`BATTLE`/`EVOLVE_REWARD`(**상단 `4F ✓`**) → `5F SCOUT`/`BATTLE`(진화 `A` 및 진화 `B` 별도 런 확인) → `5F RUN_VICTORY` → `1F RUN_DEFEAT` → 재시작(`SCOUT`) → `?renderer=2d` 비교 경로 정상 동작.
  - **`MOVING` 중 `MutationObserver` 실측**: 진입 프레임(`IDLE → MOVING`) `7건`, 진입 150ms 이후 **2.0초 질주 구간 DOM 변경 `0건`**. (참고: 헤드리스 Linux 한글 폰트 미설치로 스크린샷 한글은 `□`로 표시. 빠른 페이지 전환 시 `AudioContext is closed` promise 거부는 기존 `WebAudioAdapter` 동작으로 미수정.)

## `0.0.14` — 2026-12-29 (Slice 4a 프로토타입)

> 사용자 결정(2026-12-29: **2.5D Blender `.glb` + Three.js WebGL2 기본**, **UI Svelte는 Slice 4b에서 도입**) 및 `[Gemini 제안]`(`docs/advisor/gemini-next-after-3d-answer.md` 2절) 기반의 **Slice 4a**(Blender CLI 절차적 `.glb` 빌드 파이프라인 · `StageRendererPort` Three.js 2.5D 어댑터 · `Space` Z축 부유/그림자/착지 링 · 우클릭 `2×2` 물리적 3D 회전 · 기존 2a/2b 방해 3D 매핑 · `?renderer=2d` 비교 경로) 수직 슬라이스다. Slice 4b(Svelte)·Slice 4c(고급 연출/적 4상태 애니/Canvas 2D 제거)·15층/유닛풀 확장·유물 추가는 제외했고, `src/domain/`, `src/domain/run/`, `src/config/provisional.ts`, 기존 `src/sim` 및 게이트 판정 코드는 **수정하지 않았다(0줄 변경).**

- 설계 근거 및 시각 참고 아카이브(`100644`):
  - `docs/advisor/gemini-next-after-3d-answer.md` (원본 복사).
  - `docs/visual/moodboard-a-25d.png` (선택된 2.5D 무드보드).
  - `docs/reference/sheet1-art-bible.png` (2.5D 아트 바이블 시트 1 — 보석 실루엣·다크 슬레이트 보드 팔레트·3단 셀 셰이딩 기준).
  - `docs/05-audiovisual.md`, `docs/06-tech-stack-and-architecture.md`, `docs/07-decisions-and-open-questions.md`에 렌더러·UI 사용자 결정 기록.
- Blender 5.3.1 CLI 절차적 `.glb` 파이프라인 (`tools/blender/`, `npm run assets:build`):
  - `common/scene.py`, `common/materials.py`, `common/export_glb.py`, `build_gems.py`(아트 바이블 기준 면 분할 보석 6종: 불=불꽃 루비+황금 속불꽃, 물=물방울, **나무=내부 육각 링·방사 능선 분할 정육각형**, 빛=8각 별 다이아몬드, 어둠=우상향 개방 초승달, 회복=하트 + 검은 외곽선 백킹 `+` 강화 마크), `build_board.py`(6×5 다크 슬레이트 프레임 `#1C232E`·`#2C3545`·`#3E4B5E`·`#5B6B80` + `#52E5F5` 청록 발광 림 + 석조/황동 톱니 미니어처 받침대), `build_hazards.py`(잠금 intact/cracked, 전선 포스트, 사선 테이프, 구름, 독 바닥), `build_enemies.py`(프로토타입 시계태엽 석조 골렘 1종), `build_all.py`.
  - `public/assets/models/*.glb` 16종 생성(총 `491,496 bytes`, 약 `480.0 KB`, `gem_wood.glb` `19.9 KB`, 최대 `enemy_pedestal.glb` `177.7 KB`). 동일 입력 2회 빌드 SHA-256 해시 **전부 동일(`DETERMINISTIC_REBUILD=YES`)**. Blender 없이도 `vite build` 가능.
  - `.gitignore`에 `__pycache__/`, `*.pyc` 추가.
- Three.js 2.5D 어댑터 (`src/adapters/three25d/`, `three` `0.188.0`, `@types/three`, WebGL2 기본):
  - `StageRendererPort` 계약 변경 없이 17개 모듈로 분리 구현(전 파일 ≤ 249줄: `boardOverlayLines.ts`, `heldOrbView.ts`, `effectEvents.ts` 분리 추가).
  - `BOARD_PALETTE`(`#1C232E`, `#2C3545`, `#3E4B5E`, `#5B6B80`, `#52E5F5`) 상수로 보드 타일(`0x2c3545` / `0x1c232e`), 프레임 폴백(`0x3e4b5e`), 림/착지 링/브래킷/타이머/부유 원호/회전 파티클 색을 아트 바이블 시트에 통일.
  - 직교 카메라(`OrthographicCamera`, CSS 픽셀 1:1 매핑), 3단 셀 셰이딩 램프(`[82, 178, 255]`) + 저앰비언트/좌상단 키 `DirectionalLight` 조명 밸런스, 부유 보석 하단 전용 소프트 그림자 디스크 및 깊이 정렬된 `#52E5F5` 착지 링(`z=0.56`, 부유 보석 아래), 우클릭 `2×2` 시계방향 물리적 3D 회전(`+π/2 → 0` + Z 리프트), 기존 2a/2b 방해 기믹 3D 매핑.
  - 입력은 **raycasting 없이** 기존 `PointerEvent.getCoalescedEvents()` + 2D `BoardRect` 수학 매핑을 유지.
  - `.glb` 로드 실패 시 콘솔 오류 기록 + 단순 대체 메시 폴백으로 화면이 검게 비지 않도록 처리.
- 렌더러 전환 (`src/main.ts`, `src/adapters/dom/overlay.ts` 1줄 배지 `Slice 4a`, `index.html`):
  - 기본 렌더러 `Three25DRenderer`, 4a 동안만 `?renderer=2d` 쿼리로 `Canvas2DRenderer` 비교 경로 유지. Vanilla DOM 오버레이 유지(`svelte` 미도입).
- 검증 결과 (아트 바이블 정합화 반영 후):
  - `npm run assets:build`: EXIT 0 (2회 빌드 SHA-256 동일 `DETERMINISTIC_REBUILD=YES`, 총 `491,496 bytes`)
  - `npm run typecheck`, `npm run lint`, `npm run format:check`: EXIT 0
  - `npm test`: EXIT 0 (14파일 63테스트 통과)
  - `npm run build`: EXIT 0 (`vite build` 277ms)
  - `npm run sim:balance`: EXIT 0 (하드 게이트 PASS; `FLOOR 3콤+ 1.0x` `0/2476턴 0.00%`; 기존 수치 기준 진단 경고 4건 미달 유지 — `FLOOR 1.0x 5.6%`, 최소 `×1`, `TTK 4.30x`, `DPS 4.26x`, **수치 밸런스 통과 아님**)
  - `npm run sim:run`: EXIT 0 (40/40 클리어, 하드 게이트 5종 PASS, `SCOUT 10.8T <= NO_SWAP 12T & WORST 16.8T`, `3콤+ 1.0x 0/467턴 0%`, 죽은 유닛 `0기`)
- 브라우저 확인 (`chrome-headless-shell`, SwiftShader WebGL2, CDP, `1280×720`):
  - 아트 바이블 수정 후 2.5D 기본 화면(`isWebGL2: true`, 콘솔 오류 `0건`, `/tmp/puzzle-agy/s4afix-default-25d.png` 및 보드 확대 `/tmp/puzzle-agy/s4afix-board-closeup.png`)과 `Space` 부유 화면(`isHovering: true`, `hoverGauge: 3/4`, `/tmp/puzzle-agy/s4afix-hover-25d.png` 및 확대 `/tmp/puzzle-agy/s4afix-hover-closeup.png`), `?renderer=2d` 비교 화면(`has2d: true`, `/tmp/puzzle-agy/s4afix-compare-2d.png`)을 직접 열어 확인. 나무 보석이 정면에서 내부 면 분할이 있는 정육각형으로 읽히고, 불(불꽃 루비)·물(물방울)·빛(8각 별)·어둠(초승달)·회복(하트) 실루엣, 3단 셀 명암(하이라이트/중간/그림자), 다크 슬레이트 보드 및 `#52E5F5` 발광 림, 부유 보석 아래 착지 링 깊이 정렬을 육안 확인. (헤드리스 Linux 한글 폰트 미설치로 스크린샷 한글은 `□`로 표시.)

## `0.0.13` — 2026-12-29 (Slice 3d 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-next-after-3c-answer.md` 2절) 기반의 **Slice 3d**(유닛 A/B 진화 분기 훅 · 4F `evolve_choice` 배치 · 10기 × A/B 20종 임시 진화 카탈로그 · 얇은 Vanilla DOM 진화 선택 뷰 및 5F 정찰 진화 배지 · `RunPolicy.pickEvolution` 훅 · 계약 테스트) 수직 슬라이스다. Slice 4(비주얼 스파이크·UI 프레임워크·렌더러 교체)·15층/유닛풀 확장·유물 추가·시각 애셋/이미지 생성은 제외했고, 전투 코어(`src/domain/*.ts`), 기존 전투 봇(`src/sim/policy.ts`, `profiles.ts`, `runner.ts` 등), `sim:run`·`sim:balance` 하드 게이트/진단 기준은 일절 수정하지 않았다. `src/adapters/dom/overlay.ts`는 상단 버전 배지 1줄(`Slice 3c → Slice 3d`)만 변경했다.

- 순수 런 도메인 진화 분기 확장 (`src/domain/run/`):
  - `run-evolution.ts` (신규, 239줄): `EvolutionBranchId = 'A' | 'B'`, `UnitEvolutionDef` / `UnitEvolutionCatalog`, 순수 패치 함수 `resolveEvolvedUnit()`(원본 `PartyUnit` 불변, 데이터 부재 시 동일 참조 반환), `getEligibleEvolutionUnitIds()`, `resolveEvolvedRoster()`, `handlePickEvolution()`(미보유·중복 진화·잘못된 분기 거부).
  - `run-types.ts`: `RunPhase`에 `'EVOLVE_REWARD'`, `FloorRewardSpec`에 `{ kind: 'evolve_choice' }`, `RunState`에 `evolvedUnits`, `RunIntent`에 `PICK_EVOLUTION`, `RunEvent`에 `EVOLVE_OFFERED`/`UNIT_EVOLVED`, `RunConfig`에 선택적 `evolutionCatalog` 추가.
  - `run-battle-bridge.ts`: `resolveRunActiveUnits()`/`resolveRunBenchUnits()`가 `evolvedUnits`를 해석해 다음 층 정찰·전투 스냅샷에 주입.
  - `run-rewards.ts`: `evolve_choice` 층 클리어 시 미진화 보유 유닛이 있으면 `EVOLVE_REWARD`로 전이하고, 없으면 `BONUS_REWARD`로 폴백.
  - `run-reducer.ts`: `evolvedUnits: {}` 초기화(`RESTART_RUN` 포함) 및 `PICK_EVOLUTION` 라우팅.
- 임시 진화 데이터 및 보상 배치 (`src/config/provisional.ts`, `[PROVISIONAL]`):
  - `provisionalUnitEvolutions`: 기존 10기 × A/B 총 20종 정의. **A분기(고점 특화)**는 배수·연장·쿨다운 강화, **B분기(약점 보완·역할 전환)**는 부속성·스킬·리더 피벗으로 구성. 20종 전부 표준 3콤보+ 입력 4종에서 리더 배수 `≥ 1.8x`.
  - `provisionalFloors`: 4F 보상을 `bonus_choice` → `evolve_choice`로 변경(1줄 원복·이동 가능). 5층 구성 유지.
- 얇은 Vanilla DOM 뷰 및 정찰 배지 (`src/adapters/dom/evolve-view.ts` 신규 185줄, `overlay-shell.ts`, `scout-view.ts`, `src/ports/overlay.ts`, `src/main.ts`, `src/styles.css`, `index.html`, `overlay.ts` 1줄 배지):
  - 미진화 유닛 선택 스트립 + A/B 분기 변경점(속성·ATK·RCV·역할·리더·스킬 diff) 비교 카드 2장 + 확정 후 5F `SCOUT` 진입.
  - 5F `SCOUT`의 출전/보관함 카드에 진화 배지(`진화 A` / `진화 B`, 툴팁에 분기 제목·설명) 표시. `overlay.ts`의 `syncRunFloorBar` 보상 완료 표기 로직은 무수정 유지(4F 보상 화면 중 상단 `4F ●` 표시).
- 런 하네스 확장 (`src/sim/run/run-policy-types.ts`, `run-policies.ts`, `run-runner.ts`, `cli-run.ts`):
  - `RunPolicy.pickEvolution(state, eligibleUnitIds, ctx)` 훅 추가(`SCOUT_COUNTER_SWAP`: 5F 보스 예고 기준 A/B 최적 선택, `WORST_DRAFT_NO_COUNTER`: 비최적 선택, `NO_SWAP_PASSIVE`: 첫 유닛 `A`, `RANDOM_DRAFT_GREEDY`: 결정론적 난수).
  - `FloorScoutSnapshot.evolvedUnits`·`RunRecord.evolutionHistory`·CLI 정책별 A/B 선택 요약 추가. `PROVISIONAL_WEAK_RUN_BOOKMARKS` 5건은 변경 없음 확인.
- 계약 테스트 (`tests/run-evolution.test.ts` 신규 244줄, `tests/run.test.ts` 4F 기대값 `BONUS_REWARD → EVOLVE_REWARD`):
  - 불변성·중복/무효 거부·전투 스냅샷 반영·`RESTART_RUN` 초기화, 10기×A/B 20종 표준 3콤보 입력 4종 `≥ 1.8x`, 5F `SCOUT` 북마크 리플레이 `evolvedUnits` 일치, 미진화 유닛 없음 시 `BONUS_REWARD` 폴백 (총 14파일 63테스트).
- **`npm run sim:run` 실측 결과 (기본 5시드 40런, EXIT 0 — 기준 미완화):**
  - 하드 게이트 5종: 소프트락 `0건`(PASS), `WORST × SKILLED` 5F `5/5`(100%, PASS), 스왑 단조성 `SCOUT 10.8T <= NO_SWAP 12T & WORST 16.8T`(PASS), 실력 단조성(PASS), 1F~2F 즉사 `0건`(PASS).
  - 정책별 평균 턴(all/clr): `NO_SWAP` `12.80/12.80`·`11.20/11.20`, `WORST` `17.40/17.40`·`16.20/16.20`, `RANDOM` `12.80/12.80`·`10.40/10.40`, `SCOUT` `12.00/12.00`·`9.60/9.60`.
  - 정책별 진화 선택: `NO_SWAP` `A=10 B=0` (`proto-fire-painter:A`), `WORST` `A=10 B=0` (`proto-fire-painter:A`), `RANDOM` `A=4 B=6`, `SCOUT` `A=0 B=10` (`proto-fire-painter:B` — 5F 불 흡수 회피·목 붓질·도형 리더 피벗).
  - 진단: `WORST vs SCOUT` `1.56x ≤ 2.0x`(OK), 최소 `×1` / 전체 `1.0x` `41/512턴(8%)` / **3콤+ `1.0x` `0/467턴(0%)`**(WARN), 죽은 유닛 `0기`(10기 전원 1회+ 출전, OK), 북마크 5건(OK).
- **`npm run sim:balance` 실측 결과 (EXIT 0 — 기준 미완화):**
  - 하드 게이트 PASS, `FLOOR 3콤+ 1.0x` `0/2476턴(0.00%)`, `FLOOR 전체 1.0x` `149/2656턴(5.6%)`. 기존 수치 기준 진단 경고 4건 미달 유지(`FLOOR 1.0x 5.6%`, 최소 `×1`, `TTK 4.30x`, `DPS 4.26x` — 수치 밸런스 통과 아님).
- 브라우저 E2E 확인 (`chrome-headless-shell`, CDP, 1280×720, `?debug=1`):
  - `1F DRAFT_REWARD` → `2F BONUS_REWARD` → `3F DRAFT_REWARD` → `4F EVOLVE_REWARD`(유닛 6기 전환·A/B 비교 카드 2장, 수평/수직 오버플로 0) → B분기 확정(`proto-fire-painter:B`) → `5F SCOUT`(`진화 B` 배지·부속성 `fire/wood`·카운터 배지·출격 버튼 무잘림) → `5F RUN_VICTORY`(10T, HP 120/120) → `RESTART_RUN`(1F `SCOUT`, `evolvedUnits: {}`, 4+0 로스터), 콘솔 오류 0건. (헤드리스 Linux 한글 폰트 미설치로 스크린샷 한글은 `□`로 표시.)

## `0.0.12` — 2026-12-29 (Slice 3c 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-next-after-3b2-answer.md`) 기반의 **Slice 3c**(정찰 정책 리더/카운터 서브 스왑 분리 · 10기 유닛풀 리더 저점·역할 정비 · 정찰 화면 가독성 보강 · 취약 런 북마크 갱신 · 10기 리더 저점 계약 테스트) 수직 슬라이스다. Slice 3d·Slice 4(비주얼 스파이크·UI 프레임워크·렌더러 교체)·시각 애셋 시트·이미지 생성은 제외했고, 전투 도메인(`src/domain/`), 런 도메인(`src/domain/run/`), 기존 전투 봇(`src/sim/policy.ts`, `profiles.ts`, `runner.ts` 등), `sim:run`·`sim:balance` 하드 게이트/진단 기준은 일절 수정하지 않았다.

- `SCOUT_COUNTER_SWAP` 정책의 리더/서브 스왑 분리 (`src/sim/run/run-scout-eval.ts` 301줄, `src/sim/run/run-policies.ts` 348줄):
  - `scoreLeaderForScout()`: 기대 리더 배수(선언적 티어 도달률 추정)·3콤보 저점 안정성·파티 속성 시너지·기본 ATK 기준으로만 리더 슬롯을 평가하고, 액티브 스킬 카운터 역할을 리더 점수에서 완전히 배제했다. 동일 리더 아키타입 간 불필요한 교체를 막고, 리더 슬롯을 보호한 채 비리더(서브) 슬롯만 카운터 스왑 대상으로 삼는다.
  - `scoreSubForScout()` / `getFloorCounterMatches()`: 연속형 HP 방어 가중치(`defenseScale`: `HP ≥ 95%` `0.7` → `HP ≤ 60%` `1.5`), 속성 상성, `BRUSH_PAINT` 대상 색 상성·독 정화, `TIME_SCALE` 연장/감속, `ENEMY_DELAY` 지연 턴 수, `HAZARD_PAUSE` 지속 턴(×0.9), `CONVERT_AND_SHIELD` 회복량·경감률·지속 턴(`turnScale`)·근성 5회복 세로 추가타 시너지를 반영한다. 드래프트는 동일 스킬 업그레이드 벌점 없이 전체 로스터 기준 미보유 스킬 종류 보너스(`+0.3`), 역할 태그(`offense_engine`/`counter_survival`) 균형 보정(`+1.0`), 이번 런에서 이미 드래프트한 스킬 종류 중복 억제(`-0.8`)를 적용한다.
  - 다른 3종 정책(`NO_SWAP_PASSIVE`, `WORST_DRAFT_NO_COUNTER`, `RANDOM_DRAFT_GREEDY`)과 `run-counter-eval.ts` 기존 함수는 무변경.
- 10기 유닛풀 리더 저점 및 역할 정비 (`src/config/provisional.ts`, 기존 전투 프리미티브만 사용):
  - `PROVISIONAL_LEADERS.multicolor`: `4색+ ×3.5 / 3색+ ×2.2 (스킬턴 ×1.2) / 3콤+ ×1.8` fallback `floor` 티어 추가.
  - `PROVISIONAL_LEADERS.healCross`: `회복 십자 ×4.5/40% / 회복 3+ ×2.2/20% / 3콤+ ×1.8` fallback `floor` 티어 추가(경감은 회복 조건 유지).
  - 추가 유닛 역할 차별화: `proto-tide-aegis`(`water/wood` 고유 속성 조합 + 유일한 다중턴 2T 방어막 `회복 5 + 방어 45% 2T`, `cd=4`, 세로 회복 추가타·근성 대응, ATK 145/RCV 45), `proto-moss-scribe`(목 붓질 6s, 독 정화 + 5F 물 역상성, ATK 175), `proto-dawn-chime`(`light/wood`로 5F 불 흡수 함정 제거, 감속 0.45배 +2.5s, ATK 155). 기존 샌드박스 파티 3종은 미변경.
- 정찰 화면(SCOUT) 최소 가독성 보강 (`src/adapters/dom/scout-view.ts` 306줄, `src/styles.css`, `index.html`, `src/adapters/dom/overlay.ts` 1줄 버전 배지):
  - `getFloorCounterMatches()` 순수 헬퍼를 재사용해(Node 전용 코드 미포함) 출전·보관함 카드에 **리더 효과**(금색 `♛ 적용중 · ...` / `♛ ...`)와 **서브 카운터 매칭 배지**(하늘색 스킬 카운터, 초록 유리 속성, 빨강 흡수 주의, 회색 범용 서브)를 시각적으로 분리 표시하고 범례를 추가했다.
  - `1280×720` 뷰포트에서 `3층 전투 출격 →` 버튼까지 스크롤 잘림 없이 한 화면에 들어가도록 세로 여백을 미세 조정했다.
- 취약 런 북마크 갱신 & 불변식 계약 테스트:
  - `PROVISIONAL_WEAK_RUN_BOOKMARKS`를 갱신된 `npm run sim:run` 상위 5건(`s4242__NO_SWAP_PASSIVE__BASELINE__F3`, `s4242__RANDOM_DRAFT_GREEDY__BASELINE__F3`, `s4242__SCOUT_COUNTER_SWAP__BASELINE__F3`, `s2025__WORST_DRAFT_NO_COUNTER__BASELINE__F3`, `s4242__WORST_DRAFT_NO_COUNTER__SKILLED__F5`)으로 교체.
  - `tests/run-sim.test.ts` (4) 추가: `provisionalUnitPool` 10기 전원이 3콤보 표준 입력 4종(`3색+회복`, `공격 3색`, `2색`, `단색`)에서 리더 배수 `≥ 1.8x`를 보장하는 불변식 계약 테스트(총 13파일 59테스트).
- **`npm run sim:run` 실측 결과 (기본 5시드 40런, EXIT 0 — 기준 미완화):**
  - 하드 게이트 1(소프트락 0): **PASS** (`0건`)
  - 하드 게이트 2(`WORST_DRAFT_NO_COUNTER × SKILLED` 5F 클리어율 100%): **PASS** (`5/5`, `100%`)
  - 하드 게이트 3(PvZ 덱 스왑 보상 단조성): **PASS** (`SCOUT 10.8T <= NO_SWAP 12.1T & WORST 17T`, 기존 `14.4T` → `10.8T`)
  - 하드 게이트 4(전 정책 실력 단조성): **PASS**
  - 하드 게이트 5(1F~2F 즉사 0): **PASS** (`0건`)
  - 정책별 평균 턴: `NO_SWAP` `12.80/11.40`, `WORST` `17.60/16.40`, `RANDOM` `12.80/10.40`, `SCOUT` **`12.00/9.60`**.
  - 진단 1(WORST vs SCOUT): **OK** (`1.57x ≤ 2.0x`)
  - 진단 2(층별 리더 배수 저점): **WARN** (최소 `×1`, 전체 `1.0x` `41/515턴 (8%)`, **3콤+ `1.0x` `0/470턴 (0%)`** — 기준선 `5.5%` → `0%`)
  - 진단 3(죽은 유닛, 기본 5시드): **OK** (`10기 전원 1회 이상 출전` — `time-stopper 4`, `ward-keeper 1`, `tide-aegis 5`, `moss-scribe 2`, `dawn-chime 2`, `void-lancer 6`). 독립 25시드 2종 교차 검증에서도 모두 10기 전원 영입·출전 확인.
- **`npm run sim:balance` 실측 결과 (EXIT 0):**
  - 하드 게이트: **PASS**, `FLOOR 3콤보+ 1.0x 추락`: `45/2491턴(1.80%)` → **`0/2476턴(0.00%)`**, `FLOOR 전체 1.0x 추락`: `7.3%` → `5.6%`(`149/2656턴`).
  - 기존 수치 기준 진단 경고 4건 미달 유지(`FLOOR 1.0x 5.6%`, 최소 `×1`, `TTK 4.30x`, `DPS 4.26x` — 수치 밸런스 통과 아님).
- 브라우저 확인: `chrome-headless-shell`(CDP, 1280×720)로 `?debug=1` 접속 → `s7777__SCOUT_COUNTER_SWAP__BASELINE__F3` 로드 → 리더 효과(`♛ 적용중 · 다속성 공명`)와 서브 카운터 배지(`독 정화`, `시간 연장`, `적 지연`, `회복·방어`, `유리 속성`, 보관함 `흡수 카운터`) 구분·오버플로 없음·버튼 무잘림 확인 → 리더 유지(`proto-fire-painter`) 상태에서 서브 스왑(`proto-abyss-breaker` → slot 1) 확인 → 3F→4F→5F `RUN_VICTORY`(13턴, HP 120/120, 6기, +15% ATK) 완주, 콘솔 오류 0건. (헤드리스 Linux 환경 한글 폰트 미설치로 스크린샷 한글은 네모 `□`로 표시됨.)

## `0.0.11` — 2026-12-29 (Slice 3b-2 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-next-after-3b1-answer.md`) 기반의 **Slice 3b-2**(런 단위 헤드리스 시뮬레이션 CLI `npm run sim:run` + 브라우저 취약 런 로더) 수직 슬라이스다. Slice 4(비주얼 스파이크·UI 프레임워크·렌더러 교체)·시각 애셋 시트·이미지 생성은 제외했고, 전투 도메인(`src/domain/`), 런 도메인(`src/domain/run/`), 기존 전투 봇(`src/sim/policy.ts`, `profiles.ts`, `runner.ts` 등), `sim:balance` 수치 기준은 수정하지 않았다.

- 런 단위 헤드리스 시뮬레이션 (`src/sim/run/`, `scripts/sim-run.mjs`, `npm run sim:run`):
  - `run-policy-types.ts`(225줄), `run-counter-eval.ts`(208줄), `run-policies.ts`(254줄), `run-battle-driver.ts`(153줄), `run-runner.ts`(284줄), `run-diagnostics.ts`(205줄), `run-aggregate.ts`(221줄), `cli-run.ts`(108줄), `scripts/sim-run.mjs`(12줄).
  - 5개 고정 시드(`[1001, 2025, 4242, 7777, 9999]`) × 4종 런 정책(`NO_SWAP_PASSIVE`, `WORST_DRAFT_NO_COUNTER`, `RANDOM_DRAFT_GREEDY`, `SCOUT_COUNTER_SWAP`) × `BASELINE`/`SKILLED`(총 40런, 약 1초 완주, `--with-floor` 시 60런).
  - **`npm run sim:run` 실측 결과 (EXIT 1 — 게이트 3 미달, 기준 미완화 정직 보고)**:
    - 하드 게이트 1(소프트락 0): **PASS** (`0건`)
    - 하드 게이트 2(`WORST_DRAFT_NO_COUNTER × SKILLED` 5F 클리어율 100%): **PASS** (`5/5`, `100%`)
    - 하드 게이트 3(PvZ 덱 스왑 보상 단조성, 클리어 런 평균 기준): **FAIL** (`SCOUT 14.4T <= NO_SWAP 12.1T & WORST 17.8T` — 원인: `SCOUT_COUNTER_SWAP` 휴리스틱이 71.3% `full` 발동률·평균 `×3.22`인 `leader-multicolor`를 내려놓고 `leader-combo`(`5.0%`·`×2.12`) 및 `leader-heal-cross`(`3.0%`·`×2.02`)로 전환. 실제 리더 아키타입 밸런스 편차 및 휴리스틱 한계)
    - 하드 게이트 4(전 정책 실력 단조성 `SKILLED ≥ BASELINE`): **PASS**
    - 하드 게이트 5(1F~2F 초반 억까 즉사 0건): **PASS** (`0건`)
    - 진단 1(정책 간 런 총 턴 격차 `WORST vs SCOUT`): **OK** (`1.24x ≤ 2.0x`)
    - 진단 2(런 내 층별 전투 저점 추적): **WARN** (최소 `×1`, 전체 `1.0x` `78/561턴 (13.9%)`, 3콤+ `1.0x` `28/506턴 (5.5%)`)
    - 진단 3(죽은 유닛 검출): **WARN** (`SCOUT_COUNTER_SWAP` 5시드 미영입·미출전: `proto-tide-aegis`, `proto-moss-scribe`, `proto-dawn-chime`)
    - 진단 4(최저 잔여 HP/취약 층 랭킹): **5건** (`PROVISIONAL_WEAK_RUN_BOOKMARKS` 수록, 모두 3F)
- 브라우저 취약 런 로더 (Vanilla DOM, Node 전용 코드 미포함):
  - `src/adapters/dom/{overlay,overlay-shell,scout-view}.ts`, `src/ports/overlay.ts`, `src/main.ts`, `src/styles.css`, `src/config/provisional.ts`, `index.html`.
  - 기존 샌드박스 취약 시나리오 로더와 동일한 상단 노출 패턴으로 런 모드 층 진행 바 옆에 `취약 런 로드…` 드롭다운 추가(1280px 단일 행 48px 무오버플로 확인).
  - JSON 강제 주입 없이 `replayBookmarkToScout()`로 1F→`targetFloor` `SCOUT`까지 결정론적 의도 리플레이 후 직접 덱 스왑·플레이 가능.
- 핵심 계약 테스트 (`tests/run-sim.test.ts`, 104줄): 결정론, 음수 계약(5F 고체력+영구 무효 주입 시 FAIL), 북마크 리플레이 일치 3종 (총 13파일 58테스트).
- `Slice 3b-1` 소형 정리(별도 커밋 `dafdbb7`): `CHANGELOG.md`의 `run-types.ts` 줄 수 `179→172` 정정, `RUN_VICTORY` 시 상단 5F 트래커 체크 표시(`✓`) 수정.
- 브라우저 확인: `chrome-headless-shell`(CDP, 1280×720)로 북마크 로드(`3F SCOUT`, `atkBonusRate: 0.15`, `restedUnitIds: ['proto-tide-aegis']`) → DOM 덱 스왑 → 3F 전투 클리어(`DRAFT_REWARD`) → `RUN_VICTORY`(5F `✓`) → 샌드박스 전환, 콘솔 오류 0건 확인. (헤드리스 Linux 환경에 한글 CJK 폰트 미설치로 스크린샷 한글은 네모 `□`로 표시됨.)
- `sim:balance` 상태: 하드 게이트 PASS, 기존 수치 기준 진단 경고 4건 미달 유지(`FLOOR 1.0x 7.3%`, 최소 `×1`, `TTK 4.30x`, `DPS 4.26x`).

## `0.0.10` — 2026-12-29 (Slice 3b-1 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-next-after-3a-answer.md`) 기반의 **Slice 3b-1**(3중 택1 유닛 영입 · 비드래프트 층 보상 · 임시 10기 유닛풀 · 런 모듈 분해) 수직 슬라이스다. Slice 3b-2(`npm run sim:run`·브라우저 층 로더)·시각 애셋 시트·UI 프레임워크(React/Svelte)는 제외했고, `src/sim` 퍼즐 AI와 기존 전투 리듀서(`src/domain/reducer.ts`, `skills.ts` 등)는 수정하지 않았다.

- 순수 런 도메인 확장 및 분해 (`src/domain/run/`, 브라우저/DOM import 0건):
  - `run-types.ts`(172줄): `FLOOR_CLEAR`를 `DRAFT_REWARD` / `BONUS_REWARD`로 대체, `FloorRewardSpec`, `RunBonusOption`, `RunModifiers`, `PICK_DRAFT_UNIT` / `SKIP_DRAFT` / `PICK_RUN_BONUS` 추가.
  - `run-draft.ts`(171줄): 런 시드·층 파생 결정론적 3중 택1 후보 추출(보유/중복 제외, `offense_engine`/`counter_survival` 역할 태그 균형 혼합 `[PROVISIONAL]`), 후보 외 ID 및 `allowDraftSkip: false` 시 스킵 거부, 영입 유닛 보관함 편입.
  - `run-rewards.ts`(217줄): 층 클리어 자동 회복(최대 HP 25%)·벤치 휴식 선충전 유지, `draft_3`/`bonus_choice`/`none` 보상 전이, `HEAL_RATIO`(상한 클램프)·`RUN_ATK_BOOST`(누적, 소수점 오차 반올림) 처리.
  - `run-battle-bridge.ts`(185줄): 기존 전투 리듀서 무수정으로 `runModifiers`(`atkBonusRate`, `bonusMaxHp`)를 전투 시작 설정/스탯에 주입, 정찰 미리보기(`createFloorScoutPreview`)와 `START_FLOOR_BATTLE` 일치 유지.
  - `run-reducer.ts`(277줄): `startingBenchIds` 지원(기본 4+0), 얇은 상태 전이 라우터로 축소.
- 임시 설정 확장 (`src/config/provisional.ts`, `[PROVISIONAL]`, 기존 샌드박스 파티·적·취약 시나리오·`sim:balance` 대상 무변경):
  - `src/domain/types.ts`: 선택적 `UnitRoleTag`(`offense_engine` | `counter_survival`) 추가.
  - `provisionalFloors[].reward`: `1F(draft_3) → 2F(bonus_choice) → 3F(draft_3) → 4F(bonus_choice) → 5F(none)`.
  - `provisionalBonusPool`: `최대 HP 40% 회복` vs `전투 각성 ATK +15%`.
  - `provisionalUnitPool`: 기존 6기(`proto-time-stopper`, `proto-ward-keeper` 포함) + 기존 스킬 프리미티브/리더 조합 신규 4기(`proto-tide-aegis`, `proto-moss-scribe`, `proto-dawn-chime`, `proto-void-lancer`).
  - `PROVISIONAL_RUN_CONFIG`: `startingBenchIds: []`(4기 출전 + 0기 보관함), `maxBenchSize: null`, `allowDraftSkip: false`.
- Vanilla DOM 오버레이 분해 (`src/adapters/dom/`, 기존 `runOverlay.ts` 579줄 제거):
  - `overlay-shell.ts`(148줄), `overlay-shared.ts`(167줄), `scout-view.ts`(265줄), `draft-view.ts`(109줄), `reward-view.ts`(135줄).
  - 드래프트 카드 3장(주/부속성, 역할 태그, 리더/스킬 요약, 상단 다음 층 예고 1줄), 비드래프트 2택 카드(회복량·누적 ATK 미리보기), 빈 보관함 안내, 런 공격력 보너스 칩, 승리/패배 배지 컬러 보강, 샌드박스 전환 시 잔류 말풍선 초기화.
- 개발 전용 검증 훅 (`src/dev/runDebugHook.ts`): `import.meta.env.DEV && ?debug=1`일 때만 동적 로드(프로덕션 번들·일반 플레이 미노출). 전투 규칙·적 HP 변경 없이 기존 `src/sim/policy.ts` 의도로 5층 `RUN_VICTORY` 및 `RUN_DEFEAT` 실제 UI 확인.
- 계약 테스트 확장: `tests/run-draft.test.ts`, `tests/run-rewards.test.ts` 신규 및 `tests/run.test.ts` 확장 (총 12파일 55테스트, 기존 51테스트 무회귀).

## `0.0.9` — 2026-12-29 (Slice 3a 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-next-after-2e-answer.md`) 기반의 **Slice 3a**(정찰 · PvZ식 보관함/출전 4슬롯 덱 스왑 · 5층 미니 등반 루프)와 준비 정리 2건(브라우저 점검 기록, `sim:balance` 게이트 계층 분리) 수직 슬라이스다. Slice 2f·Slice 3b(3중 택1 드래프트·런 하네스)·무거운 퍼즐 AI(MCTS/빔서치)·UI 프레임워크(React/Svelte)는 제외했다. 기존 전투 도메인(`src/domain/*.ts`)은 수정하지 않았으며, 기존 미정 임시값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)과 `src/sim` 퍼즐 AI(`board-scan`, `route-builder`, `profiles`, `policy`)는 그대로 유지/동결했다.

- 준비 정리 1 — `tape_wire` / `absorb_resolve` 브라우저 손맛 점검 기록 (자동화 브라우저 조작, 사람 직접 플레이 아님):
  - `tape_wire`(seed 4242, weak, L2): 부유 없이 전선 횡단 시 `-1.5s`(약 `8s → 6.4s`), `Space` 부유 통과 시 무감전 + 1칸 이동 후 게이지 `3/4` 표시. 짧은 사람식 경로(5~7수, 약 `1.5~1.9s`)에서 1회 감전 후에도 약 `5.3s`가 남아 회복 불가 수준이 아니므로 `wireTimePenaltyMs(1500ms)`와 전선 배치·수를 변경하지 않음.
  - `absorb_resolve + weak`: 흡수로 인한 저피해는 덱 스왑으로 풀 격차로 보고 수치 미변경.
- 준비 정리 2 — `sim:balance` 하드 게이트 vs 진단 경고 계층 분리 (별도 `chore` 커밋, 통과 기준 완화 아님):
  - 기존 수치 기준(`TTK ≤ 2.0x`, `DPS ≤ 2.5x`, `저점 ≥ 1.8x`, `FLOOR 1.0x 추락 0%`)은 삭제하지 않고 `[진단 경고]`로 계속 출력(여전히 4건 미달 사실 그대로 보고, 기존 수치 밸런스가 통과한 것이 아님).
  - 하드 게이트(종료 코드): 소프트락 `0`, 2턴 내 즉사 `0`, 전 시드 `SKILLED ≥ BASELINE ≥ FLOOR`(평균 DPS), `FLOOR` 3콤보+ 1.0x 추락률 `≤ maxFloor3PlusCollapseRate` (`0.03`, `[PROVISIONAL]`).
  - 실측 정정: `d87836d` 기준 3콤보+ `FLOOR` 1.0x 추락은 조언자 추정(`12/2491`, `0.48%`)이 아니라 **`45/2491턴(1.81%)`**(`leader-combo/shape` 0건, `heal-cross` 37건 + `multicolor` 8건). 단일 리더 `floor` 회귀 포착용 임시 상한으로 `0.03`(3.0%) 적용.
  - `tests/balance-harness.test.ts`에 하드 게이트 vs 진단 경고 분리 계약 테스트 추가.
- 순수 TypeScript 런 도메인 신설 (`src/domain/run/`, 브라우저/DOM import 0건, `eslint.config.js` 순수성 규칙 적용):
  - `run-types.ts`: `RunPhase`(`SCOUT`/`BATTLE`/`FLOOR_CLEAR`/`RUN_VICTORY`/`RUN_DEFEAT`), `FloorDef`, `RunConfig`, `RunState`, `RunIntent`(`SWAP_ROSTER_UNIT`/`SELECT_RUN_LEADER`/`START_FLOOR_BATTLE`/`ADVANCE_FLOOR`/`RESTART_RUN`/`BATTLE_INTENT`), `RunEvent`, `FloorScoutPreview`.
  - `run-reducer.ts`: 전투 중 `BATTLE_INTENT`를 기존 전투 `reduce()`에 무수정 위임하고 `VICTORY`/`DEFEAT` 도달 시에만 런 상태로 승격. 정찰 미리보기(`createFloorScoutPreview`)와 `START_FLOOR_BATTLE`이 동일 헬퍼(`buildFloorBattleState`)로 100% 일치 보장. `unitCooldowns` + `restedUnitIds`로 기존 전투 도메인 수정 없이 `benchRestPrecharge` 구현.
- 임시 런 설정 (`src/config/provisional.ts`, `[PROVISIONAL]`):
  - 5층 미니 타워(`provisionalFloors`): 1F 기본(`5000`) → 2F 잠금+초암흑(`6500`) → 3F 콤보+방해 중간보스(`combo_hazards` + `COMBO_ABSORB(4, 3T)`, `8500`) → 4F 테이프+전선(`10000`) → 5F 흡수+근성 보스(`12000`).
  - 시작 로스터 6기(`PROVISIONAL_RUN_CONFIG`): 기본 4기 출전 + 기존 `control` 추가 2기(`시간 봉인사`, `결계 수호자`) 보관함, 출전 `4칸`, `maxBenchSize: null`, `interFloorHealRatio: 0.25`, `benchRestPrecharge: true`.
- Vanilla DOM 오버레이 및 모드 전환 (`src/ports/overlay.ts`, `src/adapters/dom/{runOverlay,overlay}.ts`, `src/main.ts`, `src/styles.css`, `index.html`):
  - `RunDomOverlay` 추가: 정찰·스왑 오버레이 1장(좌: 적·속성·HP·방어·공격 주기·기믹·초기 보드 방해/예고 요약 및 미니 6×5 보드 / 우: HP 이월 바·출전 4슬롯 `Q/W/E/R`·보관함·클릭 교체·왕관 리더 지정·`전투 출격`), 층 클리어(자동 회복·휴식 선충전 안내), 런 승리/패배 재시작 배너. 전투 중 오버레이 숨김(리렌더 0회).
  - 상단 모드 전환(`런 모드` / `샌드박스`)과 5층 진행 바 추가. 기존 전투 샌드박스 및 취약 시나리오 로더 보존.
- 계약 테스트 `tests/run.test.ts` 추가(4범주: 로스터/스왑 불변식, 정찰-전투 일치, 전이 및 회복 상한·패배/재시작, 벤치 휴식 선충전 — 기존 46개 전투 테스트 무회귀, 총 10파일 51테스트).

## `0.0.8` — 2026-12-29 (Slice 2e 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-next-after-2d-answer.md`) 기반의 **Slice 2e**(밸런스 측정 센서 수리 + `policy.ts` 분해 + 다중 고정 시드 평균 집계 + 규칙 경계 2건 확인) 수직 슬라이스다. Slice 2f·무거운 퍼즐 AI(MCTS/빔서치)·Slice 3 층 등반·덱 스왑·UI 프레임워크 도입은 제외했다. 통과 기준(`maxTurns 15`, `TTK 2.0x`, `DPS 2.5x`, `저점 1.8x`)은 일절 변경하지 않았고, 기존 미정 임시값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)도 유지했다.

- `src/sim/policy.ts` 분해 및 정책 버그 수정 (1069줄 → 4개 순수 모듈):
  - `board-scan.ts`(293줄): 보드 플래그·색상 카운트·모양/3매치 슬롯·테이프/전선 탐색
  - `route-builder.ts`(596줄): 가중치 3단계 BFS(`0` 일반 / `1` 독 / `10` 전선, `TAPE` 회피), 복수 후보 드롭 시도, 전선 횡단 시 부유 게이지(`>= 1`)가 남아 있으면 1칸 `phaseHover`로 통과(당기기·코너 tuck 포함, 비치사 독에는 부유 게이지 미낭비), `FLOOR` 목표 달성 후 최소 방해 프로브
  - `profiles.ts`(221줄): `FLOOR` / `BASELINE` / `SKILLED` 목표 구성·스킬/회전 선택
  - `policy.ts`(98줄): 얇은 진입점. `FLOOR`는 방해 없는 일반 보드에서 후보 6개 중 4개 성공 목표로 3~5콤보 안정 수행. `SKILLED`는 모양/카운터 계획과 일반 콤보 폴백을 실제 `computeResolutionPlan`으로 비교해 모양 실패·보드 양단 분할로 `BASELINE`보다 약해지는 역전 방지. 모든 의도는 계속 실제 `reduce()`로 실행
- 다중 고정 시드 평균 집계 및 진단 분리 (`src/sim/{types,aggregate,runner,report,cli}.ts`):
  - `aggregate.ts` 분리 및 `runMultiSeedBalance` 추가: 고정 시드 5개(`[1001, 2025, 4242, 7777, 9999]`)의 조합별 평균 TTK·평균 DPS로 격차를 계산하고, 단일 시드 최악 TTK/DPS 격차는 진단으로 병기(`-- --seed <n>` 단일 시드, `-- --seeds a,b,c` 커스텀 시드 지원)
  - `profileHazardStats` 및 시드별 요약 추가: `SKILLED` 불필요 감전(`hoverGauge > 0` 상태 감전 `0회`) vs `FLOOR` 피격, 시드별 `SKILLED ≥ BASELINE` DPS 여부를 분리 출력
- 규칙 경계 2건 확인 (`[PROVISIONAL]`):
  1. **리더 `floor` 3콤보 진입선 대칭화**: `leader-combo`와 `leader-shape`의 `floor` 조건을 `4콤보` → **`3콤보`** 로 맞춰 다속성 3색·회복 3개와 진입선을 통일
  2. **`tape_wire` 배치 및 감전 패널티(`1500ms`)**: 브라우저에서 직접 플레이해 확인하지 않았으므로 **변경하지 않음** (코드 분석상 2턴 이후 세로 `wire`+`tape` 벽이 6×5 보드를 좌/우로 양단 분할함만 진단 기록)
- 임시 적 HP 조정 (`src/config/provisional.ts`, `[PROVISIONAL]`):
  - 기존 HP(`1800~3000`)에서 `BASELINE` 57%·`SKILLED` 64%가 1턴 오버킬로 끝나 실제 격차가 가려지던 문제를 완화하기 위해, 비절단 5턴 DPS 기준 약 3~5턴 전투가 되도록 **임시 `maxHp`만 조정** (`basic 12000`, `combo_absorb 12000`, `damage_void 8000`, `absorb_resolve 12000`, `lock_dark 14000`, `cloud_poison 12000`, `tape_wire 8000`, `combo_hazards 10000`; 방어·기믹·배치·패널티 미변경)
- **다중 시드 시뮬레이션 결과 (`[1001, 2025, 4242, 7777, 9999]`, 1800 시나리오, FAIL — 기준 미완화 정직 보고)**:
  - 소프트락: **0건** | 무한대 DPS 격차 그룹: **0개** | 2턴 내 즉사/패배/시간초과: **0건** | 단일 리더 독주 경고: **0건**
  - 전 시드 `SKILLED ≥ BASELINE` DPS: **YES (5/5 전부)**
  - `SKILLED` 부유 게이지 잔여(`> 0`) 감전: **0회** (보고된 `516회`는 전부 게이지 소진 후)
  - 1턴 킬: `FLOOR 0/480`, `BASELINE 11/480 (2.3%)`, `SKILLED 38/480 (7.9%)`
  - `FLOOR` 1.0x 추락: Slice 2d `34.8%` → **`7.3%` (`194/2673턴`)**, 최소 저점 배수 `×1`
  - 프로파일별 조작·피격 분리(활성 리더): `FLOOR` 감전 `1680회`·테이프차단 `309회`·부유 `0턴` / `BASELINE` 감전 `865회`·테이프차단 `0회`·부유 `479턴` / `SKILLED` 감전 `516회`·테이프차단 `0회`·부유 `389턴`·회전 `273턴`·스킬 `1095턴`
  - `damage_void`: `BASELINE 1.93x / 2.40x`, `SKILLED 2.00x / 2.42x`로 기준 내 진입
  - 잔여 미달(숨기지 않음): 최대 평균 TTK 격차 **`4.30x`** (단일 최악 `7.00x`), 최대 평균 DPS 격차 **`4.26x`** (단일 최악 `7.00x`). 1턴 킬이 사라지며 `absorb_resolve`(`weak` 불 중복 + 흡수 무효 없음, `2.0-8.6T`), `basic`(`weak` 기본 스탯·부속성 부재), `tape_wire`/`combo_hazards`(2턴 이후 보드 양단 분할)의 실제 격차가 선명히 드러남
- UI 표기·테스트·문서 동기화: `Slice 2e · PROVISIONAL`, `tests/leader.test.ts` 3콤보 경계 계약, `tests/balance-harness.test.ts` 전선 부유/클린 보드 `FLOOR` 3+콤보/다중 시드 집계 테스트 추가(총 9파일 46테스트).

## `0.0.7` — 2026-12-29 (Slice 2d 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-next-after-2c-answer.md`) 기반의 **Slice 2d**(밸런스 하네스 신뢰성 복구 + 검증된 전투 결함 3종 `[PROVISIONAL]` 보정) 수직 슬라이스다. Slice 3 층 등반·덱 스왑·3중 택1·UI 프레임워크 도입은 제외했다. 통과 기준(`balanceThresholds`)은 완화하지 않았고, 기존 미정 임시값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)은 유지했다.

- 밸런스 하네스 신뢰성 복구 (`src/sim/`, 구 `scripts.ts` 제거):
  - `policy.ts` 신규: 매 턴 고정 보드 템플릿 덮어쓰기를 제거하고 시드 초기 보드·중력·리필을 유지한 채, 현재 보드에서 유효한 `ControlIntent[]`를 생성하는 경량 결정론적 정책으로 교체(오른쪽 벽 3스텝 tuck 포함, 무거운 탐색 AI 없음)
    - `FLOOR`: 일반 3매치 위주(평균 약 3.75콤보), 부유/스킬/회전 미사용, 테이프·전선·독 교차 프로브 포함
    - `BASELINE`: 중위 콤보(평균 약 5.05콤보), `phaseHover` 방해 회피, `DAMAGE_VOID` 활성 시 `3×3` 시도 또는 임계치 미만 콤보 딜 조절 선택
    - `SKILLED`: 상위 콤보(평균 약 5.75콤보), 대응 공용 모양(`square_3x3`, `vertical_heal`, `cross`, `l_shape`, `row`), `AUX_ROTATE_2X2` 잠금 균열 및 카운터 스킬(`BYPASS_ABSORB`, `ENEMY_DELAY`, `CONVERT_AND_SHIELD`, `HAZARD_PAUSE`, `TIME_SCALE`) 실행 (`BRUSH_PAINT`는 다콤보 파괴 방지를 위해 자동 남용 억제)
  - `runner.ts`·`report.ts`·`cli.ts`·`types.ts`:
    - `minDps === 0 && maxDps > 0`일 때 `summary.maxDpsSpreadRatio`에서 `Infinity`를 제외하던 버그를 수정하고, `infiniteDpsGroupCount`를 `softLockCount`와 분리해 리포트에 명시 (`--json`에서도 `"Infinity"` 문자열로 보존)
    - `totalWireZaps`, `totalTapeBlocks`, `totalPoisonHits`, `totalHoverUses`, `totalRotateUses`, `totalSkillUses` 집계 추가
    - 모든 의도는 실제 `reduce()`로만 실행(보드 직접 덮어쓰기 없음)
- 전투 임시 규칙 보정 3종 (`[PROVISIONAL]`):
  - `src/domain/types.ts`·`src/domain/leader.ts`·`src/config/provisional.ts`: 복합 리더 조건 `ANY_OF` 추가. 도형 리더(`leader-shape`) `floor`를 **`4개+ 연결 OR 4콤보 이상`**으로 완화해 일반 3매치 4콤보 턴의 `1.0x` 추락 차단
  - `damage_void` 프리셋: `DAMAGE_VOID`를 영구(`remainingTurns: null`)에서 **유한 턴(`remainingTurns: 3`, `threshold: 450` 유지)** 으로 완화해 `3×3` 관통·딜 조절·턴 종료 후 공백 3중 탈출 보장
  - `absorb_resolve` 프리셋: `ATTRIBUTE_ABSORB` 지속을 `3T` → **`2T`** 로 완화해 비카운터 파티의 흡수 회복·근성 충돌 격차 축소
- 브라우저 로더·테스트·문서 동기화:
  - `src/adapters/dom/overlay.ts`·`index.html`: `Slice 2d · PROVISIONAL` 표기 갱신
  - `PROVISIONAL_VULNERABLE_SCENARIOS`에 `damage_void + weak`, `leader-shape` `FLOOR`, `absorb_resolve` 회귀 확인 케이스 유지(Slice 2d `seed 4242` 실제 수치 반영)
  - `tests/balance-harness.test.ts`·`tests/leader.test.ts`: 시드 결정론/시드 차이, 테이프·전선·부유 실제 발생, `Infinity` 격차 분리 보고, 음수 계약(영구 흡수/초고체력/2턴 즉사), 취약 로더 검증, 도형 리더 `ANY_OF` `floor` 계약 테스트(총 9파일 44테스트)
- **시뮬레이션 결과 (`seed 4242`, FAIL — 기준 미완화 정직 보고)**:
  - 소프트락(`BASELINE`/`SKILLED`): 4건 → **0건** | 무한대 DPS 격차 그룹: **0개** | 시간초과: 10건 → **0건** | 패배/2턴 즉사: **0건**
  - `damage_void`: `FLOOR` 6/12(`Infinity`) → **12/12 (3-6T / `2.00x`)**, `BASELINE` 8/12(소프트락 4) → **12/12 (2-5T / `2.50x`)**, `SKILLED` **12/12 (2-5T / `2.50x`)**
  - `absorb_resolve`: `BASELINE` 2-5T(`2.50x`) → **2-3T (`1.50x`)**, `SKILLED` 1-4T(`4.00x`) → **2-4T (`2.00x`, DPS `1.50x`)**
  - 조작·방해 집계(활성 리더): 전선감전 **680회**, 테이프차단 **53회**, 독피격 **2915회**, 부유 **138턴**, 회전 **55턴**, 스킬 **155턴**
  - 잔여 미달(통과 기준 미완화): 실제 시드 보드 편차로 `FLOOR` 1.0x 추락 **103/296턴(34.8%)**, 최대 TTK/DPS 격차 **6.00x / 6.00x** (`tape_wire`, `combo_absorb`, `lock_dark` 등)

## `0.0.6` — 2026-12-29 (Slice 2c-2 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-slice2c-answer.md`) 중 **Slice 2c-2**(결정론적 헤드리스 밸런스 시뮬레이션 하네스 `npm run sim:balance` + 브라우저 상단 테스트 바의 최소 `취약 조합 로드` 로더)를 구현한 수직 슬라이스다. 자동 퍼즐 탐색 AI(MCTS/빔서치)·최종 층/유닛 수치 확정·층 등반·덱 스왑은 제외했다. 기준 통과를 위해 게임 수치를 수정하지 않았으며, 기존 미정 임시값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)을 유지했다. 모든 기준·파티·스냅샷은 `src/config/provisional.ts`에 `[PROVISIONAL]`로 격리했다.

- 헤드리스 밸런스 하네스 (`src/sim/` + `scripts/sim-balance.mjs`, `src/domain/` 수정 없음):
  - `types.ts`·`scripts.ts`·`runner.ts`·`report.ts`·`cli.ts`: `src/domain/`의 `createInitialState`, `reduce`, `findMatches`, `tagMatchClusters`를 직접 호출해 `(활성 리더 4종 + NONE 기준선 × 파티 프리셋 3종 × 적 프리셋 8종 × 수행 프로파일 FLOOR/BASELINE/SKILLED)` 총 360 시나리오를 결정론적으로 실행
  - 수행 프로파일: `FLOOR`(4콤보·3색·모양 미달+인접 독 접촉), `BASELINE`(6콤보·2Way+Space 부유 1회), `SKILLED`(7콤보+대응 공용 모양 `row`/`square_3x3`/`vertical_heal`/`cross`+`l_shape`+실시간 스킬+Space 부유)
  - `scripts/sim-balance.mjs`: 추가 의존성 없이 Vite `runnerImport`로 `src/sim/cli.ts` 실행 (`npm run sim:balance`, `-- --json`, `-- --seed <n>`, `-- --profile <P>`)
- `src/config/provisional.ts`:
  - `PROVISIONAL_WEAK_PARTY`(`비시너지`: 흡수무효·지연·방어막·부속성 없음, 불 2기 중복)를 `PROVISIONAL_PARTY_PRESETS`에 추가
  - `PROVISIONAL_BALANCE_THRESHOLDS`(`maxTurns: 15`, `maxTtkSpreadRatio: 2.0`, `maxDpsSpreadRatio: 2.5`, `minFloorMultiplier: 1.8`) 추가
  - 실제 `npm run sim:balance` 결과에서 도출된 상위 취약 시나리오 5건을 `PROVISIONAL_VULNERABLE_SCENARIOS`에 수록
- 브라우저 최소 로더 (`src/adapters/dom/overlay.ts`·`src/main.ts`·`src/styles.css`·`index.html`):
  - 상단 배지/타이틀 `Slice 2c-2`, 상단 테스트 바에 `취약 조합 로드…` `<select>` 추가(선택 시 해당 `seed`/`enemyPresetId`/`partyPresetId`/`leaderSlotIndex`로 즉시 초기화 및 적 말풍선에 요약 표시, 적 왼쪽 · 퍼즐 오른쪽 배치 유지), `.skill-card.attr-dark` 테두리 보강
- Vitest 계약 테스트 `tests/balance-harness.test.ts` 추가(결정론, 스크립트 보드 무결성, 영구 흡수/초고체력/2턴 즉사 음수 계약, 취약 시나리오 정합성 — 총 9파일 43테스트).
- **시뮬레이션 실제 결과 (`seed 4242`, FAIL — 수치 미수정 보고)**:
  - 소프트락(`BASELINE`/`SKILLED`): **4건** (`damage_void` 영구 무효 `450` vs `weak` `BASELINE`). `FLOOR`에서도 `control`/`weak`의 `L0/L1/L3`(`×2.2`)는 0 DPS 루프인 반면 `L2`(`×1.0`)는 4~5T 격파하는 역전 발생.
  - `FLOOR` 1.0x 추락: **119/400턴(29.8%)**, 최소 저점 배수 **×1.0** (`도형 파쇄` `minClusterSize: 4` 미달).
  - 최대 TTK/DPS 격차(`BASELINE`/`SKILLED`): **4.00x / 4.00x** (`absorb_resolve`에서 `weak` `4T` vs 기본/제어 `1T`; 다른 7개 적 대부분 1T 격파).
  - 2턴 내 즉사: **0건**, 단일 리더 독주 경고: **0건**.

## `0.0.5` — 2026-12-29 (Slice 2c-1 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-slice2c-answer.md`) 중 **Slice 2c-1**(설정 기반 리더 슬롯 해석, 임시 리더 아키타입 4종, 패시브 조작시간, 계단식 저점 배수, 가산 콤보 공통 적용, 리더 경감 및 방어막 합산/수명 정책 격리, 좌측 하단 리더 표시·발동 배지·`IDLE` 리더 전환)만 구현한 수직 슬라이스다. 헤드리스 밸런스 시뮬레이션(2c-2)·층 등반·덱 스왑·3중 택1·React/Svelte·3D 렌더러는 제외했다. 합의된 전체 개발 로드맵이나 `[사용자 결정]`이 아니며 모든 리더 수치·정책(`leaderPolicy`, `shieldStackMode`, `shieldExpiryPolicy`, `idleSkillStartsTimer`)은 `src/config/provisional.ts`에 `[PROVISIONAL]`로 격리했다.

- 순수 TypeScript 도메인 확장 (`src/domain/`, 브라우저/외부 import 0건):
  - `leader.ts` 신규 + `types.ts`: `LeaderSlotPolicy`(`NONE` | `FIXED_SLOT` | `SELECTABLE_SLOT`), `LeaderCondition`/`LeaderTier`/`LeaderSkillDef`/`LeaderEvaluation`, `ShieldStackMode`, `ShieldExpiryPolicy`, `resolveActiveParty` 이동(및 `resolution.ts` 재내보내기), `resolveEffectiveLeaderSlotIndex`, `resolveActiveLeader`, `getLeaderBonusMoveTimeMs`, `evaluateLeaderTurn`, `combineShieldReduction`, `handleSelectLeaderSlot`(`IDLE` & `SELECTABLE_SLOT` 전용 가드)
  - `movement.ts`·`skills.ts`: `MOVING` 진입 시 `leaderBonusMoveTimeMs` 합산, 실제 발동 스킬에 한해 `usedSkillThisTurn: true` 기록, `CONVERT_AND_SHIELD`의 현행 동작(`IDLE`에서 미시작)은 바꾸지 않고 `idleSkillStartsTimer: false` 플래그로 명시
  - `resolution.ts`·`turn.ts`·`reducer.ts`:
    - `[1.5]` 리더 평가 실행 및 `LEADER_EVALUATED` 이벤트 발행, `totalCombos = baseCombos + leaderEval.bonusCombos`를 대미지 배수·카드 카운트업·`COMBO_ABSORB` 판정에 공통 적용
    - 파티 전체에 리더 배수(`atkMultiplier`)를 적용하고 리더 주속성 일치 유닛에만 `leaderMatchingAttrBonusRate`(임시 `+20%`) 추가 보너스 적용
    - 리더 경감과 기존 방어막(`R`, `L자`) 합산을 `shieldStackMode`(`'multiplicative' | 'max'`, 임시 기본값 `'multiplicative'`)로 격리
    - 1턴 방어막 수명을 `shieldExpiryPolicy`(`'until_enemy_attack' | 'per_turn'`, 임시 기본값 `'until_enemy_attack'`)로 격리해 남은 턴 `1` 방어막은 적 실제 공격 시 차감·소멸(다턴 방어막은 기존대로 턴 차감)
    - `SWITCH_ENEMY_PRESET`/`SWITCH_PARTY_PRESET`/`RESET_RUN` 시 유효한 `leaderSlotIndex` 유지, `TURN_STARTED` 시 `usedSkillThisTurn`/`lastLeaderEval` 초기화
- `src/config/provisional.ts`: `PROVISIONAL_LEADERS` 4종(다속성 `Q` / 콤보 `W` / 모양+가산콤보 `E` / 회복십자 `R`, 모두 `floor` 티어 보유), `leaderPolicy: { kind: 'SELECTABLE_SLOT' }`, `initialLeaderSlotIndex: 0`, `leaderMatchingAttrBonusRate: 0.2`, `shieldStackMode: 'multiplicative'`, `shieldExpiryPolicy: 'until_enemy_attack'`, `idleSkillStartsTimer: false` 추가. `PROVISIONAL_CONTROL_PARTY` 슬롯 0/1에도 다속성/콤보 리더 스킬 부여.
- 어댑터 확장 (`src/adapters/`):
  - `dom/overlay.ts`·`styles.css`·`main.ts`·`index.html`: 상단 배지/타이틀 `Slice 2c-1`, 좌측 하단 각 카드 좌상단 리더 왕관 토글(`IDLE` 전환, `FIXED_SLOT` 비대화형, `NONE` 숨김), 활성 리더 금빛 외곽 강조, 1줄 리더 요약 바, `RESOLVING`/`ENEMY_ACTING` 시 카드 상단 발동 배지(`리더`/`저점`/`+NC`/`-N%`, 카운트업과 비충돌 스택), 질주 중 DOM 미업데이트 유지
  - `webAudio/webAudioAdapter.ts`: `LEADER_SLOT_CHANGED`·`LEADER_EVALUATED`(`full`/`floor`) 차임 추가
- Vitest 핵심 계약 테스트 `tests/leader.test.ts` 추가(총 8파일 38테스트).

## `0.0.4` — 2026-12-29 (Slice 2b-2 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-slice2b-answer.md`) 중 **Slice 2b-2**(테이프, 고압 전선, Space 홀드 부유 통과·착지 스냅백, Shift 대각선 전선 교차, 적 지연·방해정지 스킬 훅, 복합 기믹 테스트 프리셋)만 구현한 수직 슬라이스다. 리더 스킬·헤드리스 밸런스 하네스(2c)·덱 교체·층 진행(Slice 3)은 제외했다. 합의된 전체 개발 로드맵이나 `[사용자 결정]`이 아니며 모든 수치·정책·프리셋(`wireTimePenaltyMs`, `wireRotationPolicy`, 잠긴 드롭 이동 가능, 독 비치사 포함)은 `src/config/provisional.ts`에 `[PROVISIONAL]`로 격리했다.

- 순수 TypeScript 도메인 확장 (`src/domain/`, 브라우저/외부 import 0건):
  - `types.ts`·`hazards.ts`: 셀 고정 방해에 `tapeByCell`(`TAPE`), 경계 고정 방해에 `wireByEdge`(`WIRE`, 행→열 정렬 `edgeKey`) 추가, `HazardSpec`에 `tape`/`wire` 추가, `crossesWire`(직교 + Shift 대각선 수직/수평 벽·진출/진입 L자 코너 교차 판정, 단일 끝점 스침 통과), `hasTapeAt`/`hasTapeIn2x2`/`getWiresIn2x2`, 턴 종료 지속시간 감소 연동
  - `movement.ts`:
    - 테이프 셀: `GRAB_OR_RELEASE` 잡기 불가, 일반 이동 진입 불가, 걸친 2×2 회전 불가(`ACTION_BLOCKED`, `reason: 'tape'`). Space 홀드 부유 중 통과 허용. `MOVING.lastValidHoverCell` 추적(비-테이프 셀 지날 때마다 갱신), 테이프 위 Space 해제·게이지 소진·릴리즈·시간 종료 시 `lastValidHoverCell`로 복귀(전체 `Orb.id` 집합 보존, `lastValidHoverCell === hoverAnchor`이면 교환 없이 복귀하며 2b-1 독 착지 규칙 유지)
    - 고압 전선: 일반 직교/대각선 이동으로 넘으면 이동은 허용하되 `wireTimePenaltyMs`(임시 `1500ms`) 차감 + `WIRE_ZAPPED`, 남은 시간이 `0` 이하이면 즉시 `RESOLVING` 전이. 부유 통과/착지는 감전 없음. 우클릭 2×2 회전은 `config.wireRotationPolicy`(`'allow' | 'zap' | 'block'`, 임시 기본값 `'allow'`)로 격리
  - `skills.ts`·`resolution.ts`·`turn.ts`·`reducer.ts`:
    - `ENEMY_DELAY`(`EnemyState.delayTurns`): `ENEMY_ACTING` 시 적 공격 카운터와 `telegraphedHazards` 카운트다운/실체화/신규 예고를 모두 정지하고 `delayTurns`만 1 차감
    - `HAZARD_PAUSE`(`ActiveBuff`): 적 공격은 진행하되 보드 방해 실체화와 신규 예고 생성만 정지
    - 파티 프리셋 전환(`SWITCH_PARTY_PRESET`, `resolveActiveParty`): 기존 4슬롯 기본 파티를 깨지 않고 `기본` / `지연+방해정지` 전환 지원
- `src/config/provisional.ts`: `wireTimePenaltyMs: 1500`, `wireRotationPolicy: 'allow'`, `hazardDefaultDurations.tape`/`wire`, `PROVISIONAL_PARTY_PRESETS`(`기본` / `지연+방해정지`), 테스트 적 프리셋 2종(`테이프+전선`, `복합 기믹`) 추가.
- 어댑터 확장 (`src/adapters/`):
  - `canvas2d/drawHazards.ts`·`drawBoard.ts`·`drawEnemy.ts`·`effects.ts`: 테이프 사선 경고 띠/클립, 고압 전선 지직거리는 붉은-노란 라인/볼트/남은 턴, 테이프·전선 점선 예고 레이어, 부유 중 테이프 위 착지 불가 붉은 X + 복귀 예정 칸 점선 링/점선 연결선, 감전 시 타이머 테두리 빨간 플래시 + `-1.5s` 팝업, 적 지연 아우라·움직임 감속
  - `dom/overlay.ts`·`main.ts`·`styles.css`·`index.html`: 상단 배지 `Slice 2b-2 · PROVISIONAL`, 상단 테스트 바에 파티 프리셋 전환(`기본` / `지연+방해정지`) 추가, 적 `지연 NT`·`방해정지 NT` 배지, 예고 칩 `(테이프/전선/정지)`, 말풍선 리액션 추가
  - `webAudio/webAudioAdapter.ts`: 감전·테이프 차단·적 지연·방해정지 SFX 추가
- Vitest 핵심 계약 테스트 `tests/movement-hazards.test.ts` 추가 및 `tests/hazards.test.ts`의 `MOVING` fixture에 `lastValidHoverCell: null` 반영(총 7파일 32테스트).
- **남은 이슈(이번 범위 미변경)**: 1턴 방어막 수명 정책, `IDLE` 상태에서 `R` 스킬(`CONVERT_AND_SHIELD`) 사용 시 타이머가 시작되지 않는 동작([docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md) 20번).

## `0.0.3` — 2026-12-29 (Slice 2b-1 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-slice2b-answer.md`) 중 **Slice 2b-1**(셀·드롭 방해, 예약 모양 파훼, 보드 예고 파이프라인)만 구현한 수직 슬라이스다. 테이프·고압 전선·적 지연/방해정지 스킬·리더 스킬·덱 스왑·층 진행은 2b-2 이후 범위로 제외했다. 합의된 전체 개발 로드맵이나 `[사용자 결정]`이 아니며 모든 수치·정책·프리셋은 `src/config/provisional.ts`에 `[PROVISIONAL]`로 격리했다.

- 순수 TypeScript 도메인 확장 (`src/domain/`, 브라우저/외부 import 0건):
  - `hazards.ts` 신규 추가: 드롭 부착 방해(`Orb.lockHp`, `Orb.blindTurns`), 셀 고정 방해(`BoardHazards.poisonByCell`/`cloudByCell` 분리로 구름 아래 독 공존), 커서 체비쇼프 투시 판정(`isCellPeekedByCursor`), 우클릭 2×2 잠금 파쇄(`crackLocksIn2x2`), L자 전체 잠금 해제(`clearAllLocksOnBoard`), 십자 초암흑 정화(`cleanseAllDarkOnBoard`), 턴 종료 방해 차감, 보드 예고 파이프라인(`advanceTelegraphedHazards`, `enqueueNextScriptedTelegraph`)
  - `types.ts`·`board.ts`·`movement.ts`·`skills.ts`·`resolution.ts`·`turn.ts`·`reducer.ts`:
    - 잠긴 드롭은 이동·스왑·매칭 허용, 색 변환(`R`, `BRUSH_PAINT`) 거부(`ACTION_BLOCKED`), 우클릭 2×2 회전 시 영역 내 `lockHp` -1(`LOCK_CRACKED`/`LOCK_BROKEN`), L자 1개 이상 시 매칭 제거·리필 전 보드 전체 잠금 해제(`LOCKS_CLEARED_BY_L`)
    - 초암흑은 드롭을 따라 이동하고 십자 1개당 `crossDarkCleanseTurns`만큼 감소(하한 0, `DARK_CLEANSED_BY_CROSS`)
    - 독은 일반 이동 진입 시 HP 감소(임시 비치사 최소 HP 1), Space 홀드 부유 통과 시 피해 0, 독 위 착지 시 1회 피해(`POISON_STEPPED`), 붓질 덧칠 칸(및 `brushCleansesEnteredPoison: true` 기본값상 붓질 중 진입한 독 칸)의 독 제거(`HAZARD_CLEANSED`)
    - 낙차 OFF 잔여 매칭 제거 시 `cellHazards` 좌표 유지, 리필 드롭은 `lockHp: 0, blindTurns: 0`, 생존 드롭의 `lockHp`/`blindTurns`는 이동·낙하를 따라 유지
    - `ENEMY_ACTING` 완료 시 기존 방해 지속 턴 차감 → 만료된 `telegraphedHazards` 실체화(`HAZARD_APPLIED`) → 다음 `hazardScript` 예고 등록(`HAZARD_TELEGRAPHED`)
- `src/config/provisional.ts`: `lockMaxHp`, `crossDarkCleanseTurns`, `cloudPeekRadius`, `poisonStepDamage`, `poisonLethal`, `brushCleansesEnteredPoison`, `hazardDefaultDurations` 및 테스트 적 프리셋 2종(`잠금+초암흑`, `구름+독`) 추가.
- 어댑터 확장 (`src/adapters/`):
  - `src/adapters/canvas2d/drawHazards.ts` 신규 + `drawBoard.ts`·`canvasRenderer.ts`·`effects.ts`: 독 바닥(거품·남은 턴), 잠금 철테/금 간 철테+벡터 자물쇠, 초암흑 구체+남은 턴, 구름 오버레이+커서 주변 3×3 투시, 점선 예고 레이어(활성 방해와 시각 구분), 파훼/독/거부 피드백
  - `src/adapters/dom/overlay.ts`·`styles.css`: 상단 배지 `Slice 2b-1 · PROVISIONAL`, 적 기믹 행에 다음 턴 보드 방해 예고 칩 1개 및 툴팁 추가, 잠금 파쇄·L 해제·십자 정화·방해 예고 만화 말풍선 추가
  - `src/adapters/webAudio/webAudioAdapter.ts`: 잠금 균열/파쇄/해제, 십자 정화, 독 피해/정화, 잠금 거부 SFX 추가
- Vitest 핵심 계약 테스트 `tests/hazards.test.ts` 추가 및 기존 테스트 helper의 `Orb` 필드(`lockHp`, `blindTurns`) 동기화(총 6파일 28테스트).
- **남은 이슈(이번 범위 미변경)**: 1턴 방어막 수명 정책, `IDLE` 상태에서 `R` 스킬(`CONVERT_AND_SHIELD`) 사용 시 타이머가 시작되지 않는 동작([docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md) 19번).

## `0.0.2` — 2026-12-29 (Slice 2a 프로토타입)

> `[Gemini 제안]`(`docs/advisor/gemini-slice2-answer.md`) 기반의 전투 규칙·지속 스킬·전투형 적 기믹 수직 슬라이스다. 합의된 전체 개발 로드맵이나 `[사용자 결정]`이 아니며, 모든 수치·임시 4유닛 파티·적 프리셋·모양 규칙은 `src/config/provisional.ts`에 `[PROVISIONAL]`로 격리했다. 기존 Slice 1 임시 규칙(`startTimerOnBoardMutation: true`, `skyfall: false`, `skyfallOffGravityMatchPolicy: 'clear-without-score'`)도 임시 상태로 유지한다.

- 순수 TypeScript 도메인 확장 (`src/domain/`, 브라우저/외부 import 0건):
  - `attributes.ts`: 5속성(`fire`, `water`, `wood`, `light`, `dark`) + 회복 상성 순환(`불 → 목 → 물 → 불`, `빛 ↔ 암`)
  - `shapes.ts`: 6종 모양 판정(`two_way`, `row`, `l_shape`, `cross`, `square_3x3`, `vertical_heal`). 기본값 `[PROVISIONAL]`: `two_way`/`l_shape`/`cross`는 정확 위상, `square_3x3`/`row`/`vertical_heal`은 `shapeOverlapMode: 'containment'` 포함 판정
  - `resolution.ts`: 결정론적 6단계 해결 파이프라인(모양 태깅 → 전역 보정 → 주/부속성 카운트업 스냅샷/패킷 → 회복·방어막 선적용 → 주 0→3 / 부 0→3 기믹 우선순위 평가(`BYPASS_ABSORB` → 흡수 → 무효 → 근성) → `vertical_heal` 고정 추가타)
  - `types.ts`·`matching.ts`·`movement.ts`·`skills.ts`·`turn.ts`·`reducer.ts`: 이동 중 지속 스킬(`BRUSH_PAINT`, `TIME_SCALE`, `BYPASS_ABSORB`, `CONVERT_AND_SHIELD`), 유한 턴 흡수 기믹 만료, 실제 `dtMs` 기반 버프 만료(슬로우 중 무한 버그 방지), 리필 시 신규 드롭 최소 회복 보정 훅(`minHealOrbsAfterRefill`), 적 프리셋 전환(`SWITCH_ENEMY_PRESET`)
- `src/config/provisional.ts`: 임시 4유닛 파티(`Q/W/E/R` 주/부속성, 모든 5속성 커버), 테스트용 적 프리셋 4종(`기본`/`콤보 흡수`/`대미지 무효`/`속성 흡수+근성`), 속성 배수·부속성 계수·모양 배수·`shapeOverlapMode`·`voidPierceScope`·`brushPaintTarget` 격리.
- 어댑터 확장 (`src/adapters/`):
  - Canvas 2D: 적 속성 색조 및 기믹 아우라(무효 육각 방벽·콤보/속성 흡수 링·근성 아크), `BRUSH_PAINT` 커서 링 및 `TIME_SCALE` 타이머 테두리/하단 실시간 버프 바(질주 중 DOM 업데이트 없음), 모양 외곽선 플래시·짧은 태그, 파티 카드에서 쏘는 지연 투사체(`hit`/`voided`/`absorbed`/`follow_up`)
  - 최소 DOM: 상단 적 프리셋 4종 전환 바, 적 속성 배지·HP바 근성 눈금 핀·기믹 뱃지(최대 3개, 호버 1줄 파훼법 툴팁), 만화 말풍선 리액션, 좌측 하단 파티 카드 주/부속성 2색 분할·대미지 카운트업 팝업(`UNIT_COUNTUP_STEP` 동기화)
  - Web Audio: 모양 완성 레이어 SFX, 붓질/무효/흡수/추가타/방어막 효과음 추가
- Vitest 핵심 계약 테스트 4종 추가(`tests/{attributes,shapes,resolution,duration-skills}.test.ts`) 및 `tests/domain.contract.test.ts` 갱신(총 5파일 22테스트).

### 리뷰 반영 수정 (`0.0.2` 유지)

- `DAMAGE_VOID` 무효 판정 및 `piercedVoidAny` 관통 표시 기준을 `effectiveDamage`(상성·방어 반영값)에서 `packet.rawDamage >= damageVoid.threshold`로 수정해 `[Gemini 제안]` 명세(`docs/advisor/gemini-slice2-answer.md` 3-2절) 및 카드 표시 수치와 일치시킴(실제 타격 피해량 계산은 유지).
- `Space` 부유 착지(`PHASE_LANDED`: 부유 시작 즉시 착지, 부유 해제 착지, 게이지 소진 자동 착지, 릴리즈·시간 종료 자동 착지)로 실제 두 칸이 교환될 때도 일반 스왑과 동일하게 `BRUSH_PAINT` 덧칠 및 `ORB_PAINTED` 이벤트를 발행하도록 수정(제자리 착지·중간 통과 칸은 칠하지 않음).
- `DAMAGE_VOID` 기준 불변성·`piercedVoidAny` 및 부유 착지 `BRUSH_PAINT` 계약 테스트 추가, `AGENTS.md`의 진행 중 표현 정비.

## `0.0.1` — 2026-12-28 (Slice 1 프로토타입)

> `[Gemini 제안]` 로드맵(`docs/advisor/gemini-roadmap-proposal.md`) 기반의 첫 수직 슬라이스다. 미확정 기술 스택(Three.js, PixiJS, React, Svelte)을 고정하지 않고 임시 설정은 `src/config/provisional.ts`로 격리했다.

- 순수 TypeScript 도메인 코어 추가: `src/domain/{types,rng,board,turn,reducer}.ts`
  - `tsconfig.domain.json`(`DOM` lib 제외) 및 ESLint 규칙으로 브라우저/외부 import 차단
  - 결정론적 보드 생성(초기 3매치 없음), ID 보존 스왑/부유/2×2 회전, `Shift` 대각선 잠금, 연결 컴포넌트 매칭(L/T/십자 병합), 턴 상태 머신(첫 이동 전 타이머 정지, 클린 피니시, 순차 1-based 콤보 이벤트)
- 포트/어댑터 분리 및 임시 셸 구현:
  - `src/adapters/canvas2d/`: 적 왼쪽 · 퍼즐 오른쪽(`사용자 결정`) 레이아웃, 6속성 고유 실루엣 보석 드롭, 타이머 빛 띠, Space 부유 원호, 2×2 코너 브래킷, 탄환/파티클/플로팅 텍스트 풀
  - `src/adapters/dom/`: 이벤트 기반 만화 말풍선, 적/플레이어 HP바, 클릭 토글/드래그 홀드 전환 버튼, 음소거/재시작, 임시 Q/W/E/R 슬롯 UI
  - `src/adapters/input/`: `PointerEvent.getCoalescedEvents()` 기반 고속 포인터 보간, 우클릭 컨텍스트 메뉴 차단, `Shift`/`Space`/`QWER` 입력 번역
  - `src/adapters/webAudio/`: 펜타토닉 상승 콤보 멜로디 및 조작/타격 SFX 신스
- Vitest 핵심 도메인 계약 테스트 5종(`tests/domain.contract.test.ts`) 추가.
- 패키지 관리자를 `npm`으로 선택하고 `AGENTS.md`·`README.md`에 실제 검증/실행 명령을 기록했다.

### 리뷰 반영 수정 (`0.0.1` 유지)

- 부유 중 `hoverAnchor` 기준으로 `E` 색 변환 및 2×2 회전 좌표를 갱신해 착지 시 들고 있던 드롭을 유지.
- 임시 규칙(`startTimerOnBoardMutation: true`, `[PROVISIONAL]`): 첫 이동 전 2×2 회전·든 드롭 색 변환 등 보드를 바꾸는 첫 행동에서 타이머 시작(`IDLE` 회전 시 `held: null`로 커서 고정 방지). Turn 3 `[Gemini 제안]`(첫 교환 시작)과의 차이는 `docs/01-concept-and-controls.md`와 `docs/07-decisions-and-open-questions.md`에 임시 규칙으로 명시.
- 들고 있지 않은 상태(`IDLE`, `MOVING`+`held: null`)에서 `E` 변환 스킬이 보드 중앙을 바꾸거나 타이머를 시작하던 문제를 수정해 대상이 없을 때는 아무 변화·쿨타임 소모 없이 무시.
- 효과가 없는 스킬(`Q`/`W` 타이머 정지 상태, 부유 게이지 가득 참, 대상 없음/이미 같은 색으로 변환, 배수 `<= 1`)은 쿨타임을 소모하지 않음.
- 입력 보강: 회전 직후 같은 칸 안 미세 이동 시 되돌림 방지(`lastPointerCell`), 부유 중 창 포커스 상실(`blur`) 시 자동 착지, `window` 전역 우클릭 메뉴 차단, 보드 밖 좌클릭으로 든 드롭 놓기 허용.
- `skyfall: false`일 때 기존 드롭 색을 바꾸던 중력 매칭 해소 로직(`breakGravityMatches`)을 제거하고, 한 턴 점수·콤보는 플레이어가 짠 판의 매칭만 반영하도록 유지. 중력 후 남은 매칭은 임시 규칙(`skyfallOffGravityMatchPolicy: 'clear-without-score'`, `[PROVISIONAL]`)으로 점수·콤보 없이 제거·재보충해 다음 턴으로 새지 않게 처리(`docs/03-pad-rules.md`·`docs/07-decisions-and-open-questions.md` 반영).
- `cleanFinishBonusPerStep`을 `src/config/provisional.ts`로 이동하고 `KeyBindings` 타입을 일반화해 DOM 키 칩이 설정을 읽도록 수정.
- 재시작 시 이전 판의 시각 효과(파티클/탄환/텍스트/하이라이트/궤적/흔들림)를 초기화(`renderer.reset()`).
- 큰 파일 역할 분리: `board.ts` → `board.ts` + `matching.ts`, `reducer.ts` → `reducer.ts` + `movement.ts` + `skills.ts`, `canvasRenderer.ts` → `canvasRenderer.ts` + `effects.ts` + `drawEnemy.ts` + `drawBoard.ts`.
- 계약 테스트 8종으로 갱신 및 `docs/conventions/workflow-and-versioning.md`·`AGENTS.md`·`README.md` 표현 동기화.

## Unreleased (기준선 `0.0.0`)

설계 참조 문서(`docs/`), 저장소 규칙, 에이전트 스킬 정리 단계.
