---
title: "CSS·UI·컴포넌트, 네 장으로 끝내기"
date: 2026-12-09T10:20:00+09:00
category: Notes
summary: "화면 하나 만드는 데 필요한 CSS는 생각보다 적습니다. 뼈대, 상자와 토큰, 컴포넌트 해부, 반응형 — 네 장으로 줄이고 글은 그림 옆에 두 줄만 남겼습니다."
tags: [css, ui, components, layout, responsive, design-tokens, notes]
layout: post
translationKey: notes-css-ui-components-four-chapters
---

앞서 [웹 UI·CSS·레이아웃 용어 정리](/diary/posts/2026-11-20-web-ui-css-layout-glossary/)를 여덟 묶음으로 길게 써 두었다. 찾아볼 때는 쓸 만했지만, 새 화면을 그릴 때 옆에 펴 두기에는 길었다.

그래서 그림 위주로 네 장만 남겼다. 장마다 글은 두세 줄이다.

## 1장. 화면의 뼈대 — Grid · Flex · 여백

Topbar·Rail·Main·Utility bar, 이 네 구역이면 대부분의 화면이 된다. Main 안쪽은 Grid가 칸을 정하고, 툴바와 버튼 줄처럼 한 줄짜리는 Flex가 남는 공간을 나눈다. 여백은 셋뿐이다. 바깥은 Margin, 안쪽은 Padding, 자식 사이는 Gap.

[![Topbar·Rail·Main·Utility bar 네 구역과 Grid·Flex, 그리고 24·20·16 간격](/diary/assets/images/2026-12-09-css-ui-1-layout.png)](/diary/assets/images/2026-12-09-css-ui-1-layout.png)

*Gap은 자식 사이에만 생긴다. 카드 안쪽은 Padding 20, 카드 사이는 Gap 16.*

## 2장. 상자와 토큰 — Color · Radius · Shadow

폭은 테두리까지 포함한다(`box-sizing: border-box`). 바깥에서 안으로 여백, 테두리, 여백, 내용 순서다. 색은 hex로 쓰지 말고 `--bg`·`--surface`·`--text`·`--accent` 네 이름으로 부른다. 모서리는 4·10·16, 그림자는 3단계면 충분하다.

[![박스 모델의 네 겹과 색 토큰·모서리·그림자 단계](/diary/assets/images/2026-12-09-css-ui-2-box-tokens.png)](/diary/assets/images/2026-12-09-css-ui-2-box-tokens.png)

*토큰 이름은 역할로 짓는다. `--purple-500`보다 `--accent`가 오래 간다.*

## 3장. 컴포넌트 해부 — Button · Card · Input · Modal

버튼은 Padding과 Radius로 만들고, 상태는 색과 그림자만 바꾼다. 카드는 제목·내용·액션 세 층에 여백 한 값. 입력은 높이 44px, 글자 16px, 포커스는 테두리가 아니라 링으로 보여 준다. 모달은 스크림과 둥근 모서리, 가장 높은 그림자.

[![Button·Card·Input·Modal의 내부 여백과 상태 구조](/diary/assets/images/2026-12-09-css-ui-3-components.png)](/diary/assets/images/2026-12-09-css-ui-3-components.png)

*상태가 바뀌어도 크기는 그대로다. 눌리는 느낌은 색과 그림자가 만든다.*

## 4장. 반응형 — Mobile ↔ Desktop

폭이 줄면 3열이 2열, 다시 1열로 접힌다. Rail은 드로워로, 하단 내비는 하단 바로 바뀐다. 기준은 기기 이름이 아니라 레이아웃이 깨지는 폭이다. 1024px과 640px, 두 개면 대부분 끝난다.

[![Desktop·Tablet·Mobile 세 폭에서 열과 내비게이션이 접히는 흐름](/diary/assets/images/2026-12-09-css-ui-4-responsive.png)](/diary/assets/images/2026-12-09-css-ui-4-responsive.png)

*기기 이름으로 나누면 기기가 늘 때마다 규칙도 는다. 폭으로 나누면 두 줄에서 끝난다.*

이름이 있으면 지시가 짧아진다. "카드 Gap 16, 그림자 2로" 한 줄이면 수정은 한 번에 끝난다.
