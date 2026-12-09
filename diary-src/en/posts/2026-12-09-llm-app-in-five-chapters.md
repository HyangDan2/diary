---
title: "Build an LLM app with OpenAI, from chat to tool calls"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "Follow actual OpenAI request and response formats for chat, images, orchestration, and tool calls. A receipt exercise shows which steps belong to the browser, server, and model."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
lang: en
translationKey: notes-llm-app-in-five-chapters
layout: post
---

What happens between typing a question, attaching a photo, and seeing an answer? Follow one small receipt app. Read each diagram **from top to bottom**: arrows carry data, and the green box shows a step the server performs itself.

The JSON and results shown here were checked with mocked OpenAI responses. The downloadable app calls OpenAI when you configure a key. The receipt is a teaching sample. Long Base64 data and some shared fields are omitted for readability.

[Download the Node.js lab ZIP](/diary/assets/labs/openai-intro/openai-llm-lab.zip)

Unzip the app using Node.js 22 or later. In the app folder, put your own `OPENAI_API_KEY` in `.env`, run `node --env-file=.env server.mjs`, then open `http://127.0.0.1:8787/`. Do not put the key in browser code or GitHub. Real requests can incur API charges.

## 1. Chat: send a question and render the answer

Ask how much two sandwiches cost if one costs ₩4,000. The server puts the question in `messages` and calls OpenAI. It can include relevant earlier turns when the user follows up. `choices[0].message.content` is a JSON **string**; parse it before rendering the answer.

[![Sequence diagram: chat, top to bottom](/diary/assets/labs/openai-intro/1-chat-en.svg)](/diary/assets/labs/openai-intro/1-chat-en.svg)

<details><summary>Read the sequence as text</summary>

1. Question and relevant history
2. messages + JSON Schema
3. message.content: JSON string
4. Parse JSON and validate answer
5. Show result.answer in the browser

</details>

### Input and code

```js
// Server-side: openai.mjs
const response = await fetch("https://api.openai.com/v1/chat/completions", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: "Bearer " + apiKey,
  },
  body: JSON.stringify({
    model: "gpt-4.1-mini",
    messages: [{ role: "user", content: question }],
    response_format: { type: "json_schema", json_schema: {
      name: "chat_answer", strict: true,
      schema: {
        type: "object", properties: { answer: { type: "string" } },
        required: ["answer"], additionalProperties: false,
      },
    }},
  }),
});
const { choices } = await response.json();
const { answer } = JSON.parse(choices[0].message.content);
// Browser: render the validated server result with textContent.
```

### Example output

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "{\"answer\":\"Two cost 8,000 won.\"}"
      }
    }
  ]
}
```

## 2. Image: send a question and receipt photo together

Ask for just the date on the receipt. A single `user` message carries two content parts: the text and the image. The app converts the uploaded photo into a data URL.

[![Sequence diagram: image, top to bottom](/diary/assets/labs/openai-intro/2-image-en.svg)](/diary/assets/labs/openai-intro/2-image-en.svg)

<details><summary>Read the sequence as text</summary>

1. Question and receipt photo
2. content: text + image_url
3. Extracted date as answer
4. Show the validated date

</details>

### Input and code

[![Sample receipt dated 2026-12-09 with a total of KRW 12,000](/diary/assets/labs/openai-intro/receipt.jpg)](/diary/assets/labs/openai-intro/receipt.jpg)

```json
{
  "role": "user",
  "content": [
    {
      "type": "text",
      "text": "What date is printed on the receipt?"
    },
    {
      "type": "image_url",
      "image_url": {
        "url": "data:image/jpeg;base64,…"
      }
    }
  ]
}
```

### Example output

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "{\"answer\":\"The receipt is dated December 9, 2026.\"}"
      }
    }
  ]
}
```

## 3. Orchestration: order extraction, calculation, and display

This mode calls the model once. The model extracts the date, line amounts and printed total. The server adds ₩7,200 and ₩4,800 and compares the calculation with the printed total. Unreadable values are left unknown.

[![Sequence diagram: orchestration, top to bottom](/diary/assets/labs/openai-intro/3-orchestration-en.svg)](/diary/assets/labs/openai-intro/3-orchestration-en.svg)

<details><summary>Read the sequence as text</summary>

1. Photo and request to verify the total
2. Photo + receipt_fields schema
3. Date, line amounts and printed total
4. Validate values, add amounts, compare
5. Show the calculated and printed totals

</details>

### Input and code

```js
// lessons.mjs, after validating the model’s receipt_fields JSON
const extracted = { receipt_date: "2026-12-09",
  line_amounts: [7200, 4800], printed_total: 12000 };
const checked = verifyReceipt(extracted, today);
return { extracted, ...checked };
```

### Example output

```json
{
  "receipt_date": "2026-12-09",
  "printed_total": 12000,
  "calculated_total": 12000,
  "date_matches": true,
  "total_matches": true
}
```

## 4. Tool Calling: execute a requested function and return its result

The model requests `sum_amounts` with the values to add. The server runs the function and returns its result using the same call ID. In the next `messages` array, include the previous assistant tool call before the `role: "tool"` message.

[![Sequence diagram: tool-calling, top to bottom](/diary/assets/labs/openai-intro/4-tool-calling-en.svg)](/diary/assets/labs/openai-intro/4-tool-calling-en.svg)

<details><summary>Read the sequence as text</summary>

1. “Add 7,200 and 4,800 won”
2. ① Question + sum_amounts definition
3. tool_calls: call ID and arguments
4. Validate input, then add the amounts
5. ② Assistant call + tool result with same ID
6. Schema-matched answer and total
7. Check total and display the answer

</details>

### Input and code

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": null,
        "tool_calls": [
          {
            "id": "call_lab_1",
            "type": "function",
            "function": {
              "name": "sum_amounts",
              "arguments": "{\"amounts\":[7200,4800]}"
            }
          }
        ]
      }
    }
  ]
}
```

```js
// Server: append this after the assistant message with tool_calls.
const toolMessage = {
  role: "tool",
  tool_call_id: call.id,
  content: JSON.stringify({ total: 12000 }),
};
const nextMessages = [...messages, assistant, toolMessage];
```

### Example output

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "{\"answer\":\"The total is 12,000 won.\",\"total\":12000}"
      }
    }
  ]
}
```

## 5. Putting it together: verify a receipt and return structured JSON

Ask whether the receipt was issued today and whether the amount adds up. First, the model reads the photo and requests `verify_receipt`. The server checks the Korea date and total. The second model call uses the verified facts to write the required JSON. The server checks both the shape and the facts. The example fixes the date to 2026-12-09; the running app uses the actual Korea date.

[![Sequence diagram: receipt, top to bottom](/diary/assets/labs/openai-intro/5-receipt-en.svg)](/diary/assets/labs/openai-intro/5-receipt-en.svg)

<details><summary>Read the sequence as text</summary>

1. Receipt and date/total question
2. ① Image, question and verify_receipt
3. tool_calls: date, line amounts, printed total
4. Compare Korea date and calculated total
5. ② Matching tool result + final JSON Schema
6. Answer with date, totals and check results
7. Verify format and server facts, then display

</details>

### Input and code

```js
// The server uses this format for the final model response.
response_format: {
  type: "json_schema",
  json_schema: { name: "receipt_answer", strict: true, schema: receiptOutput }
}
```

### Example output

```json
{
  "answer": "The date and total match. The calculated total is 12,000 won.",
  "receipt_date": "2026-12-09",
  "printed_total": 12000,
  "calculated_total": 12000,
  "date_matches": true,
  "total_matches": true
}
```

### Official docs

[Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) · [Images and vision](https://developers.openai.com/api/docs/guides/images-vision) · [Function calling](https://developers.openai.com/api/docs/guides/function-calling) · [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
