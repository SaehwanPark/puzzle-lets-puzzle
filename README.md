# 퍼즐좋아퍼즐

**PC 브라우저용 실시간 퍼즐 액션 로그라이트** · v0.24.0 · 캠페인 1–30층

드롭 하나를 잡고 적의 다음 공격을 읽으세요. 오른손으로 퍼즐을 옮기는 동안 왼손으로 길을 건너뛰고, 색을 칠하고, 방어를 준비합니다.

[플레이어 매뉴얼](https://saehwanpark.github.io/puzzle-lets-puzzle/) · [로컬에서 매뉴얼 열기](docs/development.md#플레이어-매뉴얼) · [개발 가이드](docs/development.md)

![석조 회랑 1층. 왼쪽의 석재 파수기와 오른쪽의 여섯 색 드롭, 아래의 출전 카드 네 장](manual/images/first-move.webp)

## 한 칸에서 시작하는 덱 전략

- **노을은 불 세 개만 맞춰도 강합니다.** 불 여섯 개를 세 개씩 떨어뜨려 맞추면 리더 효과가 커지고, 한 줄로 이으면 여러 적을 함께 칩니다.
- **다음 적을 보고 출전할 네 명을 고릅니다.** 한 자리를 바꾸면 같은 판에서 피해가 어떻게 달라지는지 비교해 보세요. 공격을 더할지, 흡수에 대비할지, 한 층 쉬며 스킬을 채울지 결정할 수 있습니다.
- **적의 움직임이 공격을 예고합니다.** 상아색 석재와 먹빛 금속으로 빚은 파수기가 양쪽 아치를 펼치면 반격이 가까워졌다는 신호입니다. 퍼즐 쪽은 여섯 색을 서로 다른 실루엣으로 구분했습니다.

![천칭 첨탑 30층. 천칭 모놀리스의 기울어진 양팔과 강타 예고, 여섯 색 보드](manual/images/balance.webp)

석조 회랑과 정밀 기관실을 지나 천칭 첨탑까지 오르세요. 20층에서는 장벽과 강타 중 무엇부터 끊을지, 30층에서는 보스의 속성이 바뀔 때 어느 색으로 공격할지 결정합니다. 천칭 모놀리스를 쓰러뜨리고 마지막 진화를 확정하면 승리합니다.

세 난이도와 두 보드 크기를 고를 수 있습니다. 11층과 21층 정찰에 들어가면 최근 한 지점이 자동 저장됩니다. 같은 브라우저 프로필과 사이트에서 [이어하기](https://saehwanpark.github.io/puzzle-lets-puzzle/#resume)를 선택하세요.

## 로컬 실행

Node.js 24 이상과 [지정된 pnpm](package.json)을 권장합니다. 아래 두 명령을 실행한 뒤 터미널에 표시된 주소를 PC 브라우저에서 여세요.

```sh
pnpm install --frozen-lockfile
pnpm run dev
```

TypeScript · Svelte 5 · Three.js / WebGL 2 · Web Audio · Vite · Vitest · Blender

## 더 읽기

[문서 지도와 설계 목표](docs/README.md) · [던전 로드맵](docs/09-dungeon-100-floor-design.md) · [아트 디렉션](docs/10-enemy-art-direction.md) · [변경 이력](CHANGELOG.md)
