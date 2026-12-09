---
title: "An LLM App in Five Pictures: Chat, Photo, Tools, Loop"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "Five pictures instead of lecture notes. The model gets the previous conversation again every time, a photo rides along as an image_url, the app runs the tools, and the same steps repeat until the answer is ready. One receipt photo carries the whole thing."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
lang: en
translationKey: notes-llm-app-in-five-chapters
layout: post
---

The material is hard not because the idea is hard, but because few people write it plainly. Here it is in five pictures.

Two examples: "What's today's date, and what's 128 × 47?" and one photo of a receipt.

## Chapter 1. Chat Completion — the previous conversation, sent again

![The app sends the whole previous conversation every time; the model writes the next reply](/diary/assets/images/en/2026-12-09-llm-app-01-chat-completion.png)

The model doesn't remember the conversation; the app sends the whole previous conversation along every time. The model only sees what it was sent and writes the next reply. On its own it doesn't know today's date, and it can get a large multiplication (128 × 47) wrong.

## Chapter 2. VLM `image_url` — text and image together

![content holds the text and the image_url side by side](/diary/assets/images/en/2026-12-09-llm-app-02-vlm-image-url.png)

`content` holds the text (`text`) and the image (`image_url`) side by side. The image goes in as a web address (`https://…`) or as Base64 data (`data:image/jpeg;base64,…`), unchanged. A model that reads the image too is a VL model.

## Chapter 3. Tool Calling — the app runs it, not the model

![The model picks the tool name and values; the app is what actually runs it](/diary/assets/images/en/2026-12-09-llm-app-03-tool-calling.png)

The model executes nothing. It picks the tool name and values it needs and asks the app (`tool_calls`). The actual running — checking today's date, hitting the calculator — is the app's job.

## Chapter 4. Orchestration — a loop that passes results back

![The app passes the result back and repeats until no tool call is left](/diary/assets/images/en/2026-12-09-llm-app-04-orchestration.png)

The app passes the tool result back to the model and repeats until there are no more tool calls. The order is request → app run → result → final answer. Guards like a maximum number of rounds or a time limit are the app's to set.

## Chapter 5. Five steps, one Agent app

![Read the receipt, look up the date, run the calculator, answer](/diary/assets/images/en/2026-12-09-llm-app-05-agent-app.png)

Read the receipt → look up the date → run the calculator → answer. One question in, and those four steps run as one flow. Running tools and repeating is all the app; the model reads the conversation and decides the next step.

That is all five pictures. The engine itself is in [Under the Hood](/diary/en/posts/2026-11-18-llm-and-qwen-models/).
