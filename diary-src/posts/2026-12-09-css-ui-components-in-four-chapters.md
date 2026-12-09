---
title: "모바일에서 툴바 버튼이 잘릴 때 확인할 4가지"
date: 2026-12-09T10:20:00+09:00
category: Notes
summary: "390px에서 긴 파일명이 내보내기 버튼을 밀어낸다. 같은 작업 화면을 예로 Grid와 Flex, 간격, 버튼 상태, 반응형을 어디부터 확인할지 정리했다."
tags: [css, ui, components, layout, responsive, design-tokens, notes]
layout: post
translationKey: notes-css-ui-components-four-chapters
---

작업 화면을 만들 때 데스크톱에선 멀쩡하던 툴바가 휴대폰에서 잘릴 때가 있다. 예를 들어 파일명이 길면 오른쪽의 **내보내기** 버튼이 화면 밖으로 밀린다. 글자를 줄이거나 가로 스크롤을 숨기기 전에, 어느 요소가 줄어들어야 하는지부터 보는 게 빠르다.

아래는 편집 화면 하나를 예로 든 점검 순서다. 그림 속 수치는 출발점으로만 보면 된다.

## 1. 화면의 칸은 Grid, 툴바 한 줄은 Flex

왼쪽 도구 목록과 작업 영역은 Grid로 나눈다. 작업 영역의 열을 `minmax(0, 1fr)`로 두면 내용이 길어도 그 열이 줄어들 수 있다. 툴바 안에서는 Flex로 파일명이 남은 공간을 쓰고, 내보내기 버튼은 크기를 유지하게 한다.

```css
.toolbar { display: flex; align-items: center; gap: 8px; }
.file-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.export-button { flex: none; }
```

말줄임은 표시만 줄이는 거라, 입력하거나 파일 상세를 열면 전체 이름을 볼 수 있게 둔다. 작업 영역 바깥의 여백이나 버튼 사이 간격을 줄이는 건 그다음이다.

[![화면을 나누는 Grid와 한 줄을 배치하는 Flex](/diary/assets/images/2026-12-09-css-ui-1-layout.png)](/diary/assets/images/2026-12-09-css-ui-1-layout.png)

## 2. 버튼 안이 좁은지, 버튼 사이가 좁은지

아이콘과 버튼 테두리 사이를 넓히려면 `padding`, 버튼끼리 떼려면 부모의 `gap`, 툴바 블록 자체를 다른 영역과 떼려면 `margin`이다. 예를 들어 `box-sizing: border-box`인 44px 버튼에 좌우 패딩 10px과 1px 테두리를 넣으면 내용이 쓸 수 있는 폭은 22px이다. 아이콘이 찌그러지면 이 계산부터 확인한다.

색은 화면의 역할을 따라 고른다. 작업 영역 배경과 버튼 배경을 각각 `--bg`, `--surface`처럼 지정하면, 다크 모드에서 버튼 하나 때문에 보라색 값을 여러 곳에서 찾아 바꿀 일이 없다.

[![박스 모델의 네 겹과 색·모서리·그림자 토큰](/diary/assets/images/2026-12-09-css-ui-2-box-tokens.png)](/diary/assets/images/2026-12-09-css-ui-2-box-tokens.png)

## 3. 누를 때 움직이지 않고, 키보드로도 찾을 수 있게

버튼에 포커스가 왔을 때 테두리를 1px에서 3px로 바꾸면 옆 버튼까지 밀릴 수 있다. 테두리 폭은 유지하고 `:focus-visible`에 `outline`을 주면 키보드로 이동할 때도 위치를 알 수 있다. 내보내기 옵션을 모달로 열면 닫은 뒤 포커스가 원래 내보내기 버튼으로 돌아오는지도 확인한다. 아이콘만 쓸 때도 버튼 이름은 남겨 둔다.

[![버튼·카드·입력·모달에 필요한 구성 요소](/diary/assets/images/2026-12-09-css-ui-3-components.png)](/diary/assets/images/2026-12-09-css-ui-3-components.png)

## 4. 기기 이름 대신, 처음 안 맞는 폭을 찾는다

390px에서 시작해 320px까지 좁혀 본다. 긴 파일명과 실제 한국어 버튼을 넣고, 글자를 확대해도 내보내기가 남는지 본다. 그래도 공간이 부족하면 보조 명령부터 **더보기**로 옮기고, 작업을 끝내는 버튼은 화면에 남긴다. 그 전환이 필요한 폭이 이 화면의 브레이크포인트다. 흔히 쓰는 숫자에 맞추려고 화면을 접을 필요는 없다.

[![화면 폭에 따라 열과 내비게이션이 달라지는 예시](/diary/assets/images/2026-12-09-css-ui-4-responsive.png)](/diary/assets/images/2026-12-09-css-ui-4-responsive.png)

수정 지시도 여기까지 구체적이면 짧다. **“390px에서 파일명만 말줄임. 내보내기는 항상 보이게. 탭으로 이동해도 버튼이 밀리지 않게.”** 뷰포트 높이와 안전 영역은 [UI·CSS 용어 노트](/diary/posts/2026-11-20-web-ui-css-layout-glossary/)에 따로 정리했다.
