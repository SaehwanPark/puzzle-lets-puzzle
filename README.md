# 퍼즐좋아퍼즐

**PC 브라우저용 실시간 퍼즐 액션 로그라이트** · v0.23.0 · 캠페인 1–20층

드롭 하나를 잡고 적의 다음 공격을 읽으세요. 오른손으로 퍼즐을 옮기는 동안 왼손으로 길을 건너뛰고, 색을 칠하고, 방어를 준비합니다.

[플레이어 매뉴얼](https://saehwanpark.github.io/puzzle-lets-puzzle/) · [로컬에서 매뉴얼 열기](docs/development.md#플레이어-매뉴얼) · [개발 가이드](docs/development.md)

![석조 회랑 1층. 왼쪽의 석재 파수기와 오른쪽의 여섯 색 드롭, 아래의 출전 카드 네 장](manual/images/first-move.webp)

## 한 칸에서 시작하는 덱 전략

- **노을은 불 세 개만 맞춰도 강합니다.** 불 여섯 개를 세 개씩 떨어뜨려 맞추면 리더 효과가 커지고, 한 줄로 이으면 여러 적을 함께 칩니다.
- **다음 적을 보고 출전할 네 명을 고릅니다.** 한 자리를 바꾸면 같은 판에서 피해가 어떻게 달라지는지 비교해 보세요. 공격을 더할지, 흡수에 대비할지, 한 층 쉬며 스킬을 채울지 결정할 수 있습니다.
- **적의 움직임이 공격을 예고합니다.** 상아색 석재와 먹빛 금속으로 빚은 파수기가 양쪽 아치를 펼치면 반격이 가까워졌다는 신호입니다. 퍼즐 쪽은 여섯 색을 서로 다른 실루엣으로 구분했습니다.

![3층에서 불꽃 초계기와 숲 파수기 중 먼저 공격하는 적을 표적으로 고르는 모습](manual/images/targets.webp)

기본 캠페인은 석조 회랑에서 정밀 기관실까지 이어집니다. 20층에서는 장벽을 먼저 무너뜨릴지, 강타를 준비하는 거상을 집중 공격할지 결정합니다. 쌍보스 격파와 마지막 진화로 도전이 끝납니다. 세 난이도와 두 보드 크기를 고를 수 있고, 튜토리얼에서 기믹별로 연습할 수 있습니다. 10층 진화를 확정하면 11층 정찰이 자동 저장됩니다. 같은 브라우저 프로필과 사이트에서 [이어하기](https://saehwanpark.github.io/puzzle-lets-puzzle/#resume)를 선택하세요.

## 로컬 실행

Node.js 24 이상과 [지정된 pnpm](package.json)을 권장합니다. 아래 두 명령을 실행한 뒤 터미널에 표시된 주소를 PC 브라우저에서 여세요.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

TypeScript · Svelte 5 · Three.js / WebGL 2 · Web Audio · Vite · Vitest · Blender

## 더 읽기

[문서 지도와 설계 목표](docs/README.md) · [던전 로드맵](docs/09-dungeon-100-floor-design.md) · [아트 디렉션](docs/10-enemy-art-direction.md) · [변경 이력](CHANGELOG.md)
