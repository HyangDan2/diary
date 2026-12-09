---
title: "그림 다섯 장으로 보는 LLM 앱: 대화 · 사진 · 도구 · 루프"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "강의자료 대신 그림 다섯 장입니다. 모델은 이전 대화를 매번 다시 받고, 사진은 image_url로 함께 보내고, 도구 실행은 앱이 하고, 답이 나올 때까지 같은 과정을 반복합니다. 영수증 사진 하나로 끝까지 따라갑니다."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
layout: post
translationKey: notes-llm-app-in-five-chapters
---

강의자료가 어려운 건 원리가 어려워서가 아니라, 쉬운 말로 쓴 자료가 없어서입니다. 그림 다섯 장으로 정리했습니다.

예시는 두 개입니다. "오늘 며칠이고, 128 × 47은 얼마야?" 그리고 영수증 사진 한 장.

## 1장. Chat Completion — 이전 대화를 매번 함께 보냅니다

![앱이 이전 대화 전체를 매번 모델에 보내고, 모델은 다음 답변을 만듭니다](/diary/assets/images/2026-12-09-llm-app-01-chat-completion.png)

LLM은 대화를 기억하는 게 아니라, 앱이 이전 대화 전체를 매번 같이 보냅니다. 모델은 받은 대화만 보고 다음 답변을 만듭니다. 혼자서는 오늘 날짜도 모르고, 큰 수 계산(128 × 47)도 틀릴 수 있습니다.

## 2장. VLM `image_url` — 글자와 이미지를 함께 보냅니다

![content 안에 텍스트와 이미지를 같이 넣어 보냅니다](/diary/assets/images/2026-12-09-llm-app-02-vlm-image-url.png)

`content` 안에 텍스트(`text`)와 이미지(`image_url`)를 같이 넣습니다. 이미지는 웹 주소(`https://…`)나 Base64 데이터(`data:image/jpeg;base64,…`)를 그대로 보냅니다. 이미지까지 읽는 모델을 VL 모델이라고 합니다.

## 3장. Tool Calling — 실행은 모델이 아니라 앱

![모델은 필요한 도구의 이름과 값만 골라 요청하고, 실행은 앱이 합니다](/diary/assets/images/2026-12-09-llm-app-03-tool-calling.png)

모델은 직접 실행하지 않고, 필요한 도구의 이름과 값만 골라 앱에 요청합니다(`tool_calls`). 실제 실행(오늘 날짜 확인, 계산기 실행)은 앱이 맡습니다.

## 4장. Orchestration — 결과를 다시 넘기는 루프

![앱이 도구 실행 결과를 다시 모델에 넘기고, 추가 도구 호출이 없을 때까지 반복합니다](/diary/assets/images/2026-12-09-llm-app-04-orchestration.png)

앱이 도구 실행 결과를 다시 모델에 넘기고, 추가 도구 호출이 없을 때까지 이 과정을 반복합니다. 흐름은 요청 → 앱 실행 → 결과 전달 → 최종 답변입니다. 최대 반복 횟수·시간 제한 같은 안전장치는 앱이 겁니다.

## 5장. 다섯 단계가 이어지면 Agent 앱

![영수증 사진 읽기 → 오늘 날짜 조회 → 계산기 실행 → 최종 답변](/diary/assets/images/2026-12-09-llm-app-05-agent-app.png)

영수증 사진 읽기 → 오늘 날짜 조회 → 계산기 실행 → 최종 답변. 질문 하나가 들어왔을 때 위 네 가지가 한 흐름으로 이어집니다. 도구 실행과 반복은 모두 앱이 하고, 모델은 대화를 읽고 다음에 할 일을 정합니다.

그림 다섯 장이 전부입니다. 모델 안쪽 이야기는 [엔진 속을 들여다보기](/diary/posts/2026-11-18-llm-and-qwen-models/)에 있습니다.
