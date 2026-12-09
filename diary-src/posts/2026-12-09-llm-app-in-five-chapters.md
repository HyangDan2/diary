---
title: "OpenAI로 LLM 앱 만들기: 질문부터 도구 호출까지"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "채팅, 사진 입력, 작업 순서, 도구 호출을 실제 OpenAI 요청·응답으로 따라간다. 영수증 한 장을 검산하며 브라우저·서버·모델이 맡는 일을 다이어그램으로 확인한다."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
layout: post
translationKey: notes-llm-app-in-five-chapters
---

질문을 적고 사진을 올린 뒤, 답이 화면에 나오기까지 무슨 일이 일어날까? 작은 영수증 앱 하나로 따라가 본다. 코드가 어디로 데이터를 보내는지 헷갈리면 그림을 **위에서 아래로** 읽으면 된다. 화살표는 데이터가 이동하는 방향이고, 가운데 초록 상자는 서버 안에서 직접 하는 작업이다.

이 글의 JSON과 화면 결과는 강의용 모의 응답으로 검증한 예시다. 다운로드한 앱은 키를 설정하면 OpenAI에 실제 요청한다. 사진은 가상 영수증이며 긴 Base64와 일부 공통 필드는 읽기 쉽게 생략했다.

[Node.js 실습 앱 ZIP 받기](/diary/assets/labs/openai-intro/openai-llm-lab.zip)

Node.js 22 이상에서 ZIP을 풀고, 앱 폴더의 `.env`에 본인의 `OPENAI_API_KEY`를 넣는다. `node --env-file=.env server.mjs`로 실행하고 `http://127.0.0.1:8787/`을 연다. 키는 브라우저 코드나 GitHub에 넣지 않는다. 실제 요청에는 API 사용료가 발생할 수 있다.

## 1. Chat: 질문을 보내고 답을 화면에 표시하기

“샌드위치 한 개가 4,000원이야. 두 개면 얼마야?”를 입력한다. 서버는 `messages`에 질문을 넣고 OpenAI에 보낸다. 이어서 질문하면 답에 필요한 앞 대화도 넣을 수 있다. `choices[0].message.content`는 JSON **문자열**이라 앱 화면에 표시하기 전에 파싱한다.

[![Chat · 질문이 답변으로 돌아오는 순서](/diary/assets/labs/openai-intro/1-chat-ko.svg)](/diary/assets/labs/openai-intro/1-chat-ko.svg)

<details><summary>처리 순서 텍스트로 읽기</summary>

1. 질문 + 앞 대화
2. messages + JSON Schema
3. message.content · 답변 JSON 문자열
4. 파싱하고 answer 검증
5. result.answer · 화면에 답 표시

</details>

### 입력과 코드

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

### 응답 예시

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "{\"answer\":\"두 개면 8,000원이에요.\"}"
      }
    }
  ]
}
```

## 2. Image: 질문과 영수증 사진을 함께 보내기

사진 한 장에서 날짜만 읽어 달라고 한다. `user` 메시지의 `content`에 질문과 사진을 나란히 넣는다. 실제 앱은 업로드한 사진을 데이터 URL로 만든다.

[![Image · 사진과 질문이 함께 들어가는 순서](/diary/assets/labs/openai-intro/2-image-ko.svg)](/diary/assets/labs/openai-intro/2-image-ko.svg)

<details><summary>처리 순서 텍스트로 읽기</summary>

1. 질문 + 영수증 사진
2. content에 text + image_url
3. 사진 속 날짜를 answer로 반환
4. 검증한 answer · 화면에 날짜 표시

</details>

### 입력과 코드

[![실습용 가상 영수증 사진: 날짜 2026-12-09, 합계 12,000원](/diary/assets/labs/openai-intro/receipt.jpg)](/diary/assets/labs/openai-intro/receipt.jpg)

```json
{
  "role": "user",
  "content": [
    {
      "type": "text",
      "text": "영수증에 적힌 날짜만 알려줘."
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

### 응답 예시

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "{\"answer\":\"영수증 날짜는 2026년 12월 9일이에요.\"}"
      }
    }
  ]
}
```

## 3. Orchestration: 판독·계산·표시 순서를 앱에서 정하기

이 단계의 모델 호출은 한 번이다. 모델은 보이는 날짜, 품목별 금액, 인쇄 합계만 읽는다. 서버가 7,200원과 4,800원을 더하고 인쇄 합계와 비교한다. 미확인 값은 억지로 채우지 않는다.

[![Orchestration · 앱이 정한 순서로 처리하기](/diary/assets/labs/openai-intro/3-orchestration-ko.svg)](/diary/assets/labs/openai-intro/3-orchestration-ko.svg)

<details><summary>처리 순서 텍스트로 읽기</summary>

1. 영수증 사진과 검산 요청
2. 사진 + receipt_fields 출력 규칙
3. 날짜 · 품목별 금액 · 인쇄 합계
4. 판독값 검증 → 합계 계산 → 비교
5. 날짜·계산 합계·인쇄 합계 표시

</details>

### 입력과 코드

```js
// lessons.mjs, after validating the model’s receipt_fields JSON
const extracted = { receipt_date: "2026-12-09",
  line_amounts: [7200, 4800], printed_total: 12000 };
const checked = verifyReceipt(extracted, today);
return { extracted, ...checked };
```

### 응답 예시

```json
{
  "receipt_date": "2026-12-09",
  "printed_total": 12000,
  "calculated_total": 12000,
  "date_matches": true,
  "total_matches": true
}
```

## 4. Tool Calling: 모델의 요청을 실행하고 결과 돌려주기

모델은 `sum_amounts`라는 함수 이름과 더할 값을 요청한다. 서버가 실제로 더하고, 그 값을 같은 호출 ID로 돌려준다. 다음 요청의 `messages`에는 이전 assistant의 도구 요청 뒤에 `role: "tool"` 메시지가 와야 한다.

[![Tool Calling · 모델의 요청을 앱이 실행하는 순서](/diary/assets/labs/openai-intro/4-tool-calling-ko.svg)](/diary/assets/labs/openai-intro/4-tool-calling-ko.svg)

<details><summary>처리 순서 텍스트로 읽기</summary>

1. “7,200원과 4,800원을 더해 줘”
2. ① 질문 + sum_amounts 도구 정의
3. tool_calls · 호출 ID와 arguments
4. 입력 확인 → 앱이 12,000원 계산
5. ② assistant 호출 + 같은 ID의 tool 결과
6. 스키마에 맞춘 answer + total
7. 계산값 일치 확인 → 답 표시

</details>

### 입력과 코드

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

### 응답 예시

```json
{
  "choices": [
    {
      "message": {
        "role": "assistant",
        "content": "{\"answer\":\"합계는 12,000원이에요.\",\"total\":12000}"
      }
    }
  ]
}
```

## 5. 종합 예시: 날짜와 합계를 검증해 정해진 JSON으로 답 받기

“오늘 산 거야? 적힌 합계 맞아?”라고 묻는다. 첫 호출에서 모델이 사진을 읽고 `verify_receipt`를 요청한다. 서버가 한국 날짜와 합계를 검증한다. 두 번째 호출에서 모델은 그 결과를 사용해 지정된 JSON으로 답한다. 서버는 응답 형식과 날짜·금액이 실제 계산값과 일치하는지 확인한다. 이 예시의 날짜는 2026-12-09로 고정했고 실제 앱은 실행 당일을 쓴다.

[![종합 예시 · 사진부터 최종 답변까지](/diary/assets/labs/openai-intro/5-receipt-ko.svg)](/diary/assets/labs/openai-intro/5-receipt-ko.svg)

<details><summary>처리 순서 텍스트로 읽기</summary>

1. 영수증 사진 + ‘오늘 산 건지, 합계 맞는지’ 질문
2. ① 사진·질문 + verify_receipt 도구 정의
3. tool_calls · 읽은 날짜 / 품목 금액 / 인쇄 합계
4. 한국 날짜·계산 합계를 사진 속 값과 비교
5. ② 같은 ID의 tool 결과 + 결과 JSON Schema
6. answer + 날짜·금액·일치 여부
7. 형식 검증 + 서버가 계산한 값 대조 → 표시

</details>

### 입력과 코드

```js
// The server uses this format for the final model response.
response_format: {
  type: "json_schema",
  json_schema: { name: "receipt_answer", strict: true, schema: receiptOutput }
}
```

### 응답 예시

```json
{
  "answer": "영수증 날짜와 합계가 맞아요. 계산한 합계는 12,000원이에요.",
  "receipt_date": "2026-12-09",
  "printed_total": 12000,
  "calculated_total": 12000,
  "date_matches": true,
  "total_matches": true
}
```

### 공식 문서

[Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) · [Images and vision](https://developers.openai.com/api/docs/guides/images-vision) · [Function calling](https://developers.openai.com/api/docs/guides/function-calling) · [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
