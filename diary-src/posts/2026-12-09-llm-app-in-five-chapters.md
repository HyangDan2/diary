---
title: "다섯 장 그림으로 보는 LLM 앱: 대화 · 사진 · 도구 · 루프"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "강의자료 대신 그림 다섯 장입니다. LLM은 대화를 통째로 다시 받고, 사진은 image_url로 같이 보내고, 도구는 앱이 실행하고, 답이 나올 때까지 루프가 돕니다. 영수증 사진 하나로 끝까지 따라갑니다."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
layout: post
translationKey: notes-llm-app-in-five-chapters
---

강의자료가 어려운 건 원리가 어려워서가 아니라, 쉬운 말로 쓴 자료를 못 만나서입니다. 그림 다섯 장으로 정리했습니다.

예시는 두 개입니다. "오늘 며칠이고, 128 × 47은 얼마야?" 그리고 영수증 사진 한 장.

## 1장. Chat Completion — 말만 잇는 두뇌

![앱이 대화 전체를 매번 모델에 보내고, 모델은 다음 말 하나를 씁니다](/diary/assets/images/2026-12-09-llm-app-01-chat-completion.png)

LLM은 기억하지 않습니다. 앱이 매번 대화 전체를 다시 보냅니다. 그래서 혼자서는 오늘 날짜도 모르고, 128 × 47 같은 계산도 틀릴 수 있습니다.

## 2장. VLM `image_url` — 사진을 같이 보내기

![content 안에 글자와 image_url을 나란히 넣어 보냅니다](/diary/assets/images/2026-12-09-llm-app-02-vlm-image-url.png)

`content`에 글자와 사진을 나란히 넣습니다. 사진은 인터넷 주소(`https://…`)로, 공개 주소가 없으면 글자로 포장한 데이터(`data:image/jpeg;base64,…`)로 보냅니다. 이걸 읽는 모델이 VL 모델입니다.

## 3장. Tool Calling — 쪽지로 부탁하기

![모델은 tool_calls 쪽지를 쓰고, 실제 실행은 앱이 합니다](/diary/assets/images/2026-12-09-llm-app-03-tool-calling.png)

모델은 시계도 계산기도 없습니다. "날짜 확인, 계산기 두드리기"를 써달라는 쪽지(`tool_calls`)만 씁니다. 실행은 앱이 합니다.

## 4장. Orchestration — 도는 루프

![앱이 도구를 실행해 결과를 다시 넣고, 도구 요청이 없을 때까지 반복합니다](/diary/assets/images/2026-12-09-llm-app-04-orchestration.png)

앱이 결과를 다시 모델에 넣고, 더 부를 도구가 없을 때까지 반복합니다. 멈추는 조건은 앱이 정합니다.

## 5장. 하나로 잇는 Agent 앱

![사진을 읽고, 날짜를 확인하고, 계산까지 해서 답하는 한 바퀴](/diary/assets/images/2026-12-09-llm-app-05-agent-app.png)

다섯 단계가 한 바퀴 돌면, 사진을 읽고 날짜를 확인해 계산까지 하는 앱이 됩니다. 모델은 머리, 앱은 손발입니다.

그림 다섯 장이 전부입니다. 어려운 건 없습니다. 모델 안쪽 이야기는 [엔진 속을 들여다보기](/diary/posts/2026-11-18-llm-and-qwen-models/)에 있습니다.
