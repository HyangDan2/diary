---
title: "Frontend basics for vibe coders: four practice slides"
date: 2026-12-09T10:20:00+09:00
category: Notes
summary: "Grid and Flex, badges and dropdowns, modals and scrims, responsive layouts. Learn to name the changes you want in one small photo editor."
tags: [css, ui, components, layout, responsive, design-tokens, notes]
lang: en
translationKey: notes-css-ui-components-four-chapters
layout: post
labSlides: true
uiLab: true
---

“You know the window that dims everything behind it?” That is close enough for a conversation, but dimming the background and blocking interaction are two different jobs. For vibe coding, you only need enough shared vocabulary to say **what to change and what should stay the same**.

Here are four pieces of a photo editor. You can try the format dropdown and the modal right on this page.

## 1. Lay out a screen with Grid and Flex

**See it in an example**: Split a photo editor into a tools area and a workspace, and place the Crop and Rotate buttons in one row.

Grid helps when the tool area and workspace belong in separate columns. Flex is a good starting point for a row of buttons. **Padding** is inside a box, **gap** separates its children, and **margin** is outside the element. Those names make “reduce the spacing” a precise request.

<figure class="lab-slide" id="lab-01">
<figcaption><span class="lab-slide__id">Practice slide 01</span><h3 class="lab-slide__title">Two columns and one row of buttons</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>.demo-layout {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr);
  gap: 8px;
  padding: 8px;
}
.demo-toolbar { display: flex; gap: 8px; }</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">Try it</strong><div class="lab-slide__demo"><div class="demo-layout"><aside>Tools</aside><div class="demo-toolbar"><button type="button" aria-disabled="true">Crop</button><button type="button" aria-disabled="true">Rotate</button></div></div></div></section>
</div>
<p class="lab-slide__takeaway">Example request: “Keep two columns. Leave 8px between buttons and 8px inside the workspace.”</p>
</figure>

## 2. Show status with a badge and pick a value with a dropdown

**See it in an example**: Leave the Draft badge alone and change only the file format from PNG to SVG.

A **badge** displays a status. If “Draft” should do nothing, it need not be a button. **Dropdown** describes how something opens. Use a `select` for a setting such as PNG versus SVG; use a menu for actions such as Duplicate or Delete. A **button** runs an action.

<figure class="lab-slide" id="lab-02">
<figcaption><span class="lab-slide__id">Practice slide 02</span><h3 class="lab-slide__title">Change the format; watch the badge</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>&lt;span class=&quot;demo-badge&quot;&gt;Draft&lt;/span&gt;
&lt;label for=&quot;lab-format&quot;&gt;File format&lt;/label&gt;
&lt;select id=&quot;lab-format&quot;&gt;
  &lt;option&gt;PNG&lt;/option&gt;
  &lt;option&gt;SVG&lt;/option&gt;
&lt;/select&gt;
&lt;output id=&quot;lab-format-result&quot;&gt;PNG&lt;/output&gt;

// JS
const format = document.querySelector("#lab-format");
const formatResult = document.querySelector("#lab-format-result");
format.addEventListener(&quot;change&quot;, () =&gt; {
  formatResult.value = format.value;
});</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">Try it</strong><div class="lab-slide__demo"><span class="demo-badge">Draft</span><div class="lab-slide__controls"><label for="lab-format">File format</label><select id="lab-format"><option>PNG</option><option>SVG</option></select></div><p>Selected: <output id="lab-format-result" class="demo-format-result" for="lab-format">PNG</output></p></div></section>
</div>
<p class="lab-slide__takeaway">Choose SVG. The selected value changes and the Draft badge stays put. Example request: “Use a format dropdown and a non-clickable Draft status badge.”</p>
</figure>

## 3. Block background interaction with a modal and dim the screen with a scrim

**See it in an example**: Open Export settings in a modal, press Escape, and watch focus return to the original button.

A **modal** pauses interaction with the page behind it. The translucent layer that dims the page is the **scrim**. Here, native `dialog.showModal()` blocks background interaction and `::backdrop` sets the colour. The modal should close with Escape or Close, then return focus to its opener.

<figure class="lab-slide" id="lab-03">
<figcaption><span class="lab-slide__id">Practice slide 03</span><h3 class="lab-slide__title">Open settings, see the scrim, then close</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>&lt;button id=&quot;lab-open-settings&quot;&gt;Open settings&lt;/button&gt;
&lt;dialog id=&quot;lab-settings&quot;&gt;
  &lt;form method=&quot;dialog&quot;&gt;
    &lt;button autofocus&gt;Close&lt;/button&gt;
  &lt;/form&gt;
&lt;/dialog&gt;

/* CSS */
#lab-settings::backdrop {
  background: rgb(16 13 29 / 58%);
}

// JS
const openSettings = document.querySelector("#lab-open-settings");
const settings = document.querySelector("#lab-settings");
openSettings.addEventListener(&quot;click&quot;, () =&gt;
  settings.showModal());
settings.addEventListener(&quot;close&quot;, () =&gt;
  openSettings.focus());</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">Try it</strong><div class="lab-slide__demo"><button id="lab-open-settings" type="button" aria-haspopup="dialog">Open settings</button><dialog id="lab-settings" class="demo-dialog" aria-labelledby="lab-settings-title"><h4 id="lab-settings-title">Export settings</h4><p>This sample dialog shows Export settings. Close it before using the background page again.</p><form method="dialog"><button autofocus>Close</button></form></dialog></div></section>
</div>
<p class="lab-slide__takeaway">Example request: “Open settings in a modal, block the toolbar while it is open, and return focus to Open settings when I press Escape.”</p>
</figure>

## 4. Move secondary buttons into a menu when space gets tight

**See it in an example**: Move Sort and Filter under More, and keep Export visible at both widths.

A **breakpoint** is the width at which layout changes. This example measures the toolbar container instead of guessing a device type. When it shrinks, put Sort and Filter behind one dropdown and keep Export. Save ellipsis for labels, not for controls the user still needs.

<figure class="lab-slide" id="lab-04">
<figcaption><span class="lab-slide__id">Practice slide 04</span><h3 class="lab-slide__title">Compare wide and narrow containers</h3></figcaption>
<div class="lab-slide__grid">
<section class="lab-slide__box"><strong class="lab-slide__label">Code</strong><pre><code>.demo-frame { container-type: inline-size; }
.demo-more { display: none; }
@container (max-width: 215px) {
  .demo-secondary { display: none; }
  .demo-more { display: inline-block; }
}</code></pre></section>
<section class="lab-slide__box"><strong class="lab-slide__label">Try it</strong><div class="lab-slide__demo"><p>Wide container</p><div class="demo-frame "><div class="demo-commands"><button class="demo-secondary" type="button" aria-disabled="true">Sort</button><button class="demo-secondary" type="button" aria-disabled="true">Filter</button><select class="demo-more" aria-label="More"><option>More</option><option>Sort</option><option>Filter</option></select><button type="button" aria-disabled="true">Export</button></div></div><p>Narrow container</p><div class="demo-frame demo-frame--narrow"><div class="demo-commands"><button class="demo-secondary" type="button" aria-disabled="true">Sort</button><button class="demo-secondary" type="button" aria-disabled="true">Filter</button><select class="demo-more" aria-label="More"><option>More</option><option>Sort</option><option>Filter</option></select><button type="button" aria-disabled="true">Export</button></div></div></div></section>
</div>
<p class="lab-slide__takeaway">Example request: “On narrow screens, move Sort and Filter under More and keep Export available.” The 215px cutoff belongs to this example only.</p>
</figure>

[More UI and CSS terms](/diary/en/posts/2026-11-20-web-ui-css-layout-glossary/).
