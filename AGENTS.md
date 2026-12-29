# AGENTS.md

**퍼즐좋아퍼즐** (`puzzle-lets-puzzle`) — PC 브라우저용 실시간 양손 조작 로그라이트 퍼즐 액션 게임(퍼즐앤드래곤 규칙 계승) 저장소.

## 현재 상태와 설계 맥락

- 현재 저장소에는 **런타임 코드베이스가 없고, 합의된 개발 로드맵도 없다.**
- 설계 맥락을 건드릴 때는 먼저 [docs/README.md](docs/README.md)와 [docs/07-decisions-and-open-questions.md](docs/07-decisions-and-open-questions.md)를 읽는다.
- **`[사용자 결정]` / `[Gemini 제안]` / `[대체됨]` / `[미정]`을 엄격히 구분한다.** 제안이나 미합의 로드맵·수치·기술 선택을 확정 사실처럼 구현하거나 문서화하지 않는다.
- 요약 문서와 원본이 충돌하면 [docs/source/gemini-pinned-chat.md](docs/source/gemini-pinned-chat.md)가 우선하며, 같은 주제는 뒤쪽 턴이 앞선 턴을 덮어쓴다.
- 환경 사실: WSL2(Fedora 43)에 Blender 5.3.1 CLI가 설치되어 있다. 이는 설계 확정 근거가 아니라 환경 정보다.

## 핵심 규칙과 참조 문서

이 파일은 짧게 유지한다. 세부 기준은 아래 문서가 단일 출처(canonical source)다.

| 영역 | 반드시 참고할 문서 |
| --- | --- |
| 코드 스타일·언어·패키지 관리자 | [docs/conventions/code-style.md](docs/conventions/code-style.md) |
| 테스트·CI 기준 | [docs/conventions/testing.md](docs/conventions/testing.md) |
| 수직 슬라이스 PR·이슈·버전 관리 | [docs/conventions/workflow-and-versioning.md](docs/conventions/workflow-and-versioning.md) |
| 버전 이력 | [CHANGELOG.md](CHANGELOG.md) |

항상 적용되는 핵심 요약:

- 도메인 주도·타입 주도·함수형 스타일로 작은 함수/파일을 유지한다. 들여쓰기는 **2스페이스**.
- 코드베이스/런타임 변경이 없으면 **테스트/CI를 실행하지 않고 `CHANGELOG.md` 버전도 올리지 않는다.**
- 언어별 최적 패키지 관리자 사용(Python은 `uv`), 린터·포맷터 적극 활용.
- TypeScript는 `any` 남용·습관적 단언·`strict` 해제·무분별한 `||` 기본값·외부 타입 맹신을 피한다. Rust는 `unsafe`를 최소화하고 idiomatic 코드를 쓴다.
- 최종 UI/UX는 엔드유저 눈높이에서 인지부하를 줄이고 단정·유용하게 설계하며, 검증된 유사 제품 패턴을 참고한다.

## 재사용 에이전트 스킬

작업이 아래 범주에 해당하면 해당 `.agents/skills/*/SKILL.md`를 먼저 읽는다.

- [puzzle-core-rules](.agents/skills/puzzle-core-rules/SKILL.md): 순수 TS 퍼즐 코어, 보드/모양 판정, 기믹, 콤보·시뮬레이션.
- [unit-balance-audit](.agents/skills/unit-balance-audit/SKILL.md): 유닛/리더/액티브 스킬, A/B 진화 분기, 3중 택1·덱 스왑 밸런스 안전장치.
- [gameplay-input-hud](.agents/skills/gameplay-input-hud/SKILL.md): 양손 조작, 좌(적)/우(퍼즐) 레이아웃, 커서 HUD, 성능, 사운드, 엔드유저 UI.
- [blender-25d-asset-pipeline](.agents/skills/blender-25d-asset-pipeline/SKILL.md): Blender CLI 기반 2.5D/3D 에셋·애니메이션·glTF/GLB 파이프라인.
- [vertical-slice-pr](.agents/skills/vertical-slice-pr/SKILL.md): 수직 슬라이스 WIP PR, GitHub 이슈 처리, 문서/체크리스트/`CHANGELOG.md` 동기화, 머지.
- [design-doc-sync](.agents/skills/design-doc-sync/SKILL.md): 설계 결정 기록, 미정 사항 정리, `[사용자 결정]`/`[Gemini 제안]` 드리프트 방지.

## 도구와 검증

- 현재 빌드·테스트 스크립트는 아직 없다. 프로젝트가 스캐폴딩되면 정확한 검증 명령을 이 섹션에 추가한다.
- 설치 확인된 주요 CLI: `node` v22, `npm`, `uv`, `gh`, `blender` 5.3.1.
