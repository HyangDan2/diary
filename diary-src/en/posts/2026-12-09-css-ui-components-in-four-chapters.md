---
title: "CSS, UI, and Components in Four Diagrams"
date: 2026-12-09T10:20:00+09:00
category: Notes
summary: "Making one screen needs less CSS than it looks. Four diagrams — the skeleton, the box and its tokens, the components, the responsive fold — with two or three lines each."
tags: [css, ui, components, layout, responsive, design-tokens, notes]
lang: en
translationKey: notes-css-ui-components-four-chapters
layout: post
---

Earlier I wrote the [web UI, CSS and layout glossary](/diary/en/posts/2026-11-20-web-ui-css-layout-glossary/) in eight groups. It works as a dictionary, but it is long to keep open while drawing a new screen.

So this is the same material as four diagrams. Two or three lines each.

## 1. The skeleton — Grid · Flex · spacing

A topbar, a rail, a main area and a utility bar cover most screens. Inside main, Grid decides the cells; a single row — a toolbar, a line of buttons — is Flex sharing what is left. There are only three kinds of space. Margin outside, Padding inside, Gap between children.

[![Topbar, rail, main and utility bar, with Grid, Flex and the 24, 20 and 16 spaces](/diary/assets/images/en/2026-12-09-css-ui-1-layout.png)](/diary/assets/images/en/2026-12-09-css-ui-1-layout.png)

*Gap only sits between children. Padding 20 inside the card, Gap 16 between cards.*

## 2. The box and its tokens — Color · Radius · Shadow

The width includes the border (`box-sizing: border-box`). Outside in: space, border, space, content. Colours are not hex in the code — they are `--bg`, `--surface`, `--text`, `--accent`. Four radii and three shadow steps are enough.

[![The four layers of the box model, colour tokens, radii and elevation steps](/diary/assets/images/en/2026-12-09-css-ui-2-box-tokens.png)](/diary/assets/images/en/2026-12-09-css-ui-2-box-tokens.png)

*Name tokens by role. `--accent` outlives `--purple-500`.*

## 3. Component anatomy — Button · Card · Input · Modal

A button is padding and radius; its states change colour and shadow, never size. A card is title, body and action with one padding value. An input is 44px tall with 16px text, and focus is a ring rather than a thicker border. A modal is a scrim, a rounded corner and the highest shadow.

[![Button, card, input and modal: internal padding and the states inside](/diary/assets/images/en/2026-12-09-css-ui-3-components.png)](/diary/assets/images/en/2026-12-09-css-ui-3-components.png)

*States move colour and shadow. The box stays the same size.*

## 4. Responsive — Mobile ↔ Desktop

As the width shrinks, three columns become two, then one. The rail becomes a drawer, and the top navigation moves to a bottom bar. The breakpoint is not a device name — it is the width where the layout breaks. 1024px and 640px cover most of it.

[![Desktop, tablet and mobile: how columns and navigation fold](/diary/assets/images/en/2026-12-09-css-ui-4-responsive.png)](/diary/assets/images/en/2026-12-09-css-ui-4-responsive.png)

*Devices multiply; widths do not. Two breakpoints, two rules.*

With names for the parts, the notes get shorter. "Gap 16 between cards, shadow 2" is the whole fix.
