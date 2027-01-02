# 07. 결정 사항과 미정 사항

원본: [source/gemini-pinned-chat.md](source/gemini-pinned-chat.md) Turn 1~11. 표기 규칙은 [README.md](README.md) 참고.

## 최신 사용자 결정과 적용 범위

### 2027-01-01 최신 사용자 방향
| 시각 ET | 사용자 방향 | 참조 |
| --- | --- | --- |
| 00:53 | 핵심 루프 유지, 100층 난이도 굴곡, 다수 잡몹/복수 보스, 허용 가능한 공격과 치명타 긴장, 특수공격/전술기믹/조작장애 분리. 쉬움은 퍼즐 초심자, 보통 후반 전략, 어려움은 보통 클리어·공략 숙지 전제. | [09](09-dungeon-100-floor-design.md) |
| 00:53 | 유치한 적 개선, 이카루가의 우아함·색감, 배경 이미지 레이어 | [10](10-enemy-art-direction.md) |
| 01:05 | 초보자가 쓰기 쉽고 강한 리더, 높은 저점과 괜찮은 고점, 디아블로식 덱 득실 비교 | [08](08-unit-design-roadmap.md) |
| 01:13 | 공격형 초보 추천, 방어형 특수 공략 옵션. 횡강/단속성 2콤보/공방 회복십자, 어려운 형태엔 보상, 나쁜 판에는 짧은 쿨다운 및 서브 쿨감 고려 | [08](08-unit-design-roadmap.md) |
| 01:20 | 코드·결정·핵심문서 정렬, 별도 유닛과 100층 핵심 참조 | [문서 지도](README.md) |
| 01:30 | 당시 문서는 리모트 main에 직접 동기화, 수직 슬라이스 이슈 등록 후 구현 시작 | [08](08-unit-design-roadmap.md), [09](09-dungeon-100-floor-design.md), [10](10-enemy-art-direction.md) |
| 06:52 | 다시 실행해도 마지막 환경설정을 유지한다. | [#58](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/58) · [재현](audit/2027-01-01-settings.md) |
| 07:38~07:39 | README는 소개와 문서 포털로 간추린다. 스크린샷이 있는 플레이어 매뉴얼을 GitHub Pages로 제공하고 개발 자료를 분리한다. 매 변경에서 최신 동작과 문서를 맞춘다. | [#61](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/61) · [갱신 절차](conventions/workflow-and-versioning.md#현행-문서-점검) |
| 16:36 | 실제 유닛 기준 입문자 덱·시너지 운용 매뉴얼 | [가이드](https://saehwanpark.github.io/puzzle-lets-puzzle/#deck-guide) |
| 18:20~18:23 | 최소 발동 원피해 전후, 주력 발동·조건·부가 효과, 다음 층 기믹 대응 도구와 공백·퍼즐 대안. 선택은 플레이어 자유. | [08 §5](08-unit-design-roadmap.md#5-디아블로식-덱-변경-전후-비교-ux) · [#82](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/82) |

**[사용자 결정 · v0.34.0] 매 층 정찰 중간 저장과 실행 시 선택** 다시 실행했을 때 이어서 하기 위한 저장이며, 죽었을 때 저장 지점에서 다시 시작하기 위한 기능이 아니다. 시작 화면에서 1층부터 새로 시작할지 저장을 이어할지 고르고, 새로 시작과 재시작은 화면 안 확인 뒤 기존 기록을 지운다. 패배·완주 시 기록을 지우며 전투 중 저장과 기기 간 동기화는 하지 않는다. 화면 용어는 이어하기·새로 시작·다시 시작으로 통일한다. [02](02-run-and-deck.md#매-층-정찰-이어하기) · [06](06-tech-stack-and-architecture.md#층-정찰-저장과-복원)

**[같은 날 추가 결정]** “퍼즐링의 즐거움, 전략을 고민해보는 즐거움을 수련하면서 그 기술들을 마스터해간다.” 쉬움과 보통을 각각 간신히 마친 사람이 다음 난이도에서 약 5~7할은 익힌 기술로 풀고 3~5할은 새로 배우는 체감을 목표로 한다. 탈락 층과 승률로 환산하지 않는다. [09 §3](09-dungeon-100-floor-design.md#퍼즐과-전략은-어떻게-다음-난이도로-이어지는가)에 기술별 학습 과정과 검수 기준을 둔다.

### 지금의 경계

- [현행 버전과 문서 지도](README.md)에서 출발한다. 기본 경로는 [100층 캠페인](02-run-and-deck.md)이다. 환경설정과 구역 진행 기록을 따로 복원한다. [검증용 경로](development.md#어떤-경로를-보고-있는가)를 별도로 둔다.
- [08](08-unit-design-roadmap.md)~[10](10-enemy-art-direction.md)은 설계 목표를 포함한다. [20층 정책별 기준선](audit/2027-01-01-p6c2a-campaign-baseline.md)은 조정 전 실측이다. **[구현 · 잠정치]** [v0.22.0 대조](audit/2027-01-01-p6c2b-campaign-pressure.md)를 바탕으로 공격 보상과 쉬움은 유지하고 보통·어려움 20층 거상 강타를 조정했다. 입문자의 실제 체감, 후반 전략의 필요성과 전 구역의 난이도 전이는 남은 과제다.
- **[구현 · v0.24.0]** [#42 검수 범위](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/42#issuecomment-8283745196)에서 [천칭 첨탑 21–30층](audit/2027-01-01-p8a-balance-spire.md)을 연결했다. 첨탑의 공격 강화는 25층 한 번이다. 보스는 살아 있는 동안 HP가 절반 이하로 내려가면 빛에서 암으로 전환한다. 공격 시계는 유지한다.
- **[v0.25.0 당시]** [고요한 수맥 31–40층](audit/2027-01-01-p8b-quiet-waterway.md)은 부유·붓질·표적 선택을 다시 써 보고 공세 창에서 조합한다. 34층만 강화할 수 있고 당시 마지막 진화는 40층이었다.
- **[v0.26.0 당시]** 40층에서 회복과 진화를 마치면 [적열 제련실 41–50층](audit/2027-01-01-p8c-red-foundry.md)으로 이어진다. 45층에 한 번 더 강화할 수 있다. 46층은 짧은 공격 뒤 회복과 정비의 기회비용을 남긴다. 당시에는 50층 쌍보스 뒤 진화가 마지막이었다. 같은 판에서 공격 형태와 정비가 만든 차이를 확인했다. 실제 입문자에게 선택과 성취가 얼마나 자주 생기는지는 미확인이다.
- **[v0.27.0 당시]** [음영 도서관 51–60층](audit/2027-01-01-p9a-shadow-library.md)에서는 십자와 표적 선택을 연습하고, 55층에 한 번 강화한 뒤 56층에서 다음 스킬을 준비한다. 60층은 속성 전환 뒤 온전한 한 턴을 두고 보통·어려움에서 무효를 시작한다. 당시에는 60층에서 진화하면 승리했다. 가린 색을 보지 않는 계획과 같은 판 입력을 분리했다. 예고를 보기 전에 이기는 경우와 드문 정비 양자택일은 장기 검수에 남긴다.
- **[v0.28.0 도입]** [쌍궤 회랑 61–70층](audit/2027-01-01-p9b-twin-orbit.md)에서는 편대의 공격 순서를 읽고 65층 상호 장벽과 두 강타를 상대한다. 이 층만 공격 강화를 준다. 66층의 정비는 67층의 룰렛·포격 선택으로 이어진다. 70층은 외궤에 보통·어려움 근성을 두고 두 공세 창을 겹쳤다. 한 시드에서 선제 격파와 강타 후 반격이 모두 가능했다. 높은 공격이 예고를 건너뛰는 경우가 남아 있다.
- **[v0.29.0 도입]** [흑백 정렬실 71–80층](audit/2027-01-01-p9c-alignment-hall.md)은 72층 상성과 77층 흡수에 따라 먼저 칠 적이 달라진다. 75층 한 번만 강화할 수 있다. 80층은 70층에서 익힌 공세 창과 페이즈 조건을 따로 읽는다. 보통 한 판에서 붓질을 아끼면 두 작은 타격이 모두 통했다. 79층 강타 미조우와 정비 선택의 낮은 빈도, 높은 공격 성장의 영향은 종합 검수에 남긴다.
- **[구현 · v0.30.0]** [파동 관문 81–90층](audit/2027-01-01-p9d-wave-gate.md)은 표적 선택과 이동 경로를 연습한 뒤 합동 강타에 대비한다. 85층 한 번만 강화할 수 있다. 보통의 같은 공개 판에서 스킬 없이 하트 셋으로 살았고 이후 마무리에는 스킬을 사용했다. 강타 전 격파와 정비 선택의 빈도, 난이도 사이의 체감 전이는 최종 검수에 남긴다.
- **[구현 · v0.31.0]** [근원의 첨탑 91–100층](audit/2027-01-01-p9e-origin-spire.md)에서 95층 마지막 강화와 100층 두 적의 합동 강타·공세 창을 구현했다. 90층 진화 뒤 91층을 저장하고, 100층 격파로 추가 진화 없이 완주한다. 합산 예고와 회복, 표적을 바꾼 격파, 붓질과 부유를 대조했다. 한 시드에서 자동 정책이 생략한 기회와 사람의 숙련도는 전체 검수에 남긴다.
- **[구현 · v0.31.1]** [#76](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/76)에서 브라우저 설정 키가 없는 첫 출격에 쉬움을 선택하고 노을의 불 세 개와 Q 공급을 안내한다. 기존 선호·북마크·저장된 도전은 각자 난이도를 유지한다.
- **[구현 · v0.32.1]** [보상 카드](audit/2027-01-01-p10c-rewards.md)는 공개 예시판의 강화 전후와 실제 정비 대기를 보여 준다. 정비가 드물게 양자택일이 되는 조건은 유지했다. 사람의 난이도 간 숙련 전이는 미검증이다.
- **[구현 · v0.32.0, 수치 잠정]** [#77 비교](audit/2027-01-01-p10b-combat.md)에서 새 보통 98층의 첫 강타를 셋째 턴에서 둘째 턴으로 옮겼다. 이전 도전은 v0.31 규칙을 유지한다. 어려움 초반은 같은 판에서 대처 기회를 확인했고 후반 공격 강화 축소 두 안은 기각했다. 사람의 난이도 간 숙련 전이는 미검증이다.
- [#41의 11층 자동 저장](audit/2027-01-01-p7b-zone-checkpoint.md)은 21·31·41·51·61·71·81·91층을 거쳐 v0.34.0에서 2~100층 매 층 정찰 저장으로 넓혔다. v0.23.0~v0.33.0의 호환 기록은 이전 구성·규칙판·체크섬을 대조해 이어간다. 최신 한 지점만 유지하며 완료·패배 또는 명시적 삭제 확인 시 해당 기록을 지운다. 전투 중 저장과 기기 간 동기화는 없다.
- **[검증용 모형]** [P7a](audit/2027-01-01-p7a-long-run-rewards.md)는 구역 III부터 공격 강화 기회를 구역당 최대 한 곳에 두고 나머지 보상에서 회복·스킬 정비를 시험한다. 이 모형에는 21층 이후 전투와 진행 저장이 없다. 현행 3~10구역 보상은 [02](02-run-and-deck.md)에서 확인한다.
- [문서 빌드와 공개 절차](development.md#플레이어-매뉴얼)는 게임 실행과 별개다. 공개 여부는 배포 결과로 확인한다.

### 2027-01-01 개발 및 독립 검수 종료점 · v0.32.1

[#33](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/33)과 [#43](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/43)의 승인된 구현·제한 실험 범위는 완료했다. 이는 사람의 체감 밸런스나 미술 목표의 최종 달성을 인증하는 것이 아니다.

- 구현: 공격형 입문 리더 셋과 덱·리더·진화 전후 비교, 열 구역의 100층 경로, 다수 적 및 독립 공격 시계·기믹, 원경/중경과 적 모델, 층 정찰 저장 및 사용자 환경설정, 공개 매뉴얼. [통합 검수와 후속 보상 비교](09-dungeon-100-floor-design.md#v0321-종료점과-남은-검증)를 참고한다.
- 미검증 및 보류: 실제 초보자의 퍼즐 성취·공격 쾌감과 학습 전이, 다른 리더와 다양한 실제 편성, 반복 전투의 체감 리듬·플레이 시간, 드문 회복/정비의 양자택일, 일부 고비의 조기 격파, 이카루가에서 배운 미감의 사용자 평가. 어려움 초반 완화와 후반 강화 축소는 [실험 근거](audit/2027-01-01-p10b-combat.md)에 따라 기각했다.
- 추가 자동 개발을 시작할 때는 미검증을 완료로 간주하지 않는다. 현재 경로를 직접 즐기는 사용자 피드백부터 받아 별도 개선 범위를 결정한다.

<details>
<summary>2027-01-01 구현 이력 · v0.6.1~v0.21.0</summary>

**[당시 구현 / 잠정치]** v0.6.1의 [저콤보 진단](audit/2027-01-01-p0-low-combo.md)을 바탕으로 v0.7.0에서 노을·너울·볕담의 입문 공격과 너울의 조건부 붓질 충전을 구현했다. [P1 실측](audit/2027-01-01-p1-starter-leaders.md)의 수치와 6초 붓질은 구현 후보값이다. 실제 입문자 체감과 장기 밸런스는 미정이다.

**[당시 구현]** v0.8.0에서 [불 부족 30턴과 후속 공격](audit/2027-01-01-p1-supply-gaps.md)을 대조했다. 30턴 모두 다른 공격색으로 피해를 주었고, 붓질을 짧게 쓰는 방법은 다음 매치에 자주 실패했다. 수치와 공급 대기는 유지하고 런에서 붓질 잔여 시간과 왕관 변경·가로줄 선택을 안내한다.

**[당시 구현]** v0.9.0의 [영입·정찰 비교](audit/2027-01-01-p2a-deck-comparison.md)는 동일 예시와 다음 적의 순피해·리더·방어·스킬 득실을 보여 준다. 영입은 보관함 합류이며 정찰에서 교체를 별도로 확정한다.

**[당시 구현]** v0.10.0에서 [왕관 이동과 A/B 진화](audit/2027-01-01-p2b-leader-evolution.md)로 비교를 확장했다. 실제 정찰과 보상에 주어지는 정보 범위에 따라 예고 기믹을 구분한다. 보관함 유닛을 특정 슬롯에 넣는 가정은 진화 확정 시 적용하지 않는다.

**[당시 구현 / 잠정치]** v0.11.0에서 [일반 적 2체 검증](audit/2027-01-01-p3a-encounter.md)을 별도 1층으로 연결했다. 첫 표적과 남은 타격의 재배정, 생존자 반격, 전멸 후 1회 보상을 확인했다. 수치와 편성은 검증용이다. 이 버전의 단일 표적 제한은 v0.12.0에서 대체했다.

**[당시 구현 / 잠정치]** v0.12.0의 [3체 검증](audit/2027-01-01-p3b-trio.md)에서 일반 적 2·3체에 집중·2Way·광역을 적용한다. 한 타격의 원피해를 표적 2몫과 다른 대상 각 1몫으로 배분한다. 기존 2체 동시 격파 입력에서 균등 분배는 HP 51을 남겼다. 비중과 적 수치는 검증용이다. 개별 기믹과 공용 보드 장애의 소유 규칙은 다음 검증에서 추가했다.

**[당시 구현 / 잠정치]** v0.13.0의 [기믹 2체 검증](audit/2027-01-01-p3c-owned-hazards.md)에서 편대의 각 타격 후 HP가 0인 적은 다음 타격부터 제외한다. 그 적의 미발동 예고를 취소하고 이미 발생한 보드 장애의 정화·경과는 유지한다. 단일 적은 기존 후속 흡수 규칙을 유지한다. 흡수·무효 턴, 전환 임계치와 두 적의 수치는 검증용이다. 새 조형은 [10](10-enemy-art-direction.md)의 후속 범위다.

**[당시 구현 / 잠정치]** v0.14.0의 [단일 보스 검증](audit/2027-01-01-p4a-boss-rhythm.md)은 평타 뒤 차지와 강타, 공세 창을 난이도별로 적 기믹·보드 예고와 따로 조절한다. 세 난이도의 피해와 턴 수는 이번 검증용이다. 어려움 한 경로만 브라우저에서 확인했다. 실제 사용자 난이도 검증은 남아 있다.

**[당시 구현 / 잠정치]** v0.15.0의 [쌍보스 검증](audit/2027-01-01-p4b-twin-bosses.md)에서 장벽을 주는 수호자와 더 강한 강타를 쓰는 진자를 만난다. 표적과 상관없이 왼쪽부터 경감한 피해를 합산한다. 레거시 15층에서 첫 층만 바꾼다. 수치·난이도 체감은 미확정이다. 당시 단일 보스에서 관찰한 회복 낙차 30회 문제를 [#40](https://github.com/SaehwanPark/puzzle-lets-puzzle/issues/40)으로 이관했다.

**[당시 구현]** v0.16.0에서 [기본 1층의 석재 파수기와 회랑](audit/2027-01-01-p5a-stone-gallery.md)을 구현했다. 원경·중경 이미지는 1구역 공용이다. 파수기의 기단을 걷어내고 공격·격파와 부유 그림자를 연결했다.

**[당시 구현]** v0.17.0에서 1층 검증의 [황동 진자와 장벽 수호자](audit/2027-01-01-p5b-gallery-bosses.md)도 같은 회랑 바닥 위에 배치했다. 진자의 축을 실제 공격에 맞춰 움직인다. 수호자의 장벽은 표적 선택과 무관하게 진자를 감싼다. 차지 마지막 턴의 자세 판독성, 피격 숫자 겹침, 남은 초계기와 기존 구역 미술은 [10 §7](10-enemy-art-direction.md#7-미술-제작-및-독립-검수)에서 구분한다.

**[당시 구현 / 잠정치]** v0.18.0에서 [석조 회랑 1–10층](audit/2027-01-01-p6a-gallery-campaign.md)을 시작 화면에 연결했다. 3·7층은 편대, 5·10층은 강타와 진화, 6층은 정비다. **회랑 비교 · 10층**으로 남았다. 최소 회복 보충으로 같은 열을 다시 맞추면서 낙차 상한에 닿는 사례를 재현했다.

**[당시 구현 / 잠정치]** v0.19.0의 [기본 20층](audit/2027-01-01-p6b-engine-room.md)은 10층 진화 후 같은 런으로 11층에 들어간다. 13층 세 적, 15층 무효·강타, 16층 회복, 18층 방벽 편대, 20층 협력과 최종 진화를 잇는다. 쉬움은 조작 방해와 흡수·무효·근성을 제외한다. 구역 저장은 #41에 남긴다.

**[당시 구현]** v0.20.0에서 환경설정을 같은 브라우저 프로필·출처에 저장한다. 난이도·보드·잡기·조작 시간·낙차·안정화 세 값·소리가 대상이다. 북마크의 강제값과 튜토리얼의 시간 보정은 해당 플레이에만 쓴다. 런 진행은 저장하지 않는다.

**[당시 구현 / 잠정치]** v0.21.0의 [P6c1 회복 보충](audit/2027-01-01-p6c1-heal-refill.md)은 즉시 매치를 만드는 강제 보충을 피한다. 목표 3개는 빈칸에 여유가 있을 때 적용한다. 자연 낙차와 낙차 OFF 선택은 유지한다. 기준판과 후보의 어려움 4242 고정 입력은 회랑 27턴, 캠페인 54턴으로 끝났다. 당시 보류한 분포 평가는 [P6c2a](audit/2027-01-01-p6c2a-campaign-baseline.md)에서 세 시드로 한정해 진행했다.

</details>

<details>
<summary>초기 대화와 이전 결정 · 대체된 제안, 당시 미정 사항과 환경 기록</summary>

> 아래는 각 기록 시점의 내용이다. 후속 결정이 우선하며 구현 상태는 [주제별 현행 문서](README.md)에서 확인한다.

## 사용자가 직접 정하거나 요청한 것

| 턴 | 사용자 결정 / 방향 |
| --- | --- |
| Turn 1 | 터치 전제의 퍼드는 PC로 그대로 옮기면 불편할 것이라는 문제 제기 |
| Turn 2 | 마우스·키보드 전용 PC 리메이크의 조작과 룰을 질문 |
| Turn 3 | **A안(실시간 양손 액션형) 선택**, 이를 바탕으로 놀이 방법 세부 설계 요청 |
| Turn 4 | **PC 브라우저 로그라이트**, 층 등반, 일정 층마다 **3중 택1** 유닛 획득, **덱에 유닛을 넣고 빼는 재미**. 식물 대 좀비 참고를 제안 |
| Turn 5 | 퍼드의 속성·스킬·적 기믹·덱빌딩 규칙을 **되도록 거의 다 가져오되**, 새 조작/룰과 안 맞는 부분은 버리거나 수정 |
| Turn 6 | 퍼드의 리더/서브 아이디어로 유닛풀 설계 |
| Turn 7 | 진화 분기와 조합 시너지 조정. **어떤 조합에서도 불합리하게 약하다/힘들다는 생각이 들지 않게 하는 것을 우선** |
| Turn 8 | **적 왼쪽, 퍼즐 오른쪽** 배치. 콤보별 멜로디 구분 사운드. 적은 가벼운 애니메이션, 대사는 만화풍 말풍선. 퍼드에서 잘 된 UI 계승 |
| Turn 9 | **타입스크립트** 기반. 최상위 인디 게임 수준의 비주얼 |
| Turn 10 | 블렌더를 염두에 둔 2.5D 구현을 **질문**("어떨까") |
| Turn 11 | 놀이방법은 토의한 대로 퍼드에서 적극 가져오기. 비주얼·연출 레퍼런스 질문 |
| Slice 4a/4b (2026-12-29) | **프로덕션 렌더러는 2.5D (`Blender .glb + Three.js`, WebGL2 기본)**. **UI 프레임워크는 Svelte 5 (Runes)** — Slice 4b(`0.0.15`)에서 도입 완료, 레거시 `src/adapters/dom/` 삭제. `tools/blender/` 스크립트와 경량 `.glb` 동시 커밋(Blender 없이 `vite build` 가능). 무드보드 [visual/moodboard-a-25d.png](visual/moodboard-a-25d.png), 시트 2 [reference/sheet2-ui-kit.png](reference/sheet2-ui-kit.png) |
| Slice 4c 아트·텍스트 방향 (2026-12-29 09:52 ET) | **성인 취향의 슬릭하고 모던한 아트워크/대사 선호**: (1) 게임 텍스트 전반, 특히 이름/대사에서 유치함·오글거림 최소화 및 절제된 문구(불필요한 느낌표 제거), (2) 퍼즐 드롭(보석)에 더 많은 입체감(두께·파빌리온·다층 커팅·물리 재질 반사/클리어코트·스튜디오 조명), (3) 적 3종을 하이폴리곤·부드러운 곡면·정교한 디테일·세련된 재질로 개선, (4) 이전의 귀여운 미니어처 툰 방향과 충돌하면 새 방향 우선(단 6속성 색·실루엣 가독성은 유지). |
| Slice 5 다음 단계 계획 (2026-12-29 16:35 ET) | **승인된 15층/10층 단계 계획**: (1) 목표는 **15층(5층씩 3구역)**이나, 먼저 **10층(1~2구역)**까지 만들고 밸런스를 확인한 뒤 15층으로 확장, (2) 유닛은 현재 10기에 6기를 추가해 **16기**로 확장(신규 유닛은 Slice 5b), (3) **5층 보스와 10층 보스 클리어 후 보유 유닛 하나의 A/B 진화 선택** — **10층 마일스톤에서도 10F 보스 격파 직후 승리로 끝내지 않고 진화 선택을 제공한 뒤 런 승리로 종료** (Gemini의 10F 진화 연기 제안 미채택), (4) **1·3·6·8·11·13층** 클리어 시 새 유닛 3중 택1 드래프트, 나머지 층(**2·4·7·9·12·14층**) 클리어 시 회복과 공격력 강화 중 택1, (5) 유물은 보류, **6×5 보드와 기본 OFF 낙차 콤보 유지**, (6) 2026-12-29 09:52 ET 아트/텍스트 방향 유지. |
| Slice 5b 후속 텍스트 방향 (2026-12-29 17:18 ET) | **순우리말 유닛 네이밍 & 절제된 적 대사**: (1) 플레이어 유닛 16기·A/B 진화 32종·샌드박스 최악 편성 4기의 표시 이름을 딱딱한 `2자+3자 한자어` 조합에서 **2~4자(공백 없음) 순우리말 이름**으로 교체(성인 취향의 슬릭한 톤 유지, 귀여움·밈·억지 신조어 배제, 내부 `id` 유지, 진화 후 표시 이름은 진화 `title`과 일치), (2) 적 대사는 **기믹을 함축적으로 암시하는 줄만 짧게 남기고**(해결 방법인 `L자`/`십자` 등 직접 언급 금지, 느낌표 금지), 기믹과 무관한 줄(등장·피격·큰 콤보·빗나감·스킬 반응·공격·승리)은 숨김(빈 말풍선 미표시, 적 이름 유지). |
| Slice 7a UI 비주얼 정리 (2026-12-30) | **슬릭·모던 UI 비주얼 방향**: (1) 주변 UI 채도를 낮춰 알록달록하고 유치한 인상을 줄이되 6속성 구슬 가독성은 유지, (2) 왼쪽 적 공간에도 구역별 배경 배치, (3) 퍼즐 구슬 아래 바닥은 전체 배경과 살짝 다르게 분리, (4) 성인 취향·슬릭/모던·순우리말 유닛명·절제된 적 대사·6×5 보드·낙차 OFF 유지. 구체 HEX 팔레트·형태 토큰(`3~8px`)·각면 원석 재질·채도 하한선은 `[Gemini 제안]`이며 스크린샷 검수를 거쳐 조정했다. |
| 기본 조작 시간 슬라이더 (2026-12-30) | **기본 조작 시간을 슬라이더로 조절**: 범위는 현재 기본 시간의 **50%부터 400%까지**, 기본값은 현재 시간(100%). 디자인의 통일감을 지킨다. |
| Slice 7c 연출·낙차 옵션 (2026-12-30) | (1) 적 소멸 연출(충격파·버스트·파편·`격파` 배너)을 분명히 보여 준 뒤 다음 층으로 진행, (2) 유닛별 콤보 누적 데미지가 마지막에 카드 팝·`리더스킬` 강조로 터진 뒤 적 피해로 이어지는 연출, (3) 낙차 콤보를 기본 ON으로 지원하되 상단 바 토글로 끌 수 있게 함. 기존 슬릭·모던·쿨 옵시디언/백금·절제된 연출 톤 유지. |
| 튜토리얼 · 난이도 · 보드 · 대각 이동 (2026-12-31) | 시작 화면에서 **난이도(쉬움/보통/어려움)**, **보드(5행×6열 / 6행×7열)**, **튜토리얼(기믹별 연습실: 보드 7종 + 전투 4종)** 을 고른다. 당시 기본값은 **어려움 · 5×6**. v0.31.1부터 설정 키가 없으면 쉬움 · 5×6. 대각 이동은 칸 모서리·방향만 대충 맞아도 되게 완화한다. 현재 15층 데이터·밸런스 하네스는 **어려움 + 5×6** 기준을 유지한다. 쉬움은 기믹을 빼고, 보통은 1–5F 기믹 없음 · 6–10F 층마다 기믹 1종 · 11–15F 현재 다중 기믹이다. 보통 6–10F 단일 기믹 배치(`6F 잠금`, `7F 대미지 무효`, `8F 룰렛`, `9F 테이프`, `10F 근성`)는 `[PROVISIONAL]`이다. [현행] 2027-01-01부터 선택값을 브라우저에 저장한다. |
| 대각 이동 · 마우스 안정성 (2026-12-31) | **Shift 홀드 중에만 대각 이동**을 허용한다(직교는 무시). Shift를 누르지 않으면 대각은 불가능하고 상하좌우로만 이동한다. 드래그 실수를 줄이기 위해 스텝 임계값 0.4칸·역방향 히스테리시스 0.25칸·축 전환 여유 0.15칸의 우세 축 판정을 쓰고, 한 `pointermove`에서는 한 번만 이동을 판정하며 Shift/Space 전환 시 추적 캐시를 초기화한다. `README.md`에 우클릭·Shift·Space를 중심으로 한 조작법 표를 둔다. 이전 2026-12-31 결정의 '칸 모서리만 맞으면 대각' 규칙보다 이 결정이 우선한다. **[대체됨] 2026-12-31**: 세 안정화 값은 고정값이 아니라 설정 패널 슬라이더로 직접 조절한다. |
| 설정 패널 · 안정화 슬라이더 · 조작 시간 15초 (2026-12-31) | **설정 메뉴 분리**: 상단 바의 조작 관련 컨트롤을 `설정` 버튼 → 드롭다운 패널로 옮겨 화면을 정리한다. 패널에는 조작 시간, 마우스 안정화 3종(스텝 0.20–0.60, 역방향 0.00–0.50, 축 전환 0.00–0.40, 0.05칸 간격), 잡기 방식, 낙차 콤보, 소리, 기본값 초기화를 둔다. **기본 조작 시간 100% = 15초**로 하고 시뮬레이션·밸런스 기준도 15초로 통일한다(이전 8000ms·시뮬레이션 기본값 유지 결정 대체). [현행] 2027-01-01부터 선택값을 브라우저에 저장한다. |

이 밖의 세부 규칙, 수치, 유닛 효과, 화면 구성, 기술 선택은 Gemini의 제안이다. 대화는 Turn 11에서 Gemini가 다음 단계를 묻는 것으로 끝나며, 사용자가 세부 제안을 확정한 기록은 없다.

## 대체된 제안 (나중 내용이 우선)

| 주제 | 이전 내용 | 이후 내용 | 현재 기준 |
| --- | --- | --- | --- |
| 보드 크기 | Turn 2: 7×6 이상. Turn 4 스케치: 7×6 | Turn 6 디아블로스 리더 스킬: 기본 6×5를 7×6으로 확장. Turn 8 레이아웃: "6×5 (또는 7×6)". 2026-12-29 16:35 ET: **항상 6×5 유지** | **[대체됨]** 항상 6×5. 2026-12-31 `[사용자 결정]`: 시작 화면에서 **5행×6열(기본)** 또는 **6행×7열**. 디아블로스식 런 중 보드 확장은 넣지 않는다. 하네스·기존 15층 데이터는 5×6 기준. |
| Space | Turn 2: 위상 점프, 누르면 1~2칸 건너뜀, 턴당 1~2회. 스페이스바로 드롭 놓기도 언급 | Turn 3: 위상 부유, 누르고 있는 동안 떠 있고 떼면 착지하며 교환, 게이지 제한 약 3~4칸. 놓기는 좌클릭 | **Space 홀드 부유** (Gemini 제안, 이후 턴들이 전제) |
| 2×2 회전 입력 | Turn 2: 휠 또는 우클릭 | Turn 3 이후: 우클릭 | 우클릭. 휠 폐기는 명시되지 않음 |
| 스타터 / 유닛 | Turn 4: 스타터 "불 붓질, 불릿 타임, 회복 변환, 기본 딜러", 역할군 예시 유닛 | Turn 6: 16기 유닛풀 (스타터 4 + 리더 6 + 카운터 서브 6) | **16기 유닛풀** |
| 화면 좌우 배치 | Turn 2, Turn 4: 보드 왼쪽, 적 정보 오른쪽 | Turn 8 사용자 결정: 적 왼쪽, 퍼즐 오른쪽 | **적 왼쪽, 퍼즐 오른쪽** |
| 렌더러 / 에셋 | Turn 9: PixiJS v8, Spine/Rive, PixiJS AssetPack, 절차적 2D 애니메이션 | Turn 10: Blender → .glb → Three.js, 블렌더 뼈대 애니메이션, gltf-transform | **Blender → glTF/GLB → Three.js** (2026-12-29 사용자 확정) |
| 적 애니메이션 방식 | Turn 8: 파츠 분리 + 탄성 트윈의 절차적 2D | Turn 10: 블렌더 3D 모델의 뼈대 애니메이션 | 3D 쪽 (Slice 4c에서 `AnimationMixer` 4상태 구현 완료) |
| 아트 톤·재질 방향 | Turn 8~11/시트 1: 귀여운 미니어처 툰/3단 셀 셰이딩·만화풍 말풍선 | Slice 4c (2026-12-29 09:52 ET, `[사용자 결정]`): 성인 취향의 슬릭하고 모던한 아트워크/대사, 입체감 높은 보석, 하이폴리곤 적, 절제된 문구 | **새 성인/모던 방향 우선** (보드 6속성 색·실루엣 가독성 유지) |

## 충돌하거나 정해지지 않은 것

1. **개발 로드맵 (초기 이력)**: 당시 합의된 로드맵이 없었으나 2027-01-01 차기 계획은 08–10에 기록했다. Turn 11 끝의 다음 단계 후보(아트 바이블, Three.js 2.5D 프로토타입, 3구역 디오라마·보스 비주얼 컨셉)는 Gemini가 물은 것이고 사용자가 고르지 않았다.
2. **2.5D / Three.js 확정 여부**: **[해소됨 — 사용자 결정, 2026-12-29]** 프로덕션 렌더러를 **2.5D (`Blender .glb + Three.js`, WebGL2 기본)**로 확정했다.
3. **React vs Svelte**: **[해소됨 — 사용자 결정, 2026-12-29]** UI 프레임워크를 **Svelte 5 (Runes)**로 확정(Slice 4b `0.0.15`에서 도입 완료, 레거시 Vanilla DOM 제거). `React Three Fiber`는 Svelte/순수 Three.js 선택으로 사실상 제외.
4. **리더 슬롯**: Turn 5는 "맨 왼쪽 슬롯(Q 또는 왕관 슬롯)"이라고 하고, Turn 4는 유닛을 어느 키에 넣을지 자유롭게 정한다고 한다. 당시 미정이었으나 현행 SELECTABLE_SLOT(별도 지정)이다.
5. **층별 보상 공백**: **[해소됨 — 사용자 결정, 2026-12-29 16:35 ET]** 기존 `[대체됨]` 제안(2F/4F/6F/8F/11F/13F 드래프트, 나머지 미정) 대신 **1·3·6·8·11·13F 드래프트 3택, 2·4·7·9·12·14F 회복/공격력 강화 2택, 5·10F 보스 클리어 후 A/B 진화 선택**으로 확정했다(10층 마일스톤에서도 10F 보스 후 진화 선택 후 승리).
6. **보관함 한도**: 초기 제안 10~12기; 현행 null. 100층 상한은 재검토한다.
7. **유물**: Turn 5에서 낙차 콤보 예외로 "특정 리더/유물 전용"이라는 표현이 나오지만 유물 시스템은 설계되지 않았다.
8. **전술 정지(Tactical Pause)**: Turn 2에서 Gemini가 선호했지만 사용자가 A안을 골랐고 이후 언급 없음. 채택되지 않은 것으로 보는 것이 자연스럽다.
9. **데일리 타워, 스팀 출시(Tauri/Electron)**: Gemini 제안이며 사용자 요청 없음.
10. **히트스톱 길이**: Turn 8은 0.02초, Turn 9와 Turn 11은 0.03초.
11. **조작 시간**: 기본 7~8초(Turn 3), 다른 곳은 8초. 바스테트 리더 +1.5초 등 보정 포함 시 정확한 최종 기본값은 미정. 현재 임시 구현은 `[사용자 결정]` 2026-12-31에 따라 **100% = 15000ms**이고, 플레이어는 설정 패널 슬라이더로 50%–400%를 고를 수 있다(이전 `8000ms` 결정 대체).
12. **Turn 4 역할군과 16기 유닛풀의 관계**: 엔진/카운터/화력/조작 변조 역할군이 16기에도 적용되는지 명시되지 않음. Turn 4·5 예시 유닛(화염 화가, 크로노 워커 등)은 16기 목록에 없다.
13. **게임 이름**: Gemini 가제 '글라이드 스파이어'. 저장소 README 제목은 '퍼즐좋아퍼즐'.
14. **블렌더 버전**: 대화 제안은 Blender 4.x. 대화 이후 사용자가 WSL2에 설치한 것은 Blender 5.3.1(CLI 용도)이며, 이는 대화 밖 사실이다.
15. **밸런스 수치 전반**: 배수, 쿨타임, 보너스 등은 Gemini 예시이며 검증되지 않았다.
16. **Slice 1 임시 구현 규칙 (`[PROVISIONAL]`, 사용자 결정 아님)**:
    - 타이머 시작 조건: Turn 3 `[Gemini 제안]`은 첫 이동(스왑) 시작이지만, Slice 1은 `startTimerOnBoardMutation: true`로 첫 이동 전 회전·변환 시에도 타이머가 시작된다([01-concept-and-controls.md](01-concept-and-controls.md)). Slice 2a에서도 임시 상태로 유지한다.
    - 낙차 콤보는 Slice 7c(`[사용자 결정]` 2026-12-30)에서 기본 ON + 상단 바 OFF 토글로 확정했다. 낙차 OFF 시 중력 후 잔여 매칭 처리: 드롭 색을 바꾸거나 같은 턴 추가 콤보로 세지 않고, `skyfallOffGravityMatchPolicy: 'clear-without-score'`로 점수·콤보 없이 제거·재보충한다([03-pad-rules.md](03-pad-rules.md)).
17. **Slice 2a 임시 구현 규칙 (`[PROVISIONAL]`, 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-slice2-answer.md`(`[Gemini 제안]`).
    - 파티 공용 모양 규칙: `voidPierceScope: 'attribute'`(3×3 정사각형 완성 시 해당 속성 유닛 전원 무효 관통), `vertical_heal`(세로 회복 1줄 완성 시 파티 공용 고정 추가타).
    - 큰 덩어리에서의 모양 판정: `shapeOverlapMode: 'containment'`(3×3·횡강·세로 회복은 포함 판정, `two_way`/`l_shape`/`cross`는 정확 위상). `'strict'` 모드로 전환 가능.
    - `BRUSH_PAINT` 대상 칸: `brushPaintTarget: 'previous'`(스왑 시 커서가 지나간 직전 칸에 덧칠).
    - `minHealOrbsAfterRefill: 3`: 리필 시 **새로 생성되는 드롭**에 한해 회복 부족을 완화하며, 기존 생존 드롭의 색은 변경하지 않는다.
18. **Slice 2b-1 임시 구현 규칙 (`[PROVISIONAL]`, 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-slice2b-answer.md`(`[Gemini 제안]`). 테이프·고압 전선·적 지연/방해정지 스킬·리더 스킬·덱 스왑·층 진행은 Slice 2b-2 이후로 제외했다.
    - 2계층 방해 모델: 드롭 부착(`Orb.lockHp`, `Orb.blindTurns` — 스왑·회전·중력 이동을 따라감)과 셀 고정(`BoardHazards.poisonByCell`/`cloudByCell` — 좌표 고정, 구름 아래 독 공존 가능).
    - 잠금(`lockMaxHp: 2`): 이동·스왑·매칭은 허용하고 색 변환(`R`, `BRUSH_PAINT`)만 거부한다. 우클릭 2×2 회전은 정상 실행되며 영역 내 잠긴 드롭 `lockHp`를 1 차감, L자 1개 이상 시 보드 전체 잠금을 해제한다.
    - 초암흑(`crossDarkCleanseTurns: 3`): 십자 1개당 보드 전체 `blindTurns`를 차감(하한 0)하며 턴 종료 시 1씩 감소한다.
    - 구름(`cloudPeekRadius: 1`): 체비쇼프 거리 1(커서 주변 3×3)만 반투명 투시하며 이동·회전·매칭은 정상 동작한다.
    - 독(`poisonStepDamage: 1`, `poisonLethal: false`, `brushCleansesEnteredPoison: true`): 일반 이동 진입 시 피해(임시 비치사: 최소 HP 1), Space 홀드 부유 통과 시 피해 0, 독 위 착지 시 1회 피해, 붓질로 덧칠한 칸 및(임시 기본값상) 붓질 중 진입한 독 칸은 정화한다.
    - 낙차 OFF 잔여 매칭 제거 시 `cellHazards` 좌표는 유지하고, 리필 드롭은 `lockHp: 0, blindTurns: 0`으로 생성하며, 생존 드롭의 `lockHp`/`blindTurns`는 유지한다.
    - 예고(`telegraphedHazards`): `turnsUntilApply === 1`인 미리보기를 점선 외곽선과 아이콘으로 활성 방해와 구분해 표시하고, 다음 `ENEMY_ACTING` 완료 시 실체화한다(기존 방해 턴 차감 후 신규 적용).
19. **Slice 2b-2 임시 구현 규칙 (`[PROVISIONAL]`, 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-slice2b-answer.md`(`[Gemini 제안]`). 리더 스킬·헤드리스 밸런스 하네스(2c)·덱 교체·층 진행(Slice 3)은 제외했다.
    - 3계층 방해 모델 완성: 드롭 부착(`lockHp`, `blindTurns`), 셀 고정(`poisonByCell`, `cloudByCell`, `tapeByCell`), 경계 고정(`wireByEdge`, 행→열 정렬 `edgeKey`).
    - 테이프(`TAPE`): 잡기·일반 진입·포함 2×2 회전 거부(`ACTION_BLOCKED`). Space 홀드 부유 통과 허용, 테이프 위 Space 해제·게이지 소진·릴리즈·시간 종료 시 `lastValidHoverCell`로 복귀하며 전체 `Orb.id` 집합 보존(`hoverAnchor` 복귀 시 교환 없이 2b-1 독 착지 규칙 유지).
    - 고압 전선(`WIRE`): 일반 직교 이동 시 이동 허용 + `wireTimePenaltyMs: 1500` 차감(`WIRE_ZAPPED`, 0 이하 시 즉시 `RESOLVING`). 부유 통과 무감전. Shift 대각선은 2×2 내부 수직/수평 전선 벽 및 진출/진입 L자 코너 차단 시 감전, 단일 끝점 스침 통과. 우클릭 회전은 `wireRotationPolicy: 'allow'` 임시 기본값(`'zap' | 'block'` 지원).
    - 적 지연(`ENEMY_DELAY`): 적 공격 카운터와 보드 예고 카운트다운·실체화·신규 예고를 모두 정지.
    - 방해정지(`HAZARD_PAUSE`): 적 공격은 진행하되 보드 방해 실체화와 신규 예고만 정지.
    - 테스트 스킬 노출: 기존 4슬롯 기본 파티를 유지하고 상단 테스트 바의 파티 프리셋 전환(`기본` / `지연+방해정지`)으로 체험.
    - 여전히 임시값으로 유지되는 2b-1 결정 후보: **잠긴 드롭 이동 가능(색 변환만 차단)**, **독 비치사(`poisonLethal: false`)**.
20. **Slice 2a에서 남은 미해결 항목의 Slice 2c-1 격리 상태 (`[PROVISIONAL]` / `[Gemini 제안]`, 최종 사용자 결정 아님)**:
    - **1턴 방어막 수명 정책**: Slice 2c-1에서 `shieldExpiryPolicy` (`'until_enemy_attack' | 'per_turn'`)로 격리했다. 임시 기본값은 `'until_enemy_attack'`(남은 턴이 1인 방어막은 적이 실제로 공격할 때 차감, 다턴 방어막은 기존대로 턴 차감)이며 `'per_turn'`은 기존 동작 선택지로 유지한다.
    - **`IDLE`에서 `R` 스킬(`CONVERT_AND_SHIELD`) 사용 시 타이머 미시작**: 현행 동작을 바꾸지 않고 `idleSkillStartsTimer: false` 플래그로만 명시했다.
21. **Slice 2c-1 임시 구현 규칙 (`[PROVISIONAL]` / `[Gemini 제안]`, 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-slice2c-answer.md`(`[Gemini 제안]`). 층 등반·덱 스왑·3중 택1·React/Svelte·3D 렌더러는 제외했다.
    - 리더 슬롯 정책(`leaderPolicy`): 리더 슬롯 위치는 여전히 **`[미정]`**이며, 임시 기본값은 `{ kind: 'SELECTABLE_SLOT' }`, 초기 슬롯 `0`이다. `SELECT_LEADER_SLOT`은 `IDLE` 페이즈에서만 허용한다.
    - 임시 리더 아키타입 4종(`PROVISIONAL_LEADERS`): 다속성(`Q`), 콤보(`W`, `+1500ms`), 모양(`E`, 가로 1줄/3×3 시 `+2C`), 회복 십자(`R`). 모든 임시 리더는 `full` 아래 완충 `floor` 티어를 둔다.
    - 배수·가산 콤보·경감 계약: 리더 배수는 속성과 무관하게 파티 전체에 적용하고 리더 주속성 일치 유닛에만 `leaderMatchingAttrBonusRate`(임시 `+20%`)를 추가한다. `bonusCombos`는 대미지 콤보 배수·카드 카운트업·`COMBO_ABSORB` 판정에 공통 적용한다. 리더 경감과 기존 방어막의 합산은 `shieldStackMode`(임시 기본값 `'multiplicative'`, 선택지 `'max'`)로 격리한다.
22. **Slice 2c-2 임시 밸런스 하네스 및 발견된 미달 항목 (`[PROVISIONAL]` / `[Gemini 제안]`, 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-slice2c-answer.md` Slice 2c-2(`[Gemini 제안]`). 자동 퍼즐 탐색 AI(MCTS/빔서치)·최종 층/유닛 수치 확정·층 등반·덱 스왑은 제외했다.
    - 임시 통과 기준(`balanceThresholds`): `maxTurns: 15`, `maxTtkSpreadRatio: 2.0`, `maxDpsSpreadRatio: 2.5`, `minFloorMultiplier: 1.8`, 소프트락 `0건`, 2턴 내 즉사 `0건`, `FLOOR` 1.0x 추락률 `0%`, 단일 리더 독주 경고 `0건`.
    - `seed 4242` 실제 실행 결과(`360` 시나리오 = 활성 리더 `288` + `NONE` 기준선 `72`): **FAIL** (게임 수치는 수정하지 않고 그대로 보고함).
      - `damage_void`(영구 무효 `450`): `weak` 파티 `BASELINE`에서 `4건` 소프트락(순피해 0 루프 15턴). `FLOOR`에서도 `control`/`weak`의 `L0/L1/L3`(`×2.2`)는 450을 넘어 전량 무효화되는 반면 `L2`(`×1.0` 추락)는 450 미만으로 4~5턴에 격파하는 역전 현상 발생.
      - `도형 파쇄`(`leader-shape`): 3개 매칭만 나오는 `FLOOR`에서 `minClusterSize: 4` 미달로 `119/400턴(29.8%)`이 `×1.0`으로 추락.
      - `absorb_resolve`: `BYPASS_ABSORB`가 없는 `weak` 파티는 4턴(`SKILLED`) vs 기본/제어 파티 1턴으로 **TTK/DPS 격차 4.00x**(다른 7개 적은 대부분 1턴 격파).
      - `2턴 내 즉사`: `0건`, `단일 리더 독주 경고`: `0건`.
    - 기존 임시 미정값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)은 변경하지 않고 유지한다.
23. **Slice 2d 임시 구현 규칙 및 하네스 복구 결과 (`[PROVISIONAL]` / `[Gemini 제안]`, 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-next-after-2c-answer.md`(`[Gemini 제안]`). Slice 3(층 등반·덱 스왑·3중 택1)·UI 프레임워크 도입은 제외했다.
    - 하네스 복구: 매 턴 고정 보드 템플릿 덮어쓰기를 제거하고 시드 초기 보드·중력·리필을 유지한 경량 결정론적 정책(`src/sim/policy.ts`)으로 교체했다. `minDPS === 0`일 때 `summary.maxDpsSpreadRatio`에 `Infinity`를 유지하고 `infiniteDpsGroupCount`를 `softLockCount`와 분리해 표시한다.
    - 전투 임시 보정 3종:
      - 도형 리더(`leader-shape`) `floor`: `ANY_OF`(`4개+ 연결` OR `4콤보 이상`)으로 확장.
      - 대미지 무효(`damage_void`): 영구(`remainingTurns: null`) → **유한 턴(`remainingTurns: 3`, `threshold: 450` 유지)** 방식을 `[PROVISIONAL]`로 선택(관통·딜 조절·유한 턴 만료 3중 탈출).
      - 흡수+근성(`absorb_resolve`): `ATTRIBUTE_ABSORB` 지속을 `3T` → **`2T`** 로 완화.
    - 통과 기준(`balanceThresholds`)은 완화하지 않았다. `seed 4242` 실제 실행 결과: **FAIL** (소프트락 `0건`, 무한대 DPS 그룹 `0개`, 시간초과 `0건`, 패배 `0건`, 전선감전 `680회`, 테이프차단 `53회`, 독피격 `2915회`, `damage_void` 전원 `12/12` 클리어, `absorb_resolve` `BASELINE 1.50x / SKILLED 2.00x`; 단 실제 시드 보드 편차로 `FLOOR` 1.0x 추락 `103/296턴(34.8%)`, 최대 TTK/DPS 격차 `6.00x / 6.00x` 미달).
    - 기존 임시 미정값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)은 변경하지 않고 유지한다.
24. **Slice 2e 측정 센서 수리 및 규칙 경계 점검 결과 (`[PROVISIONAL]` / `[Gemini 제안]`, 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-next-after-2d-answer.md`(`[Gemini 제안]`). Slice 2f·무거운 퍼즐 AI(MCTS/빔서치)·Slice 3 층 등반·덱 스왑·UI 프레임워크 도입은 제외했다.
    - 정책 수리 및 모듈 분해: `src/sim/policy.ts`(1069줄)를 `board-scan.ts`, `route-builder.ts`, `profiles.ts`, 얇은 `policy.ts`(98줄)로 분리했다. 가중치 BFS(`0` 일반 / `1` 독 / `10` 전선, `TAPE` 회피), 전선 횡단 시 `hoverGauge >= 1` 1칸 `phaseHover` 통과, `FLOOR` 방해 없는 보드 3~5콤보 안정 수행, `SKILLED` 모양/일반 콤보 폴백 비교를 적용했다.
    - 다중 고정 시드 측정(`aggregate.ts` 분리): `[1001, 2025, 4242, 7777, 9999]` 조합별 평균 TTK/DPS로 격차를 계산하고 단일 시드 최악값 진단과 `SKILLED` 감전 vs `FLOOR` 피격 분리를 출력한다. 통과 기준(`maxTurns 15`, `TTK 2.0x`, `DPS 2.5x`, `저점 1.8x`)은 완화하지 않았다.
    - 규칙 경계 2건:
      - `leader-combo`, `leader-shape`의 `floor` 조건을 `3콤보 이상`으로 맞춰 다속성 3색·회복 3개 진입선과 대칭화했다(`[PROVISIONAL]`).
      - `tape_wire` 배치와 감전 패널티(`1500ms`)는 **브라우저에서 직접 확인하지 못했으므로 변경하지 않았다** (2턴 이후 세로 `wire`+`tape` 벽이 6×5 보드를 좌/우로 양단 분할함만 진단 기록).
    - 임시 적 HP 조정(`[PROVISIONAL]`): 기존 `1800~3000`에서 `BASELINE` 57%·`SKILLED` 64%가 1턴 킬로 끝나 측정이 왜곡되므로, 3~5턴 전투 기준 임시 `maxHp`만 조정(`8000~14000`).
    - 5시드(1800 시나리오) 실행 결과: **FAIL** (소프트락 `0건`, 무한대 DPS 그룹 `0개`, 즉사/패배/시간초과 `0건`, 독주 경고 `0건`, 전 시드 `SKILLED ≥ BASELINE` DPS `YES`, `SKILLED` 부유 잔여 감전 `0회`, `FLOOR` 1.0x 추락 `7.3%`, `damage_void` 기준 내 진입; 단 `absorb_resolve` `4.30x/4.26x`, `basic` `weak` 기본 스탯 격차, `tape_wire`/`combo_hazards` 보드 분할로 최대 평균 TTK/DPS `4.30x / 4.26x`, 단일 최악 `7.00x`).
    - 기존 임시 미정값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)은 변경하지 않고 유지한다.
25. **Slice 3a 임시 구현 규칙 및 준비 정리 결과 (`[PROVISIONAL]` / `[Gemini 제안]`, 최종 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-next-after-2e-answer.md`(`[Gemini 제안]`). Slice 2f·Slice 3b(3중 택1 드래프트·런 하네스)·무거운 퍼즐 AI(MCTS/빔서치)·UI 프레임워크(React/Svelte)는 제외했다.
    - **준비 정리 1 — `tape_wire` / `absorb_resolve` 브라우저 손맛 점검 결과 (자동화 브라우저 조작 기준, 사람의 직접 플레이 아님)**:
      - 취약 시나리오 로더로 `tape_wire`(seed 4242, weak, L2)와 `absorb_resolve`를 다수 판 점검.
      - 부유 없이 전선 횡단 시 `-1.5s`가 표시되며 남은 시간이 약 `8s → 6.4s`로 감소. `Space` 부유로 동일 전선을 넘으면 감전이 없고 1칸 이동 후 게이지가 `3/4`로 표시됨(부유 게이지 4칸으로 전선 통과 시 숨통이 트임).
      - 짧은 사람식 경로(5~7수, 입력 약 `1.5~1.9s`)에서 턴마다 남은 시간이 5초대였고, 1회 감전 뒤에도 약 `5.3s`가 남아 회복 불가능하지 않음.
      - 따라서 명백히 불합리하지 않다고 판단하여 `src/config/provisional.ts`의 전선 수·배치·`wireTimePenaltyMs(1500ms)`는 변경하지 않았다.
      - `absorb_resolve + weak` 파티는 흡수 때문에 턴당 피해가 작았으며(한 턴 HP 변화 없음 사례), 이는 수치를 바꾸는 대신 **덱 스왑으로 풀 격차**로 분류했다.
    - **준비 정리 2 — `sim:balance` 하드 게이트 vs 진단 경고 계층 분리(통과 기준 완화 아님)**:
      - 기존 수치 기준(`TTK ≤ 2.0x`, `DPS ≤ 2.5x`, `저점 ≥ 1.8x`, `FLOOR 1.0x 추락 0%`)은 삭제하지 않고 **진단 경고(Diagnostic)** 로 계속 출력한다. 현재도 4건 미달 사실을 그대로 출력하며, 기존 수치 밸런스가 통과했다고 기록하지 않는다.
      - 하드 게이트(Exit Code): 소프트락 `0건`, 2턴 내 즉사 `0건`, 전 시드 `SKILLED ≥ BASELINE ≥ FLOOR`(평균 DPS), `FLOOR` 3콤보 이상(`baseCombos >= 3`) 턴의 1.0x 추락률 `≤ maxFloor3PlusCollapseRate`.
      - **`maxFloor3PlusCollapseRate: 0.03` (3.0%) `[PROVISIONAL]` 근거 및 수치 정정**: 조언자 문서의 `12/2491턴(0.48%)`은 `0~2`콤보 전체 턴 수(`182`)를 1.0x 추락 턴 수(`149`)로 혼동해 뺀 추정치였다. `d87836d`(5시드 1800 시나리오) 실측값은 **`45/2491턴(1.81%)`**(`leader-combo` `0건`, `leader-shape` `0건`, `leader-heal-cross` `37건` 회복 미매칭, `leader-multicolor` `8건` 2색 3콤보)이다. 사후 맞춤이 아니라 단일 리더 `floor` 회귀(예: Slice 2c-2 `shape` 추락만으로 전체 약 `7.5%`)를 즉시 포착할 수 있도록 임시 상한 `0.03`(3.0%)을 두었다. (1.0% 상한으로 두면 현재 `heal-cross` 37건 때문에 실패하며, 회복 미매칭 완화 여부는 3a 플레이테스트 후 검토 가능.)
    - **Slice 3a 임시 런 설정 (`src/config/provisional.ts`)**:
      - 5층 미니 타워(`provisionalFloors`): 1F 기본(`5000`) → 2F 잠금+초암흑(`6500`) → 3F 콤보+방해 중간보스(`combo_hazards` + `COMBO_ABSORB(4, 3T)`, `8500`) → 4F 테이프+전선(`10000`) → 5F 흡수+근성 보스(`12000`). 기존 `PROVISIONAL_ENEMY_PRESETS`는 미변경.
      - 시작 로스터 6기(`PROVISIONAL_RUN_CONFIG`): 기존 `default` 4기 출전 + 기존 `control` 추가 2기(`시간 봉인사`, `결계 수호자`) 보관함. 출전 `4칸`, `maxBenchSize: null`.
      - 리더 슬롯: 기존 `SELECTABLE_SLOT` 유지(정찰 화면 왕관 클릭 변경 가능).
      - 층 간 HP 이월 + 층 클리어 시 `interFloorHealRatio: 0.25`(최대 HP 초과 금지).
      - `benchRestPrecharge: true`: 기존 전투 도메인을 수정하지 않고 런 계층 `unitCooldowns` + `restedUnitIds`로 구현. 직전 층 전투 중 보관함에 있던 유닛은 다음 층 첫 턴 쿨타임 `0`으로 시작, 직전 층 출전 유닛은 남은 쿨타임을 이월.
      - UI: Vanilla DOM 유지(`src/ports/overlay.ts` + `src/adapters/dom/runOverlay.ts`), 전투 중 오버레이 숨김(리렌더 0회), 상단 `런 모드` / `샌드박스` 전환으로 기존 샌드박스 및 취약 시나리오 로더 보존.
    - 기존 임시 미정값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)은 변경하지 않고 유지한다.
26. **Slice 3b-1 임시 구현 규칙 (`[PROVISIONAL]` / `[Gemini 제안]`, 최종 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-next-after-3a-answer.md`(`[Gemini 제안]`). Slice 3b-2(`npm run sim:run`, 브라우저 층 로더)·시각 애셋 시트·React/Svelte 도입·`src/sim` 퍼즐 AI 변경은 제외했다.
    - **보상 페이즈 전이**: 기존 `FLOOR_CLEAR`를 `DRAFT_REWARD` / `BONUS_REWARD`로 대체. 5층 배치(`FloorDef.reward`): `1F(draft_3) → 2F(bonus_choice) → 3F(draft_3) → 4F(bonus_choice) → 5F(none → RUN_VICTORY)`. 층 클리어 자동 회복(최대 HP 25%)·벤치 휴식 선충전·HP 이월은 유지하며 보상과 분리.
    - **비드래프트 2택 보상(`provisionalBonusPool`)**: `HEAL_RATIO(0.4, maxPlayerHp 상한)` vs `RUN_ATK_BOOST(0.15, 런 동안 누적 · RESTART_RUN 시 초기화)`. 전투 리듀서(`src/domain/reducer.ts`, `skills.ts` 등) 무수정 — `runModifiers`는 `run-battle-bridge.ts`에서 전투 시작 스탯/설정 구성 시 주입.
    - **시작 로스터 & 10기 유닛풀**: 출전 4기 + 보관함 0기(`startingBenchIds: []` 설정 가능). 기존 6기(`proto-time-stopper`, `proto-ward-keeper` 포함) + 기존 스킬 프리미티브/리더 조합 신규 4기(`proto-tide-aegis`, `proto-moss-scribe`, `proto-dawn-chime`, `proto-void-lancer`). 기존 샌드박스 파티 프리셋·취약 시나리오 로더·`sim:balance` 대상 파티 미변경.
    - **드래프트 규칙**: 보유 유닛 제외, 시드·층 파생 결정론적 추출, 후보 중복 없음, `offense_engine`/`counter_survival` 역할 태그 균형 혼합(`[PROVISIONAL]`), `allowDraftSkip: false`, 미제시 ID 거부, `maxBenchSize: null`.
    - **모듈 분해**: `src/domain/run/`(`run-types`, `run-draft`, `run-rewards`, `run-battle-bridge`, `run-reducer` — DOM import 0건), `src/adapters/dom/`(`overlay-shell`, `overlay-shared`, `scout-view`, `draft-view`, `reward-view` — Vanilla DOM 유지).
    - **개발 전용 검증 훅**: `src/dev/runDebugHook.ts`는 `import.meta.env.DEV && ?debug=1`일 때만 동적 로드되며 프로덕션 번들·일반 플레이에 노출되지 않음. 전투 규칙이나 적 HP 변경 없이 기존 `src/sim/policy.ts` 의도를 실제 `dispatchRun → reduceRun → reduce` 경로로 실행해 5층 `RUN_VICTORY` 및 `RUN_DEFEAT` 화면을 검증.
    - 기존 임시 미정값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)은 변경하지 않고 유지한다.
27. **Slice 3b-2 임시 구현 규칙 및 `sim:run` 실측 발견 (`[PROVISIONAL]` / `[Gemini 제안]`, 최종 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-next-after-3b1-answer.md`(`[Gemini 제안]`). Slice 4(비주얼 스파이크·React/Svelte·렌더러 교체)·시각 애셋 시트는 제외했다.
    - 전투 도메인(`src/domain/`), 런 도메인(`src/domain/run/`), 기존 전투 봇(`src/sim/policy.ts`, `profiles.ts`, `runner.ts` 등), `sim:balance` 수치 기준은 수정하지 않았다.
    - **런 단위 헤드리스 시뮬레이션(`npm run sim:run`, 5시드 × 4런 정책 × `BASELINE`/`SKILLED` = 40런)**:
      - 비교 기준: `cleared-runs-only` (패배는 게이트 2·5에서 별도 집계; 이번 40런은 전원 클리어 40/40).
      - 하드 게이트: 소프트락 `0건`(PASS), `WORST_DRAFT_NO_COUNTER × SKILLED` 5F `100%`(PASS), PvZ 덱 스왑 보상 단조성 **FAIL**(`SCOUT 14.4T <= NO_SWAP 12.1T & WORST 17.8T`), 실력 단조성(PASS), 1F~2F 즉사 `0건`(PASS).
      - **Gate 3 미달 및 죽은 유닛 원인(실측)**: `leader-multicolor`(`proto-fire-painter`, 시작 슬롯 0)는 `full` 발동률 **71.3%**·평균 배수 **`×3.22`**(3798 DPS)인 반면, `leader-combo`는 **5.0%**·**`×2.12`**(2537 DPS), `leader-heal-cross`는 **3.0%**·**`×2.02`**(2276 DPS)였다. `SCOUT_COUNTER_SWAP`이 기믹 정합성 휴리스틱으로 `proto-fire-painter`를 교체/리더 해제해 턴 수가 증가했고, `proto-ward-keeper`/`proto-time-stopper`/`proto-void-lancer` 선호로 신규 3기(`proto-tide-aegis`, `proto-moss-scribe`, `proto-dawn-chime`)가 5시드 내 미영입·미출전으로 검출되었다.
      - 추후 Gate B / Slice 5 밸런스 패스에서 리더 아키타입 발동률 대칭화 및 신규 3기 역할 차별화 검토 필요(`[미정]`).
    - **브라우저 취약 런 로더 (Vanilla DOM)**: 상단 런 모드 바에 `취약 런 로드…` 드롭다운(`PROVISIONAL_WEAK_RUN_BOOKMARKS`)을 추가. Slice 7a 이후 기본 화면에서는 숨기고 `?debug=1`에서만 보인다. 상태 복원은 JSON 강제 주입 대신 `replayBookmarkToScout()` 결정론적 의도 리플레이로 처리.
28. **Slice 3c 임시 구현 규칙 및 `sim:run` / `sim:balance` 실측 결과 (`[PROVISIONAL]` / `[Gemini 제안]`, 최종 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-next-after-3b2-answer.md`(`[Gemini 제안]`). Slice 3d·Slice 4(비주얼 스파이크·React/Svelte·렌더러 교체)·시각 애셋 시트는 제외했다.
    - 전투 도메인(`src/domain/`), 런 도메인(`src/domain/run/`), 기존 전투 봇(`src/sim/policy.ts`, `profiles.ts`, `runner.ts` 등), `sim:run`·`sim:balance` 하드 게이트/진단 기준은 일절 수정하지 않았다.
    - **`SCOUT_COUNTER_SWAP` 리더/카운터 서브 스왑 분리**: `src/sim/run/run-scout-eval.ts`로 리더 평가(기대 배수·3콤보 저점 안정성·속성 시너지·기본 ATK, 카운터 스킬 미반영)와 서브 평가(속성 상성·기믹 카운터·HP 비율 기반 방어 가중치)를 분리하고 리더 슬롯을 보호했다.
    - **10기 유닛풀 리더 저점·역할 정비**: `multicolor`·`healCross`에 `3콤+ ×1.8` fallback `floor` 티어를 추가하고, `proto-tide-aegis`(`water/wood`, 유일한 2T 방어막 `회복5+경감45% 2T`, `cd=4`), `proto-moss-scribe`(목 붓질 6s), `proto-dawn-chime`(`light/wood` + 감속 0.45배 +2.5s)를 기존 전투 프리미티브로 조정했다.
    - **실측 결과 (기준 미완화)**:
      - `npm run sim:run`(기본 5시드 40런): **EXIT 0**, 하드 게이트 5종 전부 PASS (`SCOUT 10.8T <= NO_SWAP 12.1T & WORST 17T`, `3콤+ 1.0x` `0/470턴 (0%)`, 죽은 유닛 **`0기`** — 10기 전원 영입·출전). 독립 25시드 교차 검증 2종에서도 10기 전원 영입·출전을 확인했다.
      - `npm run sim:balance`: **EXIT 0**(`FLOOR 3콤+ 1.0x` `1.80% → 0.00%`, 전체 `1.0x` `7.3% → 5.6%`). 기존 수치 기준 진단 경고 4건 미달은 그대로 유지(수치 밸런스 통과 아님).
    - **정찰 화면(SCOUT) 가독성 보강**: `src/adapters/dom/scout-view.ts`가 `getFloorCounterMatches()`를 재사용해 리더 효과와 서브 카운터 매칭 배지를 구분 표시(`1280×720` 스크롤 무잘림 확인).
    - 기존 임시 미정값(`leaderPolicy: SELECTABLE_SLOT`, `shieldExpiryPolicy: until_enemy_attack`, `idleSkillStartsTimer: false`)은 변경하지 않고 유지한다.
29. **Slice 3d 임시 구현 규칙 및 `sim:run` / `sim:balance` 실측 결과 (`[PROVISIONAL]` / `[Gemini 제안]`, 최종 사용자 결정 아님)**:
    - 출처: `docs/advisor/gemini-next-after-3c-answer.md` 2절(`[Gemini 제안]`). Slice 4(비주얼 스파이크·UI 프레임워크·렌더러 교체)·15층/유닛풀 확장·유물 추가·시각 애셋/이미지 생성은 제외했다.
    - 전투 코어(`src/domain/*.ts`), 기존 전투 봇(`src/sim/policy.ts`, `profiles.ts`, `runner.ts` 등), `sim:run`·`sim:balance` 하드 게이트/진단 기준은 일절 수정하지 않았다. `src/adapters/dom/overlay.ts`는 버전 배지 1줄(`Slice 3c → Slice 3d`)만 수정했다.
    - **진화 분기 구조**: `src/domain/run/run-evolution.ts` 순수 데이터 패치(`resolveEvolvedUnit`, 원본 불변), 4F 임시 보상 `evolve_choice`(1줄 원복 가능, 미진화 유닛 없음 시 `BONUS_REWARD` 폴백), 10기 × A/B 20종 카탈로그(`provisionalUnitEvolutions`, 전원 3콤+ 표준 입력 4종 `≥ ×1.8`), `RESTART_RUN` 시 `evolvedUnits` 초기화, 5F 북마크 리플레이 `evolvedUnits` 복원.
    - **실측 결과 (기준 미완화)**:
      - `npm run sim:run`(기본 5시드 40런): **EXIT 0**, 하드 게이트 5종 전부 PASS (`SCOUT 10.8T <= NO_SWAP 12T & WORST 16.8T`, `3콤+ 1.0x` `0/467턴 (0%)`, 죽은 유닛 `0기`). `SCOUT_COUNTER_SWAP`은 전 시드에서 `proto-fire-painter:B`(목 부속성·목 붓질·도형 리더 피벗)를 선택해 5F 보스에 대응했다.
      - `npm run sim:balance`: **EXIT 0** (`FLOOR 3콤+ 1.0x` `0/2476턴 (0.00%)`, 전체 `1.0x` `149/2656턴 (5.6%)`). 기존 수치 기준 진단 경고 4건 미달 유지(수치 밸런스 통과 아님).
    - **UI/미정 유지**: `src/adapters/dom/evolve-view.ts` (Vanilla DOM, 185줄) + 5F `SCOUT` 진화 배지(`진화 A`/`진화 B`) 추가. 진화 횟수·재진화 허용 여부·UI 프레임워크·렌더러는 여전히 `[미정]`으로 유지한다.

30. **Slice 4b 구현 기록 (`0.0.15`, `[사용자 결정]` UI=Svelte + `[Gemini 제안]` 3절 이식 순서)**:
    - 출처: `docs/advisor/gemini-next-after-3d-answer.md` 3절(`[Gemini 제안]`). Slice 4c(적 4상태 애니메이션·포스트 프로세싱·홀로그램 틸트·Canvas 2D 제거)·15층/유닛풀 확장·유물 추가·`provisional.ts` 분할은 제외했다.
    - `svelte` `5.63.0` + `@sveltejs/vite-plugin-svelte` `7.4.0` 도입, `OverlayUiPort`를 `src/adapters/svelte/`로 재구현하고 레거시 `src/adapters/dom/` 7파일 삭제. `src/main.ts`를 `SvelteOverlay` 단일 경로로 정리.
    - `StageRendererPort`에 선택적 `getEnemySpeechAnchor?(): ScreenPoint`만 추가(3D 적 머리 좌표 2D 투영, 리사이즈·상태 전이·말풍선 이벤트 시점에만 갱신).
    - `EVOLVE_REWARD` 상단 층 진행 바 버그(`4F ● → 4F ✓`) 수정.
    - `docs/reference/sheet2-ui-kit.png`(100644) 아카이브 및 말풍선 3톤 SVG(일반/폭발/땀방울)·진화 A/B 정적 카드 테두리 반영.
    - 성능 불변식: `MOVING` 진입 프레임(리더 왕관 비활성화) 이후 **3.5초 질주 구간 DOM MutationObserver 실측 0건**.
    - `src/domain/`, `src/domain/run/`, `src/config/provisional.ts`, 기존 `src/sim` 및 게이트 판정 코드는 0줄 수정. `?renderer=2d` 비교 경로 유지.

31. **Slice 4c 구현 기록 (`0.0.16`, `[사용자 결정]` 2026-12-29 09:52 ET 성인/슬릭/모던 방향 + `[Gemini 제안]` 12절 2.5D 완성 기준선)**:
    - 출처: `docs/advisor/gemini-next-after-3d-answer.md` 12절(`[Gemini 제안]`) 및 사용자 결정(2026-12-29 09:52 ET). Gate C(층수·유닛 수·유물 등) 확정 및 Slice 5 콘텐츠 확장은 제외.
    - **임시 Canvas 2D 렌더러 제거**: `src/adapters/canvas2d/` 삭제, `?renderer=2d` 분기 제거, WebGL2 미지원 시 최소 안내 처리.
    - **고입체 보석 & 하이폴리곤 적 3종**: `tools/blender/build_gems.py` 다층 크라운+파빌리온 3D 보석 커팅(6속성 실루엣 유지) + Three.js `MeshPhysicalMaterial`(clearcoat·`RoomEnvironment` PMREM 반사·`ACESFilmicToneMapping`). `tools/blender/common/hi_poly.py` + `enemies/{golem_stone,gear_hazard,boss_colossus}.py` 하이폴리곤 곡면·정밀 톱니·관절·뿔·할버드 리모델링 및 4상태 NLA 클립(`Idle`/`Telegraph`/`Hit`/`Defeat`)·`speech_anchor`·얇은 Inverse Hull 외곽선. `bmesh.ops.create_uvsphere` 비결정성을 수학적 UV 구체 생성으로 교체해 18개 GLB 2회 빌드 SHA-256 100% 일치 확인.
    - **피격 플래시 버그 수정**: 기존 이진 `0xffffff` 고강도 emissive(형태 소실)를 `enemyView.ts` + `materials.ts` Fresnel 림 강조/미세 틴트(`uHitTint`)로 교체해 피격 시에도 음영·베벨·실루엣이 선명하게 유지되도록 수정.
    - **텍스트 & 말풍선 슬릭/모던화**: `formatters.ts` 적 대사, `boardBanner.ts`/`effectEvents.ts`/`ResultView.svelte` 느낌표 제거, `src/config/provisional.ts` 표시 문자열(예: `견습 화염병 A/B` → `화력 보조 A/B`, `불꽃 화가` → `열선 설계사`, 적 프리셋명 등; 수치/ID/밸런스 무수정), `SpeechBubble.svelte` 4종 다크 글래스/전술 콜아웃 디자인 개편. Malgun Gothic 미지원 `♛` 글리프를 `★`/`◆`로 교체.
    - **Web Audio 모듈 분할**: `webAudioAdapter.ts`(525줄) → `webAudioAdapter.ts`(41줄) + `webAudioCues.ts`(187줄) + `webAudioGraph.ts`(163줄).
    - `src/domain/`, `src/domain/run/`, 기존 `src/sim` 및 게이트 판정 코드 0줄 수정. `MOVING` 중 Svelte/DOM 갱신 0건 유지.

32. **Slice 5a 구현 기록 (`0.0.18`, `[사용자 결정]` 2026-12-29 16:35 ET)**:
    - **설정 모듈 분할**: `src/config/provisional.ts`(2,135줄)를 역할별 작은 모듈(`types`, `leaders`, `parties`, `balance`, `enemies-core`/`enemies-hazards-a`/`enemies-hazards-b`/`enemies`, `rules`, `units`, `evolutions-*`/`evolutions`, `floors`, `bookmarks`, `index` — 파일당 최대 232줄)로 분할하고 `provisional.ts`는 re-export 배럴로 유지(분할만으로 값/동작 변경 0건).
    - **10층 런 & 5F/10F 보스 후 진화**: 1구역(1~5F) + 2구역(6~10F). 보상 배치 `1/3/6/8F draft_3`, `2/4/7/9F bonus_choice`(기존 4F `evolve_choice` 이동), `5F/10F 보스 evolve_choice`. `resolveFloorVictory`와 `handlePickEvolution`을 수정해 **마지막 층에 `evolve_choice`가 있으면 진화 선택을 거쳐 `RUN_VICTORY`로 종료**하며, 진화 가능한 유닛이 없어 폴백할 때도 마지막 층에서는 `BONUS_REWARD` 대신 즉시 `RUN_VICTORY`로 끝난다.
    - **파생 셀렉터 & 보스 2층 전 예고**: `src/domain/run/run-battle-bridge.ts`에 `getZoneIndex`와 `getUpcomingBossPreview` 추가(`src/domain/` 비-run 파일 0줄 수정). `3F/4F` 정찰·보상 화면에 5F 보스, `8F/9F`에 10F 보스 기믹·방해 요약을 표시하고, 보스 층 자체 정찰에서는 기존 보스 정보를 유지한다.
    - **6~10F 임시 적**: 기존 전투/보드 기믹 복합 패턴과 기존 3D 모델(적 3종) 임시 매핑(`10F` `과부하 거상 (암)` → `enemy_boss_colossus`). 신규 3D 모델·2구역 비주얼 테마·룰렛·신규 유닛(5b/5c)은 제외.
    - **UI**: `TopBar.svelte` 10층 진행 바(`Z1` / `Z2` 구역 구분), `EvolveView.svelte` 최종 층 진화 안내 문구.
    - **시뮬레이션 결과 (기준 미완화, 10층 밸런스 튜닝은 Slice 5d 범위)**:
      - `pnpm run sim:run`(5시드 40런): **EXIT 0**, 하드 게이트 5종 PASS (`40/40` 클리어, `SCOUT 31.3T <= NO_SWAP 31.3T & WORST 44.4T`, `3콤+ 1.0x 0/1247턴`). 단 진단 경고 2건 유지: `전체 1.0x 128/1386턴 (9.2%)`, 죽은 유닛 2기(`proto-ward-keeper`, `proto-moss-scribe` — 2구역 `damage_void` 비중 영향, 5d에서 다룸).
      - `pnpm run sim:balance`: **EXIT 0**, 하드 게이트 PASS, 기존 수치 기준 진단 경고 4건 미달 유지(밸런스 통과 아님).

33. **Slice 5b 구현 기록 (`0.0.19`, `[사용자 결정]` 2026-12-29 16:35 ET + `[Gemini 제안]` 기반)**:
    - **신규 유닛 6기 + A/B 진화 12종(총 16기, 32진화)**: `src/config/units-new.ts`, `src/config/evolutions-new-a.ts`, `src/config/evolutions-new-b.ts`. **7×6 보드 확장은 제외(항상 6×5 유지)**. 48개 프로필 전원이 표준 3콤보 입력 4종에서 리더 배수 `≥ ×1.8`을 유지한다.
    - **순우리말 네이밍 & 함축 적 대사 개편 (`[사용자 결정]` 2026-12-29 17:18 ET)**: 기존 10기·신규 6기·진화 32종·샌드박스 4기 표시 이름을 2~4자(공백 없음) 순우리말(`노을`, `틈걸음`, `너울`, `볕담`, `멎음`, `매듭`, `밀물`, `그늘숲`, `새벽`, `검은창`, `벼림`, `서리`, `돌개`, `빛갈래`, `먹돌`, `가늠` 등)로 전면 교체하고(`id` 유지, 진화 후 `resolveEvolvedUnit`이 `name`을 진화 `title`로 반환), `SPEECH_LINES` 비기믹 대사 7종은 빈 문자열로 숨기고 기믹 대사 13종은 해결법을 직접 말하지 않는 함축적 단문(느낌표 없음)으로 축소했다.
    - **소형 스킬 프리미티브 4종 & 리더 조건 확장**: `LINE_CONVERT`, `BOARD_REFRESH_6COLOR`, `GRAVITY_DAMAGE`, `ROTATE_RESET_OR_FREE_HOVER` (`src/domain/skill-primitives.ts`, `src/domain/skills.ts`) 및 `SHAPE_SETS`, `HP_BELOW_RATIO`, `rotateCooldownOverrideMs` (`src/domain/leader.ts`, `src/domain/movement.ts`).
    - **2구역 룰렛(`ROULETTE`) 기믹**: 셀 고정 방해(`BoardHazards.rouletteByCell`). `MOVING` 중 `1200ms` 주기로 6색 순환, `TIME_SCALE` 비례 감속, `HAZARD_PAUSE` 동결, 잠긴 드롭 스킵. `6F(룰렛+잠금)`, `8F(룰렛+전선+구름)`, `10F(룰렛+기존 기믹)` 배치(적 HP 미변경). 3D는 회전 시안 링 임시 표시(`hazardView.ts`), `MOVING` 중 Svelte 상태 갱신 0건 유지.
    - **드래프트 역할 균형**: `control_utility` 역할 태그 추가(`src/domain/run/run-draft.ts`)로 3중 택1에서 3역할 축이 고르게 섞인다. 기존 10기의 역할 태그는 유지.
    - **5a 검토 메모 반영**: `BonusView.svelte`·`DraftView.svelte`에서 다음 층이 곧 보스 층(`floorsRemaining === 1`)이면 중복되는 `UpcomingBossBanner`를 생략했다(4F/9F 중복 해소, 3F/8F 및 `ScoutEnemyPanel` 유지).
    - **시뮬레이션 결과 (기준 미완화, 10층 밸런스 튜닝 및 `sim:run` 확장은 Slice 5d 범위)**:
      - `pnpm run sim:run`(5시드 40런): **EXIT 0**, 하드 게이트 5종 PASS (`40/40` 클리어, `SCOUT 31.9T <= NO_SWAP 31.9T & WORST 43.5T`, `3콤+ 1.0x 0/1262턴 (0%)`). 진단 경고 2건 유지: `전체 1.0x 125/1401턴 (8.9%)`, 죽은 유닛(5시드 내 미출전 6기/미영입 5기 — 풀 10→16기 확장 영향, 5d에서 다룸).
      - `pnpm run sim:balance`: **EXIT 0**, 하드 게이트 PASS, 기존 수치 기준 진단 경고 4건 미달 유지(밸런스 통과 아님).

34. **Slice 5d 구현 및 10층 밸런스 검증 기록 (`0.0.21`, `[사용자 결정]` 10층 우선 밸런스 확인 + `[Gemini 제안]` 기반)**:
    - **`sim:run` 10층·10시드 확장**: `PROVISIONAL_RUN_SEEDS` 10시드(80런) 기본 적용(`sim:balance`는 기존 5시드 유지). 4회 드래프트(`1/3/6/8F`), 5F/10F 진화, 2구역 룰렛(`6/8/10F`), 10F 보스 후 진화→`RUN_VICTORY` 검증. **16기 제시/선택/출전 테이블**, **1~5F vs 6~10F 층별 전투 중 최저 HP·구역 절벽 지표**, **5F/10F 분리 진화 A/B 집계**를 추가하고, 기존 하드 게이트 5종·진단 기준 완화 없이 10F 규모 하드 게이트 2종(`6F 진입 즉사 0건`, `런 내 3콤+ 1.0x 추락률 ≤ 3%`)과 진단 1종(`구역 절벽 Z2/Z1 ≤ 2.0x`)을 추가했다.
    - **봇 평가 버그 수정(결과 왜곡 없음)**: 10F 진화 시 `targetPreview === null`로 `SCOUT`/`WORST` 모두 `eligibleUnitIds[0]:A`를 반환하던 버그를 `currentFloorPreview`(10F 보스) 평가로 수정. `scoreSubForScout`에서 `LINE_CONVERT`(속성 상성·버스트), `ROTATE_RESET_OR_FREE_HOVER`(변환 속성·독 부유), `HAZARD_PAUSE`(상시 방해·룰렛 정지) 평가 누락을 보완하고 `TIME_SCALE` 중복 가산 상한(`4.8`) 적용.
    - **데이터 기반 9F 보정**: 10시드 실측에서 `9F`(`16000 HP`, `COMBO_ABSORB 5/3T`)가 `WORST 9.50T`(전체 `6.59T`)로 10F 보스(`5.95T`/`5.30T`)를 역전하는 현상을 확인해 **`13000 HP` · `COMBO_ABSORB 4/2T`**로 보정(`9F` 전체 평균 `5.26T`, `Z2/Z1 1.59x → 1.49x`). 15층 확장은 하지 않았다.
    - **실측 요약**: `sim:run`(10시드 80런) **하드 게이트 7종 PASS**(`80/80` 클리어, `SCOUT 28.4T < NO_SWAP 29.4T < WORST 42.0T`, `6F 진입 즉사 0건`, `3콤+ 1.0x 0/2339턴`, 죽은 유닛 `6→3기` — 모두 `제시 후 미선택`, `SCOUT` 진화 `A=20/B=20`, `WORST` `5F A=0/B=20 · 10F A=18/B=2`). `sim:balance`(5시드 1800시나리오) 하드 게이트 **PASS**, 진단 경고 4건 유지(원인: `FLOOR 1.0x` 149턴 전부 `0~2콤보` + `weak` 최악 파티 격차). 상세 표는 [04-units-evolutions-balance.md](04-units-evolutions-balance.md) 참고.
    - **브라우저 검증**: `PROVISIONAL_WEAK_RUN_BOOKMARKS` 10F 2건(`WORST`/`SCOUT`) 드롭다운 로드 → 덱 스왑 → 10F 격파 → 최종 진화 → `RUN_VICTORY`, 1~10F 전체 런 완주(콘솔/런타임 에러 0건).

35. **Slice 5e 유닛 선택 밸런스 진단·보정 기록 (`0.0.22`, `[사용자 결정]` 불합리한 약함 방지 + `[Gemini 제안]` 기반)**:
    - **진단**: Slice 5d 미선택 3기(`그늘숲`·`검은창`·`벼림`)와 저선택 2기(`밀물`·`돌개`)를 제안/강제 영입/상시 교체 시뮬레이션으로 분석한 결과, ① `벼림`의 실제 성능 약점(`노을→벼림` `+8.3T/+11.4T`), ② `pickDraft`/`scoreSubForScout`/`profiles` 평가 사각지대(리더 가치·쿨타임·`LINE_CONVERT` 미인식, `10F` 과대 가중), ③ **10층 속성 편중(`불 0회`, 드래프트 직후 `2/4/7/9F`와 `10F`가 전부 `암`/`빛`)**이 복합 원인이었다.
    - **조정(기준 미완화, 유닛 숨김/강제 없음)**: `벼림`(가로 1줄 `unlockTarget`, `cd 3→2`, `3콤+ ×2.2`, `A`도 2줄 잠금 해제·`3콤+ ×2.3`), `검은창`(`cd 4→3`), `그늘숲`(`cd 3→2`), `밀물`(`ATK 145→165`); `provisionalFloors` 5속성 균형(`2F 불`, `4F 물`, `7F 목`); `scoreSubForScout` 쿨타임·`pickDraft` `1.4/0.55`+리더 이득+`skillToolKey`·`profiles.ts` 범용 조건/스킬 트리거.
    - **검증**: `sim:run`(10시드 80런) 하드 게이트 7종 **PASS**(`80/80` 클리어, `SCOUT 28.15T <= NO_SWAP 29.8T & WORST 38.55T`, `Z2/Z1 1.47x`, 활성 비스타터 `9→11기`; `그늘숲` 10시드 `0/10`은 `3F` 미출현 표본 편차, **독립 30시드 60런에서 비스타터 12기 전원 활성 — `그늘숲 7/46=15%`**). `sim:balance` 하드 게이트 **PASS**, 진단 경고 4건 동일 유지(`FLOOR 0~2콤보` 149턴 + `weak` 파티 격차). 상세 표는 [04-units-evolutions-balance.md](04-units-evolutions-balance.md) 참고.

36. **Slice 6a 15층 런 흐름 · 10F 진화→11F · 15F 보스 페이즈 전환 기록 (`0.0.23`, `[사용자 결정]` 2026-12-29 16:35/17:18 ET + `[Gemini 제안]` 기반)**:
    - **10F 진화 → 11F `SCOUT`**: `src/config/floors-zone3.ts` 추가로 `provisionalFloors`가 15층(3구역 × 5층)으로 확장되어, 10F 보스 후 A/B 진화 선택(및 폴백 `BONUS_REWARD`)이 `RUN_VICTORY` 대신 `11F SCOUT`으로 이어진다. 5F 진화 유닛을 10F 후보에서 제외하는 기존 규칙 유지.
    - **11~15F 3구역 배치**: 빛·어둠 속성 중심, 기존 7종 방해 기믹 조합(새 방해 종류 없음), 기존 1·2구역 3D 모델 임시 재사용(3구역 아트는 6b). `11F/13F draft_3`, `12F/14F bonus_choice`, `15F none → RUN_VICTORY`(진화 없음).
    - **15F 보스 HP 50% 페이즈 전환**: `src/domain/enemy-phase.ts` 순수 결정론적 전환 추가. 빛→암 전환, 기믹 교체(`빛 흡수 2T`+`5C↓ 흡수 2T`), 비치사 보드 변조(`룰렛`+`초암흑`), 전환 턴 기믹 턴 수/대사 보존, 예고 없는 즉사 없음, 함축 대사 `'결이 바뀐다.'`(느낌표·직접 설명 금지). HP 바 상·하단 50% 임계 눈금(`phase-pin`) 및 `2페이즈` 배지 추가.
    - **13/14F 15F 보스 예고 & 15층 진행 바**: `getUpcomingBossPreview()`에 `50% 암 전환` 정보 추가, `14F` 보너스 중복 배너 생략 유지, `TopBar.svelte` 15층 `Z1/Z2/Z3` 진행 바를 `1280×720` 단일 `46px` 행으로 유지.
    - **검증(기준 미완화, 15층 밸런스 튜닝은 6c)**: `sim:run`(10시드 80런, 15층) 80/80 클리어·하드 게이트 7종 **PASS**(진단 경고 2건 유지: `전체 1.0x 8%`, 미출전 `proto-moss-scribe`). `sim:balance` 하드 게이트 **PASS**, 진단 경고 4건 유지(밸런스 통과 아님).

37. **Slice 6b 3구역 2.5D 비주얼 · 하이폴리곤 3구역 적/15F 모놀리스 보스 · 로딩/GPU 정리 기록 (`0.0.24`, `[사용자 결정]` 2026-12-29 09:52/16:35/17:18 ET + `[Gemini 제안]` 기반)**:
    - **HP 표시 점검(로직 무수정)**: `screenshots/slice-6a-03-15f-boss-after-phase.png` 확대본과 라이브 브라우저 검증(`data-role="enemy-hp-text"` vs `enemy.hp / enemy.maxHp`)에서 `2664 / 24000`(5자리)으로 정상 표시됨을 확인(`15F enemyMaxHp = 24000`, `-21,336` 피해 → `2664`). 버그가 아니므로 `src/domain/`·`src/domain/run/` HP 로직은 수정하지 않았다.
    - **3구역(`천칭 첨탑`, 11~15F) 비주얼**: 무광 티타늄·깊은 인디고·유리 프리즘 기단(`enemy_pedestal_z3.glb`), 미세 눈금 각인·보라 코너 인레이 브러시드 티타늄 보드 베젤(`board_frame_z3.glb`), 백금/아이스 림 라이트(`0xcbe8ff`)+보라 바운스(`0x8b5cf6`)·배경 회전 링(보드 내부는 저채도 다크 슬레이트 유지).
    - **3구역 하이폴리곤 GLB 3종**: `11F/14F enemy_z3_prism_arbiter.glb`, `12F/13F enemy_z3_veil_sentinel.glb`, `15F enemy_z3_boss_monolith.glb`(부유 모놀리스 + 다면 프리즘 코어, 50% 페이즈 전환 시 백금/빛 → 짙은 자수정/어둠 발광, 과장된 얼굴 없음). 4클립(`Idle`/`Telegraph`/`Hit`/`Defeat`) 및 `speech_anchor` 포함. 전체 28종 GLB Meshopt 압축 **`12.87 MB` → `2.91 MB` (`-77.4%`)**.
    - **로딩/GPU 정리 & 검증**: `core` → `zone1Extra` → `zone2` → `zone3` 순차 백그라운드 프리페치, 2회 전 구역 왕복 `geometries 336↔338`·`textures 23` 고정(누수 없음)·콘솔 에러 `0건`. `typecheck`/`lint`/`format:check`/`test`(20파일 92테스트)/`build` 모두 `EXIT 0`. `sim:balance`(진단 경고 4건 유지)·`sim:run`(80/80 클리어, 진단 경고 2건 유지) 모두 `EXIT 0`(기준 미완화, 15층 밸런스 튜닝은 6c).

38. **Slice 6c 15층 밸런스 하네스 확장 · 설정 보정 · 이중 시드 검증 기록 (`0.0.25`, `[사용자 결정]` 불합리한 약함 방지 + `[Gemini 제안]` 기반)**:
    - **지표 확장(기준 미완화)**: `sim:run`에 `Z1/Z2/Z3` 절벽 비교, **Gate 8(`11F` 진입 즉사 0건)**, `15F` 2페이즈 전환율(`phaseTransitionTriggered`), `10F` 2차 진화 상위 요약을 추가하고, `sim:balance`에 기존 1800시나리오와 분리된 `11~15F` 보조 진단(`src/sim/balance-zone3.ts`)을 추가했다. `PROVISIONAL_WEAK_RUN_BOOKMARKS`에 `15F`/`13F`/`12F`를 연결해 브라우저 `취약 런 로드…`에서 바로 열 수 있게 했다.
    - **10F 패배 2건 원인·보정**: 독립 30시드 `WORST_DRAFT_NO_COUNTER × SKILLED`의 10F 패배 2건(`s111`, `s1555`)은 중앙 `tape`/`wire` 봉쇄선 직하 독 `(3,2)-(3,3)` 및 `hazardScriptOverride` 부재로 턴당 독 `19~38`타가 누적된 것이 원인이었다. 초기 독을 `(4,0),(4,2)`로 옮기고 10F 전용 외곽 `hazardScriptOverride`를 명시했으며, `11F`(20500+4C↓ 2T)·`12F`(21500)·`14F`(23000)·`15F`(28000+1페이즈 근성 50%) 및 유닛 4기(`밀물 cd 3`, 런 풀 `매듭 cd 3`, `그늘숲 ATK 190·6.5s`, `빛갈래 unlockAll`)를 데이터 위주로 보정했다(봇 평가·하드 게이트·샌드박스 프리셋 무수정).
    - **이중 시드 검증**: 기본 10시드 `80/80` 클리어·게이트 8종 PASS(`15F 6.34T`·2페이즈 `100%`, 진단 경고 2건 유지). 독립 30시드 `238/240 (EXIT 1)` → **`240/240` 클리어·게이트 8종 PASS·죽은 유닛 0기(16기 전원 활성)**(`10F` 최저HP `0%→47%`, `밀물 0→15%`, `그늘숲 22%(출전7)→30%(출전23)`, `매듭 14→19%`, `빛갈래 24→27%`, `가늠 23→25%`, 진단 경고 1건 유지). `sim:balance` 기존 1800시나리오 진단 경고 4건 동일 유지(밸런스 통과 아님). 상세 표는 [04-units-evolutions-balance.md](04-units-evolutions-balance.md) 참고.

39. **Slice 7a 슬릭·모던 UI 비주얼 정리 기록 (`0.1.0`, `[사용자 결정]` 2026-12-30 + `[Gemini 제안]` 기반)**:
    - **배경/범위**: 엔드유저 체감 시각 경험 전체를 정리하므로 버전을 `0.1.0`으로 올렸다(`b++`, `c=0`). 전투 규칙·밸런스·이름·대사·`src/domain/`·`src/config/`는 수정하지 않았다.
    - **핵심 변경**: 쿨 옵시디언 UI 토큰(`#0b0d12`/`#131720`/백금 `#dce3ee`/저채도 아이스 시안 `#6bb8c9`), 절제된 `3~8px` 각진 모서리, `Z1/Z2/Z3` 눈금 진행 바, 슬림 HP 바(`8px`/`7px` + 외부 `tabular-nums` 수치), 중립 `1px` 테두리 + 좌측 `3px` 속성 바 카드, 다크 토널 영입 버튼 3개, 3구역 저채도 건축 배경(`ZoneBackdrop3D`), 무광 슬레이트 보드 바닥/베젤 + 슬림 타이머 라인, 사탕 광택을 줄인 6속성 각면 보석(각진 불꽃/기하학 하트), 1구역 석재 기단·적 톤다운. 상세 내역은 [05-audiovisual.md](05-audiovisual.md) 참고.
    - **검증**: `pnpm run assets:build`(28종 GLB `12.86 MB → 2.91 MB`), `format:check`, `typecheck`, `lint`, `test`(21파일 97테스트), `build` 전부 `EXIT 0`, 헤드리스 Chrome 콘솔 에러 `0건`.

40. **기본 조작 시간 슬라이더 기록 (`0.2.0`, `[사용자 결정]` 2026-12-30)**:
    - 상단 바 `조작 시간` 슬라이더로 기본 조작 시간을 **50%–400%**로 조절한다. 기본값은 **100%**(`8000ms`). 리더·스킬 보너스 시간은 스케일된 기본값 위에 더한다. `PROVISIONAL_CONFIG`와 시뮬레이션 기본값은 유지한다. **[대체됨]** 당시 선택값은 실행 중에만 유지했다. 2027-01-01부터 비율을 저장한다. **[대체됨] 2026-12-31**: 슬라이더를 설정 패널로 옮기고 100% = `15000ms`, 시뮬레이션 기본값도 15초로 통일했다.

## 대화 밖의 사실

- 사용자가 WSL2(Fedora 43)에 Blender 5.3.1을 CLI 스타일 사용을 위해 설치했다. 설계 결정으로 취급하지 않는다.

</details>
