---
title: "바이브 코더를 위한 프런트엔드 기초 4장"
date: 2026-12-09T10:20:00+09:00
category: Notes
summary: "Grid와 Flex, 배지와 드롭다운, 모달과 스크림, 반응형. 작은 사진 편집 화면을 직접 눌러 보면서 프런트엔드 수정 요청에 필요한 말과 코드를 익힌다."
tags: [css, ui, components, layout, responsive, design-tokens, notes]
layout: post
labSlides: true
translationKey: notes-css-ui-components-four-chapters
uiLab: true
---

“저기 누르면 뒤가 어두워지는 창 있잖아.” 이런 말도 통하지만, 배경만 어둡게 할지 뒤쪽 클릭도 막을지에 따라 구현이 달라진다. 바이브 코딩에서 필요한 건 CSS 속성을 전부 외우는 게 아니라 **무엇을 바꾸고, 무엇이 그대로 남아야 하는지** 말할 수 있는 정도의 공통 어휘다.

사진 편집 화면 하나를 예로 네 가지를 익혀 보자. 형식 선택과 모달은 이 페이지에서 직접 눌러 볼 수 있다.

## 1. Grid와 Flex로 화면 배치하기

**예시로 알아보기**: 사진 편집 화면에서 도구 영역과 작업 영역을 나누고, 자르기와 회전 버튼을 한 줄로 놓는다.

왼쪽 도구 영역과 오른쪽 작업 영역처럼 **칸**을 나눌 때 Grid가 편하다. 버튼을 한 줄로 정렬할 때는 Flex부터 생각해 보자. **Padding**은 상자 안쪽, **Gap**은 나란한 자식 사이, **Margin**은 요소 바깥의 여백이다. 셋을 구분하면 “간격 좀 줄여줘”가 어디를 말하는지 명확해진다.

<figure class="lab-slide" id="lab-01">
<figcaption><span class="lab-slide__id">실습 슬라이드 01</span><h3 class="lab-slide__title">화면의 두 칸과 버튼 한 줄</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>.demo-layout {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 8px;
  padding: 8px;
}
.demo-toolbar { display: flex; gap: 8px; }</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">동작 결과</strong><div class="lab-slide__demo"><div class="demo-layout"><aside>도구</aside><div class="demo-toolbar"><button type="button" aria-disabled="true">자르기</button><button type="button" aria-disabled="true">회전</button></div></div></div></section>
</div>
<p class="lab-slide__takeaway">수정 요청 예시: “도구 영역과 작업 영역은 두 칸. 작업 영역의 버튼 사이는 8px, 패널 안쪽 여백은 8px로.”</p>
</figure>

## 2. 배지로 상태를 표시하고 드롭다운으로 값 고르기

**예시로 알아보기**: ‘초안’ 배지는 그대로 두고, 파일 형식만 PNG에서 SVG로 바꿔 본다.

**배지**는 상태를 읽는 표시다. “초안”에 뭔가를 실행할 필요가 없다면 버튼으로 만들지 않는다. **드롭다운**은 펼쳐서 고르는 UI의 모양을 가리킨다. PNG/SVG처럼 값 하나를 선택할 때는 `select`, 복제·삭제처럼 곧바로 행동을 실행할 때는 메뉴에 가깝다. **버튼**은 명령을 실행한다.

<figure class="lab-slide" id="lab-02">
<figcaption><span class="lab-slide__id">실습 슬라이드 02</span><h3 class="lab-slide__title">형식을 바꿔 보고 상태 배지와 비교</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>&lt;span class=&quot;demo-badge&quot;&gt;초안&lt;/span&gt;
&lt;label for=&quot;lab-format&quot;&gt;파일 형식&lt;/label&gt;
&lt;select id=&quot;lab-format&quot;&gt;
  &lt;option&gt;PNG&lt;/option&gt;
  &lt;option&gt;SVG&lt;/option&gt;
&lt;/select&gt;
&lt;output id=&quot;lab-format-result&quot;&gt;PNG&lt;/output&gt;

// JS
const format = document.querySelector("#lab-format");
const formatResult = document.querySelector("#lab-format-result");
format.addEventListener(&quot;change&quot;, () =&gt; {
  formatResult.value = format.value;
});</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">동작 결과</strong><div class="lab-slide__demo"><span class="demo-badge">초안</span><div class="lab-slide__controls"><label for="lab-format">파일 형식</label><select id="lab-format"><option>PNG</option><option>SVG</option></select></div><p>선택값: <output id="lab-format-result" class="demo-format-result" for="lab-format">PNG</output></p></div></section>
</div>
<p class="lab-slide__takeaway">형식을 SVG로 바꾸면 결과값만 바뀐다. ‘초안’ 배지는 계속 보인다. 수정 요청 예시: “PNG/SVG는 드롭다운으로, 초안은 클릭 안 되는 상태 배지로.”</p>
</figure>

## 3. 모달로 뒤 화면의 조작을 막고 스크림으로 어둡게 하기

**예시로 알아보기**: 내보내기 설정을 모달로 열고, Esc로 닫았을 때 포커스가 원래 버튼으로 돌아오는 흐름을 본다.

**모달**은 결정을 마칠 때까지 뒤 화면 작업을 멈추는 창이다. 뒤를 어둡게 덮는 반투명 층이 **스크림**이다. 이 예에서는 네이티브 `dialog.showModal()`이 뒤쪽과의 상호작용을 막고, 색은 `::backdrop`이 맡는다. 사용자는 Esc나 닫기 버튼으로 빠져나올 수 있어야 하고, 닫으면 원래 버튼으로 돌아가야 한다.

<figure class="lab-slide" id="lab-03">
<figcaption><span class="lab-slide__id">실습 슬라이드 03</span><h3 class="lab-slide__title">설정 열기 → 스크림 보기 → 닫기</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>&lt;button id=&quot;lab-open-settings&quot;&gt;설정 열기&lt;/button&gt;
&lt;dialog id=&quot;lab-settings&quot;&gt;
  &lt;form method=&quot;dialog&quot;&gt;
    &lt;button autofocus&gt;닫기&lt;/button&gt;
  &lt;/form&gt;
&lt;/dialog&gt;

/* CSS */
#lab-settings::backdrop {
  background: rgb(16 13 29 / 58%);
}

// JS
const openSettings = document.querySelector("#lab-open-settings");
const settings = document.querySelector("#lab-settings");
openSettings.addEventListener(&quot;click&quot;, () =&gt;
  settings.showModal());
settings.addEventListener(&quot;close&quot;, () =&gt;
  openSettings.focus());</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">동작 결과</strong><div class="lab-slide__demo"><button id="lab-open-settings" type="button" aria-haspopup="dialog">설정 열기</button><dialog id="lab-settings" class="demo-dialog" aria-labelledby="lab-settings-title"><h4 id="lab-settings-title">내보내기 설정</h4><p>PNG/SVG를 고르는 설정 창 예제다. 뒤 화면은 모달을 닫아야 다시 사용할 수 있다.</p><form method="dialog"><button autofocus>닫기</button></form></dialog></div></section>
</div>
<p class="lab-slide__takeaway">수정 요청 예시: “설정은 모달로. 스크림이 보이는 동안 뒤 버튼은 못 누르고, Esc로 닫으면 ‘설정 열기’로 포커스를 돌려줘.”</p>
</figure>

## 4. 화면이 좁아지면 보조 버튼을 메뉴로 옮기기

**예시로 알아보기**: 정렬과 필터는 ‘더보기’에 넣되, 내보내기 버튼은 넓은 화면과 좁은 화면 모두에 남긴다.

**브레이크포인트**는 배치를 바꾸는 기준 폭이다. 여기서는 기종이 아니라 툴바가 들어가는 상자의 폭을 본다. 좁아지면 정렬과 필터를 한 선택 목록에 넣고 **내보내기**는 그대로 둔다. **말줄임**은 긴 글자에 쓰고, 핵심 버튼을 숨기는 데 쓰지 않는다.

<figure class="lab-slide" id="lab-04">
<figcaption><span class="lab-slide__id">실습 슬라이드 04</span><h3 class="lab-slide__title">넓은 상자와 좁은 상자</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>.demo-frame { container-type: inline-size; }
.demo-more { display: none; }
@container (max-width: 215px) {
  .demo-secondary { display: none; }
  .demo-more { display: inline-block; }
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">동작 결과</strong><div class="lab-slide__demo"><p>넉넉한 폭</p><div class="demo-frame "><div class="demo-commands"><button class="demo-secondary" type="button" aria-disabled="true">정렬</button><button class="demo-secondary" type="button" aria-disabled="true">필터</button><select class="demo-more" aria-label="더보기"><option>더보기</option><option>정렬</option><option>필터</option></select><button type="button" aria-disabled="true">내보내기</button></div></div><p>좁은 폭</p><div class="demo-frame demo-frame--narrow"><div class="demo-commands"><button class="demo-secondary" type="button" aria-disabled="true">정렬</button><button class="demo-secondary" type="button" aria-disabled="true">필터</button><select class="demo-more" aria-label="더보기"><option>더보기</option><option>정렬</option><option>필터</option></select><button type="button" aria-disabled="true">내보내기</button></div></div></div></section>
</div>
<p class="lab-slide__takeaway">수정 요청 예시: “좁은 화면에서는 정렬·필터를 더보기로 접고, 내보내기는 항상 남겨줘.” 215px은 이 작은 예제 상자에서만 쓰는 기준이다.</p>
</figure>

뷰포트·토큰·레이어 순서까지는 [UI·CSS 용어 노트](/diary/posts/2026-11-20-web-ui-css-layout-glossary/)에서 이어서 볼 수 있다.
