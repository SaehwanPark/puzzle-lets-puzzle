---
name: blender-25d-asset-pipeline
description: >-
  Use when creating, scripting, exporting, or optimizing 3D/2.5D enemy models,
  gem orbs, dioramas, rigs/animations (Idle/Telegraph/Hit/Defeat), toon/AO
  materials, or .glb assets with headless Blender CLI for the web renderer.
---

# Blender 2.5D Asset Pipeline

Blender CLI를 이용해 웹 게임용 2.5D/3D 에셋(`.glb`)을 스크립트로 생성·베이크·최적화한다.

## 착수 전 필수 확인

1. **기술 선택 상태 확인**: [06-tech-stack-and-architecture.md](../../../docs/06-tech-stack-and-architecture.md)와 [07-decisions-and-open-questions.md](../../../docs/07-decisions-and-open-questions.md) 기준, `Blender → .glb → Three.js` 파이프라인은 **사용자의 Turn 10 질문에서 나온 `[Gemini 제안]`**이다. 사용자가 명시적으로 확정하지 않은 상태에서 대규모 런타임 의존성을 먼저 깔지 말고, 범위가 불분명하면 확인한다.
2. **Blender 버전 차이**: 설계 문서는 `Blender 4.x`를 언급하지만, 현재 WSL2 환경에 설치된 것은 **`Blender 5.3.1`**이다. Blender Python(`bpy`) 스크립트를 쓰기 전에 항상 실제 설치 버전 API 호환성을 확인한다(`blender --version`).
3. **도구 경계**: Blender 내부 스크립트는 Blender 내장 Python으로 실행(`blender --background --python ...`)하고, Blender 밖의 보조 Python 자동화 도구가 필요하면 **`uv`**로 관리한다.

## 에셋 설계 계약 (`[Gemini 제안]`)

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
