---
title: "When a mobile toolbar cuts off its last button"
date: 2026-12-09T10:20:00+09:00
category: Notes
summary: "At 390px, a long filename pushes Export off screen. Here are four checks for the same editor: layout, spacing, focus, and what to keep visible."
tags: [css, ui, components, layout, responsive, design-tokens, notes]
lang: en
translationKey: notes-css-ui-components-four-chapters
layout: post
---

A toolbar can look fine on a desktop and lose its **Export** button on a phone. Put a long filename in the editor and the button may be pushed off the right edge. Before shrinking the text or hiding horizontal overflow, decide which element is supposed to give up space.

Here is the order I would check in a sample editor. The numbers in the diagrams are examples, not defaults for every screen.

## 1. Grid for the workspace, Flex for the toolbar

Use Grid for the sidebar and workspace. Giving the workspace a `minmax(0, 1fr)` track lets it shrink even when its contents are wide. Inside the toolbar, let the filename take the remaining space and keep the Export button at its natural width.

```css
.toolbar { display: flex; align-items: center; gap: 8px; }
.file-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.export-button { flex: none; }
```

Truncate the label, not the filename. Keep the full name available in the editor or file details. Only adjust outer spacing once the right element is shrinking.

[![Grid divides the workspace and Flex arranges the controls in one row](/diary/assets/images/en/2026-12-09-css-ui-1-layout.png)](/diary/assets/images/en/2026-12-09-css-ui-1-layout.png)

## 2. Is the space inside the button or between buttons?

Use `padding` inside a button, `gap` between buttons, and `margin` between the toolbar and another block. A 44px border-box button with 10px padding and a 1px border on each side has 22px left for its contents. Check that arithmetic before shrinking an icon.

For colour, give the workspace and button surfaces different roles such as `--bg` and `--surface`. The dark-theme change belongs in the token values, rather than in scattered overrides for individual buttons.

[![The layers of the box model and examples of colour, radius and elevation tokens](/diary/assets/images/en/2026-12-09-css-ui-2-box-tokens.png)](/diary/assets/images/en/2026-12-09-css-ui-2-box-tokens.png)

## 3. Keep focus visible without moving the row

Changing a 1px border to 3px on focus can change the arrangement around a button. Leave its border width alone and give `:focus-visible` an outline. If Export opens a modal, check that closing it returns keyboard focus to Export. An icon-only button still needs an accessible name.

[![The parts of a button, card, input and modal](/diary/assets/images/en/2026-12-09-css-ui-3-components.png)](/diary/assets/images/en/2026-12-09-css-ui-3-components.png)

## 4. Find the width where it stops fitting

Start at 390px and work down to 320px. Try a long filename, real localised labels, and larger text. When room runs out, move secondary actions into **More** before hiding the control that completes the job. Use the width where that change becomes necessary as the breakpoint.

[![An example of how columns and navigation change with width](/diary/assets/images/en/2026-12-09-css-ui-4-responsive.png)](/diary/assets/images/en/2026-12-09-css-ui-4-responsive.png)

That gives a useful acceptance check: **At 390px, only the filename truncates. Export stays visible, and tabbing through the toolbar does not move the buttons.** For viewport height and safe areas, see the [UI and CSS glossary](/diary/en/posts/2026-11-20-web-ui-css-layout-glossary/).
