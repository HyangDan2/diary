---
title: "From a receipt photo to an LLM tool call"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "A receipt photo and two questions: “Did I buy this today, and does the total add up?” Follow what the model sees, what the app runs, and what the answer can verify."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
lang: en
translationKey: notes-llm-app-in-five-chapters
layout: post
labSlides: true
---

Imagine uploading a receipt and asking: **“Did I buy this today, and does the total add up?”** The sample receipt says December 9, three cartons of milk at ₩2,400 each, fruit at ₩4,800, and a total of ₩12,000. The app needs to read the image, check the date in Korea, and add the line items again. Follow those three jobs to see how the pieces fit.

The five examples use a fixed receipt and clock. There is no API call. [Open the runnable JavaScript fixture](/diary/assets/labs/receipt-demo.mjs). Save the file locally and run the following command from the same folder to replay both checks.

```sh
node --input-type=module -e 'import { runDemo } from "./receipt-demo.mjs"; console.log(runDemo().verdict, runDemo(true).verdict)'
```

## 1. The app supplies the relevant context

Suppose the previous message established “use Korea time.” In a basic chat API call, the model does not go looking through the app's conversation history. The app supplies the relevant earlier messages or a summary with the new question. It need not resend everything: this request needs the timezone and the receipt being checked.

<figure class="lab-slide" id="lab-01">
<figcaption><span class="lab-slide__id">Practice slide 01</span><h3 class="lab-slide__title">See exactly which context is sent</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>function buildMessages(history, question) {
  return [
    { role: &quot;system&quot;, content: &quot;Use Asia/Seoul for dates.&quot; },
    ...history.slice(-2),
    { role: &quot;user&quot;, content: question },
  ];
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">Output</strong><div class="lab-slide__demo"><pre><code>system: Use Asia/Seoul for dates.
user: How much did I spend?
assistant: Please attach the receipt.
user: Was this purchased today? Check the total.</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">Only the last two messages are included. The timezone stays in a separate instruction.</p>
</figure>

## 2. The model reads the photo; unclear values stay unclear

The app sends the question and image together. One Chat Completions format represents them as text and `image_url` items in `content`. The useful values here are the receipt date, unit prices, quantities, and printed total. If a quantity might be 3 or 8, ask for a clearer picture of that line rather than working backwards from the total and calling it certain.

<figure class="lab-slide" id="lab-02">
<figcaption><span class="lab-slide__id">Practice slide 02</span><h3 class="lab-slide__title">Read the shape of an image request</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>const request = withReceipt(messages, imageUrl);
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
<section class="lab-slide__box"><strong class="lab-slide__label">Output</strong><div class="lab-slide__demo"><aside class="lab-slide__receipt" aria-label="Sample receipt"><strong>SAMPLE RECEIPT</strong><br>2026-12-09<br>Milk · 2,400 × 3<br>Fruit · 4,800 × 1<br><strong>Total 12,000 KRW</strong></aside><pre><code>[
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
<p class="lab-slide__takeaway">The example.test URL is a placeholder. The extracted receipt values are fixed inputs, not output from a live model.</p>
</figure>

## 3. The model requests a tool; the app runs it

The model can request today's date in Seoul. The app checks that the tool is allowed and that the timezone argument is valid before running it. Calculation works the same way.

A real receipt may also show discounts, tax, or delivery fees. Include those when comparing totals. This example assumes that there are no additional adjustments.

<figure class="lab-slide" id="lab-03">
<figcaption><span class="lab-slide__id">Practice slide 03</span><h3 class="lab-slide__title">Run only the calculation the app allows</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>const total = runTool(&quot;line_total&quot;, { lines: sample.lines });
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
<section class="lab-slide__box"><strong class="lab-slide__label">Output</strong><div class="lab-slide__demo"><pre><code>2400 × 3 + 4800 × 1 = 12000</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">After validation, the calculator returns 12,000. This is not a total guessed by the model.</p>
</figure>

## 4. Return each result with its call ID

The app pairs each result with the tool call that produced it and returns it to the model. The model can then request another tool or write the answer. The app caps the number of rounds and the time spent. If the date lookup fails, still report the arithmetic, but do not claim that the purchase was today.

<figure class="lab-slide" id="lab-04">
<figcaption><span class="lab-slide__id">Practice slide 04</span><h3 class="lab-slide__title">Link both results to their call IDs</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>function toolResult(call, today) {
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
<section class="lab-slide__box"><strong class="lab-slide__label">Output</strong><div class="lab-slide__demo"><pre><code>[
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
<p class="lab-slide__takeaway">check-date is the date; check-total is the amount. The snippet shows the result messages, not the preceding assistant message containing the calls.</p>
</figure>

## 5. Show enough arithmetic to check the answer

<figure class="lab-slide" id="lab-05">
<figcaption><span class="lab-slide__id">Practice slide 05</span><h3 class="lab-slide__title">Leave a failed check unverified</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>function verifyReceipt(receipt, dateResult, totalResult) {
  const date = JSON.parse(dateResult.content);
  const total = JSON.parse(totalResult.content);
  return {
    today: date.error ? null : receipt.date === date.value,
    calculatedTotal: total.value ?? null,
    totalMatches: total.error ? null : receipt.printedTotal === total.value,
  };
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">Output</strong><div class="lab-slide__demo"><p><strong>Both tools succeed</strong></p><pre><code>{
  &quot;today&quot;: true,
  &quot;calculatedTotal&quot;: 12000,
  &quot;totalMatches&quot;: true
}</code></pre><p><strong>Date lookup fails</strong></p><pre><code>{
  &quot;today&quot;: null,
  &quot;calculatedTotal&quot;: 12000,
  &quot;totalMatches&quot;: true
}</code></pre></div></section>
</div>
<p class="lab-slide__takeaway">A date failure sets today to null. The amount remains independently verified.</p>
</figure>

> The receipt is dated December 9, which matches today's date in Korea. Three cartons at ₩2,400 plus ₩4,800 for fruit comes to ₩12,000, matching the printed total.

For this one fixed task, the app could extract values and then run the date check and calculation in a fixed sequence. Letting the model choose tools and run extra rounds earns its keep when different questions need different checks.
