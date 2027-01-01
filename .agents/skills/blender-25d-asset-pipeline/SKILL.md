---
name: blender-25d-asset-pipeline
description: >-
  Use when creating, scripting, exporting, or optimizing 3D/2.5D enemy models,
  gem orbs, dioramas, rigs/animations (Idle/Telegraph/Hit/Defeat), toon/AO
  materials, or .glb assets with headless Blender CLI for the web renderer.
---

# Blender 2.5D Asset Pipeline

Blender CLI를 이용해 웹 게임용 2.5D/3D 에셋(`.glb`)을 스크립트로 생성·베이크·최적화한다.

[10](../../../docs/10-enemy-art-direction.md)에서 적용한 조형과 후속 구역의 목표를 구별한다. [현재 제작 진입점](../../../docs/development.md#게임-애셋-제작)과 실제 모델·배경 매핑을 확인한다.

## 착수 전 필수 확인

1. **기술 확정**: Blender GLB + Three.js WebGL2는 현행 프로덕션 파이프라인. [06](../../../docs/06-tech-stack-and-architecture.md), [10 적·전장 미술](../../../docs/10-enemy-art-direction.md) 참조. 초기 귀여운 미니어처 방향 대신 절제·우아함·기하 조형·판독성, 원작 디자인 복제 금지.
2. **Blender 버전 차이**: 과거 개발 환경의 설치 기록은 버전 요구사항이 아니다. Blender Python(`bpy`) 스크립트를 쓰기 전에 항상 실제 설치 버전 API 호환성을 확인한다(`blender --version`).
3. **도구 경계**: Blender 내부 스크립트는 Blender 내장 Python으로 실행(`blender --background --python ...`)하고, Blender 밖의 보조 Python 자동화 도구가 필요하면 **`uv`**로 관리한다.

## 초기 제작 제안 (`[Gemini 제안]`)

기존 클립·소재·카메라는 대상 모델과 렌더러에서 확인한다. [도서관](../../../tools/blender/build_shadow_library.py)처럼 페이즈에 따라 앞판을 뒤집는 기체는 채색과 별개로 뼈 이름·회전축과 실제 전환 전후의 자세를 대조한다. [쌍궤](../../../tools/blender/build_twin_orbit.py)는 각 소유자의 장벽 전달 방향과 차지·공세 자세를 따로 확인한다. [정렬실](../../../tools/blender/build_alignment_hall.py)은 긴 축과 별·초승달이 속성 표시와 일치하고 공세 중에도 위아래 안내와 겹치지 않는지 확인한다. [파동 관문](../../../tools/blender/build_wave_gate.py)은 공명핵 축 회전과 실제 장벽 소멸을 따로 확인한다. [근원의 첨탑](../../../tools/blender/build_origin_spire.py)은 `seam_west/east`의 페이즈 회전과 자식의 차지·공세가 함께 유지되는지, 100층 두 표적과 합산 예고가 구분되는지 본다. 새 캠페인의 실루엣과 보스의 차지·강타 동작에는 05와 10의 기록을 우선한다.

- **카메라·보드 정합성**: 보드 시인성과 대각선 각도가 왜곡되지 않도록 정면(또는 5~8° 이내 기울기) + 직교(또는 저화각 FOV ≤ 20°) 기준을 전제한다.
- **적 애니메이션 4상태 이름 규칙**: `Idle`, `Telegraph`, `Hit`, `Defeat` 클립을 일관되게 유지해 렌더러/UI가 상태 기계로 연결할 수 있게 한다.
- **말풍선 앵커**: 2D SVG 만화 말풍선을 머리 위에 붙일 수 있도록 적 리그에 추적용 앵커 본/오브젝트 이름을 명시한다.
- **아트 스타일**: 플라스틱 3D 느낌을 피하기 위해 로우/미드폴리 실루엣, 2~3단 툰 셰이더/MatCap, Inverse Hull 외곽선, 베이크드 AO 방향을 따른다. 보석 드롭은 속성별 고유 커팅/실루엣을 유지한다.
- **경량화**: `.glb` 익스포트 후 필요 시 `gltf-transform`(Meshopt + KTX2) 등으로 압축한다(초기 로딩 예산 목표 예시 10~15MB 이하).

## 절차

1. 대상 에셋의 치수, 피벗, 본/앵커 이름, 애니메이션 클립 목록, 출력 경로를 먼저 정의한다.
2. 재현 가능한 Blender Python 스크립트로 빌드·베이크·익스포트한다(수작업 바이너리 결과물만 두지 않는다).
3. 헤드리스 실행 종료 코드와 생성된 `.glb` 파일 존재·크기·노드/애니메이션 이름을 검증한다.
4. 코드베이스/런타임 변경이 없는 단순 문서 정리라면 Blender 실행이나 CI를 돌리지 않는다.
