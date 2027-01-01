# P5a · 석조 회랑과 떠 있는 종석

2027-01-01 · [#39](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/39) · 기준 `28282ab` → 후보 `0.16.0` ([PR #54](https://github.com/SaehwanPark/puzzle-lets-puzzle/pull/54)) · [미술 방향](../10-enemy-art-direction.md) · [구역 역할](../09-dungeon-100-floor-design.md)

## 기준판과 제작 의도

[기본 1층 기준 화면](../../screenshots/slice-p5a-01-before.png)은 어려움 4242, 5×6, 클릭 토글, 낙차 ON, 15초, 노을 리더, 1280×720에서 촬영했다. Chrome은 `--headless=new --mute-audio`, 앱은 **소리 OFF**였다. 화면 왼쪽에서 골렘의 몸보다 좌대가 넓고 톱니와 망치가 시선을 나눈다. 기둥의 윤곽선은 보이지만 적 아래에 전장이 이어지지 않는다.

**원형은 아치의 꼭대기를 잠그는 돌인 종석이다.** 회랑에서 떨어져 나온 석재가 양쪽의 무거운 아치 조각과 가느다란 중심 추를 붙들고 있다. 두 조각이 벌어지면 목 속성을 나타내는 작은 녹색 심재 주변에 틈이 생긴다. 공격 직전 틈과 축의 정렬, 격파 시 결합이 풀리는 방향을 읽을 수 있어야 한다. 상아색 석재와 짙은 금속을 큰 덩어리로 나누고 얇은 이음쇠로 접합부를 보여 준다. 인체 비례, 망치, 뿔, 톱니와 개체별 전시 기단은 쓰지 않는다.

원경은 안개 너머로 회랑이 반복되는 공간, 중경은 빛을 가리는 가까운 기둥과 전장으로 이어지는 바닥이다. 왼쪽 위에서 들어오는 빛, 바닥에 투영되는 그림자, HP와 말풍선 여백을 함께 설계한다. 보드·조작·보상·적 수치는 유지한다. 한 모델과 한 배경의 검증으로 제한하며 보스 재설계는 P5b에 남긴다.

## 같은 화면에서 고친 부분

| 단계 | 실제 전장에서 본 문제 | 선택 |
| --- | --- | --- |
| 첫 조형 | 둥근 팔과 다리를 없앴지만 윗돌이 얇은 뚜껑처럼 분리됐다. 녹색 면이 평평한 표식으로 보였다. | 아치 안으로 파고드는 종석과 네 면이 솟은 결정을 다시 만들었다. |
| 두 번째 조형 | 위쪽 작은 핀 두 개와 사선 홈이 축소된 화면에서 눈과 눈썹처럼 읽혔다. | 윗돌 중앙에 세로 홈 하나를 두고 양옆을 긴 면으로 연결했다. |
| [후보](../../screenshots/slice-p5a-02-after.png) | 상아색 띠와 석재 틈이 예고 때 벌어진다. 넓은 양쪽 조각에 비해 중심 추와 금속 축은 작다. | 왼쪽에만 수리 띠를 감았다. 속성색은 결정에 국한하고, 조인트·받침쇠·돌의 반사와 거칠기를 구분했다. |

[원경](../../public/assets/gallery/valley.webp)의 산과 수로교 사이로 안개가 깔린다. [중경](../../public/assets/gallery/arcade.webp)은 투명한 아치 개구부, 가까운 기둥 그림자와 연속된 바닥 석판을 담는다. 두 장 모두 같은 Blender 카메라(38 mm, 수직 센서 36 mm, 위치 `0, -10, 2.65`, 시선 `0, 1, -0.108`)로 렌더했다. [합성](../../src/adapters/three25d/galleryPlates.ts)은 화면 왼쪽 44% 안에서 원경만 천천히 이동시킨다. 로딩 중이거나 한 장이라도 없으면 기존 절차적 배경을 쓴다. 2·3구역은 기존 배경을 유지한다.

[전경](../../src/adapters/three25d/stoneKeeper.ts)은 기존 직교 카메라에서 살짝 내려다보는 실시간 3D다. 왼쪽 위 광원 방향과 바닥 원근에 맞춰 절단면을 밝히고, 돌의 결은 표면에 붙였다. 부유 높이와 경첩 각도에 맞춰 반투명 접촉 그림자의 농도와 폭을 조절한다. 바닥은 렌더한 이미지이며 모델과 바닥 사이의 실시간 광선 추적이나 충돌은 없다.

## 실제 입력과 관찰

`pnpm run dev` → 시작 화면에서 설정의 소리 OFF 확인 → 어려움, 기본 5×6, 런 시작 → 정찰에서 전투 시작. 기준과 후보 모두 위 설정으로 첫 입력 전에 촬영했다. 후보의 [무음 동작 8.84초](../../screenshots/slice-p5a-motion.mp4)는 한 전투에서 구슬을 놓은 뒤의 화면을 순서대로 이어 붙였다. 잡기·이동·턴 사이 대기는 생략했다. 왼쪽 위부터 행 우선 0–29, 스킬·Shift 없이 아래 순서로 한 번씩 움직였다.

| 턴 | 경로 | 결과와 동작 |
| --- | --- | --- |
| 1 | `7→8` | 적 HP 5,000 → 2,570. 피격 반동 뒤 공격까지 1턴, 양쪽 석재가 벌어지고 중심추가 올라간다. |
| 2 | `14→20` | 무매치. 돌이 내려꽂히며 플레이어 HP 120 → 102, 적 시계는 2턴으로 복귀한다. |
| 3 | `19→13→14→8→2→1→7→8→14→15` | 남은 2,570을 깎고 양쪽 축이 서로 다른 방향으로 풀린다. 1층 클리어 뒤 영입 화면에서 3턴·HP 120을 확인했다. |

- 전후 PNG는 팔레트를 줄이면 하늘에 띠가 생겨 두 장만 무손실 RGB로 보존했다. 오른쪽 보드와 안내를 포함하는 동일 영역의 해시가 일치한다. 여섯 드롭의 색·형태와 칸 경계는 이 시작 화면에서 비교했다. 움직이는 타이머나 장애물까지 픽셀 일치를 뜻하지 않는다.
- 같은 설정의 **2체 검증 · 1층만**에서 [숲 파수기 카드로 표적을 바꾼 화면](../../screenshots/slice-p5a-03-pair.png)을 한 장 남겼다. 불꽃 초계기와 파수기의 실루엣이 떨어져 있고 3,000/2,000 HP와 6/12 피해 예고가 분리된다. 왼쪽의 예전 톱니 기단은 여전히 무겁게 보인다. 편대 전투 전체나 세 개체의 동작은 촬영하지 않았다.
- 변경 TS의 ESLint·Prettier, 타입 검사, 바뀐 Svelte 컴포넌트 컴파일, [기존 1·2체 계약](../../tests/encounter.test.ts) 2건이 통과했다. 코어 계약은 쉬움 4242다. 화면 기록 후 셰이더 입력 참조를 타입으로 묶고 같은 모델로 재시작할 때 격파 그림자 경과를 초기화했다. 재시작 경로는 실플레이로 확인하지 않았다.
- 보드·적 수치·난수·드래프트·음악은 바꾸지 않았다. 기본 적 표시명만 석재 파수기로 맞췄다. 일반 1층, 숲 파수기와 같은 모델 키를 쓰는 편대·샌드박스에 적용된다. 1구역 배경은 현재 1–5층과 그 테마를 쓰는 검증 전투에 적용된다. 기본 1층에 없는 조작 장애, 다른 층·해상도, 소리, 성능·메모리는 검증 대상에서 제외했다. 보스와 쌍보스 조형은 P5b로 남긴다. 미감과 타격감의 합격 판정은 독립 검수 전이다.

```sh
pnpm test tests/encounter.test.ts -t 'replays the 389f611|focuses a real pair'
for file in screenshots/slice-p5a-01-before.png screenshots/slice-p5a-02-after.png
do
  ffmpeg -nostdin -v error -i "$file" -vf crop=700:650:570:55,format=rgb24 -frames:v 1 -f hash -hash sha256 -
done
# 두 파일 모두 a631c923f45b1c5f6907f3a49e4077c43605dd6539ebb1ee72bbb28db8a31c37
```

## 제작 출처와 재현

이 저장소에서 [석재 파수기](../../tools/blender/enemies/golem_stone.py)와 [원경·중경](../../tools/blender/stone_gallery/plates.py)을 직접 설계·생성했다. 메시, 광원, 재질, 애니메이션과 건축물의 편집 원본은 이 스크립트와 저장소의 공용 Blender 코드다. 지형과 석재 배치 시드 3901, Cycles 시드 39. 외부 모델·텍스처·게임 화면·도안·음악을 가져오지 않았다. 화면 자료는 이 게임의 검수 기록으로만 쓴다.

[전용 빌드](../../tools/blender/build_gallery.py)는 빈 작업 폴더에 비압축 GLB와 PNG 원본 두 장을 만든다. 저장소의 기존 GLB 빌드는 배경을 만들지 않는다. 아래는 프로젝트 루트에서 Blender 5.3.1과 `cwebp` 1.6.0을 사용한 절차다. 개별 빌드와 같은 경로를 쓰도록 두 명령을 분리했다.

```sh
work=$(mktemp -d "$PWD/node_modules/.gallery-build.XXXXXXXX")
blender=/Applications/Blender.app/Contents/MacOS/Blender
"$blender" --background --factory-startup -noaudio --python-exit-code 1 --python tools/blender/build_gallery.py -- "$work" --only plates
"$blender" --background --factory-startup -noaudio --python-exit-code 1 --python tools/blender/build_gallery.py -- "$work" --only model
node scripts/compress-glbs.mjs --in "$work/raw" --out public/assets/models
mkdir -p public/assets/gallery
for layer in valley arcade
do
  cwebp -quiet -q 89 -m 6 -alpha_q 96 "$work/plates/$layer.png" -o "public/assets/gallery/$layer.webp"
done
```

실행본은 [Meshopt GLB](../../public/assets/models/enemy_golem_stone.glb) 398,304바이트와 원경·중경 WebP 43,278/83,030바이트다. PNG를 같은 설정으로 다시 인코딩한 바이트가 두 실행본과 일치했다. GLB에 `Idle`, `Telegraph`, `Hit`, `Defeat` 네 클립과 `keystone`, `west`, `east`, `plumb`, `iris`, `speech_anchor`가 남은 것을 확인했다. 내려찍기는 [해당 적의 ENEMY_ATTACKED](../../src/adapters/three25d/enemyView.ts)에서 짧게 더하는 자세다.
