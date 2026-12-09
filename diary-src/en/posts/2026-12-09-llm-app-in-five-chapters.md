---
title: "From a receipt photo to an LLM tool call"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "A receipt photo and two questions: “Did I buy this today, and does the total add up?” Follow what the model sees, what the app runs, and what the answer can verify."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
lang: en
translationKey: notes-llm-app-in-five-chapters
layout: post
---

Imagine uploading a receipt and asking: **“Did I buy this today, and does the total add up?”** The sample receipt says December 9, three cartons of milk at ₩2,400 each, fruit at ₩4,800, and a total of ₩12,000. The app needs to read the image, check the date in Korea, and add the line items again. Follow those three jobs to see how the pieces fit.

## 1. The app supplies the relevant context

Suppose the previous message established “use Korea time.” In a basic chat API call, the model does not go looking through the app's conversation history. The app supplies the relevant earlier messages or a summary with the new question. It need not resend everything: this request needs the timezone and the receipt being checked.

**Keep in this request:** Korea time · the uploaded photo · check the date and total.

## 2. The model reads the photo; unclear values stay unclear

The app sends the question and image together. One Chat Completions format represents them as text and `image_url` items in `content`. The useful values here are the receipt date, unit prices, quantities, and printed total. If a quantity might be 3 or 8, ask for a clearer picture of that line rather than working backwards from the total and calling it certain.

**Read from the image:** December 9 · ₩2,400 × 3 · ₩4,800 · printed total ₩12,000.

## 3. The model requests a tool; the app runs it

The model can request today's date in Seoul. The app checks that the tool is allowed and that the timezone argument is valid before running it. Calculation works the same way. Here is the abbreviated trace for the example, not an API payload:

```text
date lookup(Asia/Seoul)       → December 9  [example run date]
calculate(2400 × 3 + 4800)   → KRW 12000
```

A real receipt may also show discounts, tax, or delivery fees. Include those when comparing totals. This example assumes that there are no additional adjustments.

## 4. Return each result with its call ID

The app pairs each result with the tool call that produced it and returns it to the model. The model can then request another tool or write the answer. The app caps the number of rounds and the time spent. If the date lookup fails, still report the arithmetic, but do not claim that the purchase was today.

## 5. Show enough arithmetic to check the answer

> The receipt is dated December 9, which matches today's date in Korea. Three cartons at ₩2,400 plus ₩4,800 for fruit comes to ₩12,000, matching the printed total.

For this one fixed task, the app could extract values and then run the date check and calculation in a fixed sequence. Letting the model choose tools and run extra rounds earns its keep when different questions need different checks.
