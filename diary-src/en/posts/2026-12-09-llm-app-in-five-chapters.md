---
title: "An LLM App in Five Pictures: Chat, Photo, Tools, Loop"
date: 2026-12-09T09:00:00+09:00
category: Notes
summary: "Five pictures instead of lecture notes. The model gets the whole chat again each time, a photo rides along as an image_url, the app runs the tools, and a loop keeps going until the answer is ready. One receipt photo carries the whole thing."
tags: [llm, chat-completion, vlm, image-url, tool-calling, orchestration, agent, notes]
lang: en
translationKey: notes-llm-app-in-five-chapters
layout: post
---

The material is hard not because the idea is hard, but because hardly anyone writes it plainly. Here it is in five pictures.

Two examples: "What's today's date, and what's 128 × 47?" and one photo of a receipt.

## Chapter 1. Chat Completion — a brain that only talks

![The app sends the whole conversation every time; the model writes one next line](/diary/assets/images/en/2026-12-09-llm-app-01-chat-completion.png)

The model remembers nothing. The app re-sends the whole conversation every time. On its own it doesn't know today's date, and it can get 128 × 47 wrong.

## Chapter 2. VLM `image_url` — sending a photo along

![content holds the words and the image_url side by side](/diary/assets/images/en/2026-12-09-llm-app-02-vlm-image-url.png)

`content` carries the words and the photo side by side. The photo travels as a web address (`https://…`), or as text-packed data (`data:image/jpeg;base64,…`) when there is no public link. A model that reads both is a VL model.

## Chapter 3. Tool Calling — asking with a note

![The model writes a tool_calls note; the app is what actually runs it](/diary/assets/images/en/2026-12-09-llm-app-03-tool-calling.png)

The model has no clock and no calculator. It only writes a note asking for the date and the calculator (`tool_calls`). The app does the running.

## Chapter 4. Orchestration — the loop

![The app feeds the result back and repeats until no tool is left to call](/diary/assets/images/en/2026-12-09-llm-app-04-orchestration.png)

The app puts the result back into the model and repeats until there is no more tool to call. The app decides when to stop.

## Chapter 5. One loop, and that is an Agent app

![It reads the photo, checks the date, does the maths, then answers](/diary/assets/images/en/2026-12-09-llm-app-05-agent-app.png)

Five steps going around once make an app that reads a photo, checks the date and does the maths. The model is the head; the app is the hands.

That is all five pictures. Nothing harder than that. The engine itself is in [Under the Hood](/diary/en/posts/2026-11-18-llm-and-qwen-models/).
