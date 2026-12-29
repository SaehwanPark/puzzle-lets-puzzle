# 퍼즐좋아퍼즐 설계 참조 문서

이 `docs/` 디렉터리는 웹 Gemini의 고정 대화 **「퍼드라이크 PC기반 퍼즐겜 설계」**(https://gemini.google.com/app/fc3cd9920f288981)를 바탕으로, 코딩 에이전트가 설계 맥락을 파악할 수 있도록 정리한 참조 문서 모음이다.

## 문서 목록

| 문서 | 내용 | 주로 다루는 턴 |
| --- | --- | --- |
| [source/gemini-pinned-chat.md](source/gemini-pinned-chat.md) | 원본 대화 전문 (Turn 1~11, 수정 없이 복사) | 1~11 |
| [01-concept-and-controls.md](01-concept-and-controls.md) | 게임 콘셉트, 방향 선택(A안), 조작 체계, 한 턴의 흐름, PC 전용 메커니즘 | 1~3 |
| [02-run-and-deck.md](02-run-and-deck.md) | 로그라이트 탑 등반 구조, 정찰·덱 스왑, 3중 택1, 층별 진행, 화면/편의 기능 | 4 |
| [03-pad-rules.md](03-pad-rules.md) | 퍼즐앤드래곤 규칙 중 유지 / 수정 / 삭제할 것 | 5 |
| [04-units-evolutions-balance.md](04-units-evolutions-balance.md) | 16기 유닛풀, A/B 진화 분기, 불합리한 약함을 막는 밸런스 안전장치 | 6~7 |
| [05-audiovisual.md](05-audiovisual.md) | 화면 배치, 적 연출·말풍선, 퍼드 UI 계승, 사운드, 아트 톤, 비주얼 레퍼런스 | 8, 10, 11 |
| [06-tech-stack-and-architecture.md](06-tech-stack-and-architecture.md) | 기술 스택, 아키텍처, 2.5D/블렌더 파이프라인, 성능·입력 규칙 | 9~10 |
| [07-decisions-and-open-questions.md](07-decisions-and-open-questions.md) | 사용자 결정 목록, 대체된 제안, 충돌·미정 사항, 로드맵 여부 | 전체 |

## 읽는 규칙

1. **나중 결정이 앞선 결정을 덮어쓴다.** 같은 주제에 대해 대화 뒤쪽에서 다른 내용이 나오면 뒤쪽 내용을 현재 안으로 본다. 대체된 앞선 내용은 각 문서에 **[대체됨]** 으로 표시했다.
2. **사용자가 정한 것과 Gemini가 제안한 것을 구분한다.** 사용자가 직접 말한 방향만 "사용자 결정"이다. Gemini의 세부 설계는 사용자가 명시적으로 승인하지 않았다면 "Gemini 제안"이다. 대화는 Turn 11에서 Gemini가 다음 단계를 묻는 것으로 끝나며, 그 뒤 사용자가 세부 제안을 확정한 기록은 이 대화에 없다.
3. 요약 문서와 원본이 다르면 **원본 전문**([source/gemini-pinned-chat.md](source/gemini-pinned-chat.md))이 우선한다.
4. 수치(쿨타임, 배수, 초 단위 등)는 대부분 Gemini가 예시로 제시한 값이며 확정 밸런스가 아니다.

## 표기

- **[사용자 결정]**: 사용자가 대화에서 직접 정하거나 요청한 방향.
- **[Gemini 제안]**: Gemini가 제시했고 사용자가 명시적으로 확정하지 않은 내용.
- **[대체됨]**: 이후 턴의 제안이나 사용자 결정으로 바뀐 이전 내용.
- **[미정]**: 대화에서 정해지지 않았거나 서로 맞지 않는 내용.
- `Turn N`: 원본 전문의 턴 번호.

## 로드맵

**이 대화에는 합의된 개발 로드맵이 없다.** Turn 11 끝에서 Gemini가 다음 단계 후보 세 가지(아트 바이블 작성, Three.js 2.5D 프로토타입, 3구역 디오라마·보스 비주얼 컨셉)를 물었지만 사용자가 고른 기록은 없다. 자세한 내용은 [07-decisions-and-open-questions.md](07-decisions-and-open-questions.md)를 본다.

## 대화 밖의 사실

- 대화 이후 사용자가 WSL2(Fedora 43)에 **Blender 5.3.1**을 CLI 용도로 설치했다. 이것은 개발 환경에 관한 사실일 뿐이며, 대화에서 나온 설계 결정이 아니다. 대화 속 Gemini 제안은 "Blender 4.x"라고 적고 있다.
