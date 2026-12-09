---
title: "영수증 한 장으로 따라가는 LLM 앱의 도구 호출"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "영수증 사진을 올려 “오늘 산 거 맞아? 합계도 맞아?”라고 물었다. 사진과 대화는 모델에 어떻게 넘어가고, 날짜 조회와 계산은 어디서 실행될까?"
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
layout: post
labSlides: true
translationKey: notes-llm-app-in-five-chapters
---

영수증 사진을 올리고 **“오늘 산 거 맞아? 합계도 맞아?”**라고 묻는 작은 앱을 생각해 보자. 예시 영수증에는 12월 9일, 우유 2,400원 3개, 과일 4,800원, 결제액 12,000원이 찍혀 있다. 답을 하려면 사진을 읽고, 한국 시간으로 오늘 날짜를 확인하고, 항목을 다시 더해야 한다. 이 세 가지를 누가 맡는지 따라가면 앱의 구조가 보인다.

아래 다섯 장은 고정 영수증과 날짜로 실행했다. 모델 API는 호출하지 않는다. [실행 가능한 JavaScript 예제](/diary/assets/labs/receipt-demo.mjs). 파일을 내려받은 폴더에서 아래 명령을 실행하면 두 결과를 다시 볼 수 있다.

```sh
node --input-type=module -e 'import { runDemo } from "./receipt-demo.mjs"; console.log(runDemo().verdict, runDemo(true).verdict)'
```

## 1. 사진 없이 시작하면: 앱이 맥락을 챙긴다

먼저 “어제 산 것도 포함해?”처럼 질문을 이어간다고 하자. 앱은 이번 질문에 필요한 앞 대화나 요약을 함께 제공한다. 기본적인 채팅 API 호출에서 모델이 앱의 대화 기록을 알아서 찾아 읽는 건 아니다. 그렇다고 모든 메시지를 매번 보낼 필요는 없다. 이 예에서는 앞서 정한 기준인 **한국 시간**과 지금 확인할 영수증이 남아 있어야 한다.

**이번 요청에 남길 정보**: 한국 시간 기준 · 방금 올린 사진 · 날짜와 합계 확인.

<figure class="lab-slide" id="lab-01">
<figcaption><span class="lab-slide__id">실습 슬라이드 01</span><h3 class="lab-slide__title">선택한 문맥만 요청에 들어간다</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>function buildMessages(history, question) {
  return [
    { role: &quot;system&quot;, content: &quot;Use Asia/Seoul for dates.&quot; },
    ...history.slice(-2),
    { role: &quot;user&quot;, content: question },
  ];
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">실행 결과</strong><div class="lab-slide__demo"><pre><code>system: Use Asia/Seoul for dates.
user: How much did I spend?
assistant: Please attach the receipt.
user: Was this purchased today? Check the total.</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">예제는 최근 두 메시지만 첨부한다. 한국 시간 규칙은 별도 메시지로 남겨 최근 메시지 개수에 영향을 받지 않는다.</p>
</figure>

## 2. 사진을 붙이면: 읽은 값과 추정한 값을 구분한다

앱이 질문과 이미지를 함께 넘긴다. Chat Completions 형식의 한 예는 `content`에 텍스트와 `image_url` 항목을 함께 넣는 것이다. 사진에서 읽을 값은 날짜·단가·수량·찍힌 합계다. 수량이 흐려서 3인지 8인지 모르겠다면 합계로 역산해 단정하지 말고, 해당 줄을 다시 찍어 달라고 한다.

**사진에서 읽은 값**: 12월 9일 · 2,400원 × 3 · 4,800원 · 인쇄된 합계 12,000원.

<figure class="lab-slide" id="lab-02">
<figcaption><span class="lab-slide__id">실습 슬라이드 02</span><h3 class="lab-slide__title">사진 요청의 구조를 확인한다</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>const request = withReceipt(messages, imageUrl);
console.log(request.at(-1).content);

function withReceipt(messages, imageUrl) {
  const last = messages.at(-1);
  return [...messages.slice(0, -1), {
    role: &quot;user&quot;,
    content: [
      { type: &quot;text&quot;, text: last.content },
      { type: &quot;image_url&quot;, image_url: { url: imageUrl } },
    ],
  }];
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">실행 결과</strong><div class="lab-slide__demo"><aside class="lab-slide__receipt" aria-label="예시 영수증"><strong>예시 영수증</strong><br>2026-12-09<br>우유 · 2,400 × 3<br>과일 · 4,800 × 1<br><strong>합계 12,000 KRW</strong></aside><pre><code>[
  {
    &quot;type&quot;: &quot;text&quot;,
    &quot;text&quot;: &quot;Was this purchased today? Check the total.&quot;
  },
  {
    &quot;type&quot;: &quot;image_url&quot;,
    &quot;image_url&quot;: {
      &quot;url&quot;: &quot;https://example.test/receipt.png&quot;
    }
  }
]</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">example.test 주소는 요청 형식을 보여주는 자리표시자다. 영수증에서 읽은 값은 고정 입력이며 실제 모델 호출 없음.</p>
</figure>

## 3. 날짜와 계산은: 모델이 요청하고 앱이 실행한다

모델은 “서울의 오늘 날짜를 알려줘”라는 도구 호출을 요청할 수 있다. 앱은 허용한 도구인지, 시간대 인자가 맞는지 확인하고 실행한다. 덧셈도 같은 방식이다.

찍힌 금액과 계산 결과를 비교할 때는 할인·세금·배송비처럼 영수증에 별도로 표시된 항목도 포함해야 한다. 이 예시에는 그런 항목이 없다고 가정했다.

<figure class="lab-slide" id="lab-03">
<figcaption><span class="lab-slide__id">실습 슬라이드 03</span><h3 class="lab-slide__title">앱이 허용된 계산만 실행한다</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>const total = runTool(&quot;line_total&quot;, { lines: sample.lines });
console.log(total);

function runTool(name, args, today) {
  switch (name) {
    case &quot;get_date&quot;:
      if (args.timezone !== &quot;Asia/Seoul&quot;) throw Error(&quot;bad timezone&quot;);
      return today();
    case &quot;line_total&quot;:
      if (!Array.isArray(args.lines) || !args.lines.length ||
          !args.lines.every(({ unitPrice, quantity }) =&gt;
            Number.isSafeInteger(unitPrice) &amp;&amp; unitPrice &gt;= 0 &amp;&amp;
            Number.isSafeInteger(quantity) &amp;&amp; quantity &gt; 0)) {
        throw Error(&quot;bad line items&quot;);
      }
      return args.lines.reduce((sum, { unitPrice, quantity }) =&gt;
        sum + unitPrice * quantity, 0);
    default:
      throw Error(&quot;tool not allowed&quot;);
  }
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">실행 결과</strong><div class="lab-slide__demo"><pre><code>2400 × 3 + 4800 × 1 = 12000</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">단가와 수량이 검증된 뒤 계산기가 12,000을 반환한다. 모델이 써낸 합계를 신뢰하는 단계가 아니다.</p>
</figure>

## 4. 도구 실행 뒤에는: 어느 요청의 결과인지 붙여서 돌려준다

앱은 각 결과를 해당 도구 호출 ID에 대응시켜 모델에 넘긴다. 그다음 모델이 더 필요한 도구를 요청하거나 답을 작성한다. 앱은 반복 횟수와 실행 시간을 제한한다. 날짜 조회가 실패했다면 합계는 그대로 알려주되, 오늘 결제인지까지 확인했다고 쓰지 않는다.

<figure class="lab-slide" id="lab-04">
<figcaption><span class="lab-slide__id">실습 슬라이드 04</span><h3 class="lab-slide__title">응답 두 개를 호출 ID로 연결한다</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>function toolResult(call, today) {
  let result;
  try {
    result = { value: runTool(call.name, call.args, today) };
  } catch (error) {
    result = { error: error.message };
  }
  return {
    role: &quot;tool&quot;,
    tool_call_id: call.id,
    content: JSON.stringify(result),
  };
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">실행 결과</strong><div class="lab-slide__demo"><pre><code>[
  {
    &quot;role&quot;: &quot;tool&quot;,
    &quot;tool_call_id&quot;: &quot;check-date&quot;,
    &quot;content&quot;: &quot;{\&quot;value\&quot;:\&quot;2026-12-09\&quot;}&quot;
  },
  {
    &quot;role&quot;: &quot;tool&quot;,
    &quot;tool_call_id&quot;: &quot;check-total&quot;,
    &quot;content&quot;: &quot;{\&quot;value\&quot;:12000}&quot;
  }
]</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">check-date는 날짜, check-total은 금액이다. 이 예제는 원래 도구 호출을 모델 응답으로 받은 뒤 이 결과를 돌려주는 부분만 보여준다.</p>
</figure>

## 5. 결과는 사용자가 검산할 수 있게 쓴다

<figure class="lab-slide" id="lab-05">
<figcaption><span class="lab-slide__id">실습 슬라이드 05</span><h3 class="lab-slide__title">실패한 결과는 미확인으로 남긴다</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">코드</strong><pre><code>function verifyReceipt(receipt, dateResult, totalResult) {
  const date = JSON.parse(dateResult.content);
  const total = JSON.parse(totalResult.content);
  return {
    today: date.error ? null : receipt.date === date.value,
    calculatedTotal: total.value ?? null,
    totalMatches: total.error ? null : receipt.printedTotal === total.value,
  };
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">실행 결과</strong><div class="lab-slide__demo"><p><strong>두 도구 모두 성공</strong></p><pre><code>{
  &quot;today&quot;: true,
  &quot;calculatedTotal&quot;: 12000,
  &quot;totalMatches&quot;: true
}</code></pre><p><strong>날짜 조회 실패</strong></p><pre><code>{
  &quot;today&quot;: null,
  &quot;calculatedTotal&quot;: 12000,
  &quot;totalMatches&quot;: true
}</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">날짜가 실패하면 today는 null이다. 금액은 별도로 확인됐으므로 12,000원과 합계 일치 여부는 그대로 표시한다.</p>
</figure>

> 영수증 날짜는 12월 9일이라 오늘 날짜와 같아요(한국 시간 기준). 우유 2,400원 × 3개와 과일 4,800원을 더하면 12,000원으로, 찍힌 합계와 일치해요.

이 질문 하나만 처리한다면 사진에서 값을 읽은 뒤 날짜와 계산을 정해진 순서로 실행해도 된다. 도구를 고르고 반복하는 기능은 질문에 따라 확인할 항목이나 순서가 달라질 때 붙이는 편이 낫다.
