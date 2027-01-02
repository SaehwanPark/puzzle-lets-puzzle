# 퍼즐좋아퍼즐

**PC 브라우저용 실시간 퍼즐 액션 로그라이트** · v0.34.0 · 캠페인 1–100층

드롭 하나를 잡고 적의 다음 공격을 읽으세요. 오른손으로 퍼즐을 옮기는 동안 왼손으로 길을 건너뛰고, 색을 칠하고, 방어를 준비합니다.

[플레이어 매뉴얼](https://saehwanpark.github.io/puzzle-lets-puzzle/) · [추천 덱과 운영](https://saehwanpark.github.io/puzzle-lets-puzzle/#deck-guide) · [로컬에서 매뉴얼 열기](docs/development.md#플레이어-매뉴얼) · [개발 가이드](docs/development.md)

![석조 회랑 1층. 왼쪽의 석재 파수기와 오른쪽의 여섯 색 드롭, 아래의 출전 카드 네 장](manual/images/first-move.webp)

## 한 칸에서 시작하는 덱 전략

- **첫 출격은 쉬움과 노을을 추천합니다.** 불 세 개만 맞춰도 강합니다. 불 여섯 개를 세 개씩 떨어뜨려 맞추면 리더 효과가 커지고, 한 줄로 이으면 여러 적을 함께 칩니다.
- **다음 적을 보고 출전할 네 명을 고릅니다.** 한 자리를 바꾸면 같은 판에서 피해가 어떻게 달라지는지 비교해 보세요. 공격을 더할지, 흡수에 대비할지, 한 층 쉬며 스킬을 채울지 결정할 수 있습니다.
- **별은 빛, 초승달은 암입니다.** 두 속성은 서로에게 두 배 피해를 줍니다. 흡수가 보이면 먼저 칠 적을 바꾸거나 다른 색을 맞춰 보세요.

![근원의 첨탑 92층. 일출 앞에 선 세 문지기의 다음 공격과 속성을 보고 표적을 고른다.](manual/images/sentinels.webp)

석조 회랑에서 익힌 두 콤보, 정밀 기관실에서 배운 표적 선택, 고요한 수맥에서 독을 건널 때 쓴 부유가 마지막까지 쓰입니다. 새벽빛이 비치는 근원의 첨탑에서는 두 적이 함께 강타를 준비합니다. 한쪽을 먼저 쓰러뜨리거나, 하트를 맞춰 버틴 뒤 반격해 보세요. **100층의 두 적을 쓰러뜨리면 완주합니다.**

세 난이도와 두 보드 크기를 고를 수 있습니다. 2층부터 100층까지 각 층 정찰에 들어가면 최근 한 지점이 자동 저장됩니다. 같은 브라우저 프로필과 사이트에서 다시 열어 [이어하기](https://saehwanpark.github.io/puzzle-lets-puzzle/#resume) 또는 1층부터 새로 시작할지 고르세요. 완주하거나 패배하면 저장 기록은 지워집니다. ‘이전 규칙 v0.31’ 표시가 있는 도전은 마지막까지 그 규칙으로 이어집니다.

## 로컬 실행

Node.js 24 이상과 [지정된 pnpm](package.json)을 권장합니다. 아래 두 명령을 실행한 뒤 터미널에 표시된 주소를 PC 브라우저에서 여세요.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

TypeScript · Svelte 5 · Three.js / WebGL 2 · Web Audio · Vite · Vitest · Blender

## 더 읽기

[문서 지도와 설계 목표](docs/README.md) · [던전 로드맵](docs/09-dungeon-100-floor-design.md) · [아트 디렉션](docs/10-enemy-art-direction.md) · [변경 이력](CHANGELOG.md)
