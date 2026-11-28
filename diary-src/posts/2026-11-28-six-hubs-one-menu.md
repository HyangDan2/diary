---
title: "Six Hubs, One Menu: Sync the Catalog Instead of Copying It"
date: 2026-11-28T22:10:00+09:00
category: Architecture
summary: "Six sites under one domain were each maintaining a hand-written list of apps and games. The list drifted the day a new product shipped. One 205-line script, served from the domain root, now rewrites the Apps and Play menus from the two JSON catalogues the hubs already publish — and leaves the built markup untouched when the fetch fails."
tags: [navigation, catalog, architecture, github-pages, javascript, web-hq]
lang: en
layout: post
---

Six sites live under `hyangdan2.github.io`: Web-HQ, ApplicationHub, GameHub, TechnicalHub, HD2's Diary and InformationHub. Each has the same header contract — `Web-HQ · Apps · Play · Tech · Diary · Info · About` on desktop, the same list folding into a right-hand drawer on mobile — and each carried its own copy of what belongs in the Apps and Play menus.

Today a new product, Statelia, went into `ApplicationHub/data/apps.json`. The hub card appeared on the next build. The six hub menus did not, because they are HTML, written by hand, in six repositories at once.

That is the whole problem in one sentence: **the catalogues were data, and the menus were copies of the data.** Copies drift, and the drift is invisible until someone looks at two screens side by side.

![The Apps menu on Web-HQ after the change: twelve published apps, in catalogue order, with a scroll thumb because the list is longer than the panel](/diary/assets/images/2026-11-28-nav-apps-menu.png)

## Three decisions

**One file, served from the domain root.** `nav-catalog.js` lives in `HyangDan2/HyangDan2.github.io` and is reachable from every hub at `https://hyangdan2.github.io/nav-catalog.js`. One origin means one copy in the browser cache, and one place to fix a bug.

**The JSON catalogues are the only source.** `ApplicationHub/data/apps.json` and `GameHub/data/games.json` already drive the hub grids and already pass schema validation. The menu now reads the same files:

| Menu | Source | Rule | Result |
| --- | --- | --- | --- |
| Apps | `ApplicationHub/data/apps.json` | `status === "published"` | 12 |
| Play | `GameHub/data/games.json` | `status !== "draft"` | 4 |

Ordering is the same as the hubs': `sortOrder`, then `id` as the tiebreak. Statelia and DOS Player share `sortOrder: 35`, so `dos-player` sorts before `statelia` — the menu and the grid agree without either knowing about the other.

**The built markup stays, and is what everyone sees until the network says otherwise.** Every hub already ships a complete static menu. The script replaces those links only after a fetch has returned a catalogue it can trust. A blocked request, an offline visit, a CI browser run with no route to the internet, or GitHub Pages serving a stale asset all end at the same place: the page as built.

## How it runs

The script is 205 lines of ES5-flavoured JavaScript in an IIFE, and most of it is about not being noticed.

```js
var cached = readCache();                    // sessionStorage, 5 minutes, one key per origin
if (cached) { apply(cached.apps, cached.play); return; }

var appsRequest = fetchJson(APPS_URL).then(...);   // credentials: 'omit', 6s AbortController
var playRequest = fetchJson(GAMES_URL).then(...);

Promise.allSettled([appsRequest, playRequest]).then(function (results) {
  // one catalogue failing still updates the other; both must succeed to be cached
});
```

The contract it writes into is class-based, because that is what all six hubs already share:

| Where | Selector |
| --- | --- |
| Desktop dropdown | `[data-nav-group="apps"] .nav-dropdown-panel a.nav-dropdown-link` and the same for `play` |
| Mobile drawer | `[data-drawer-group="apps"] .drawer-sub-inner a.drawer-subitem` and the same for `play` |
| Optional count | `[data-nav-catalog-count="apps"]`, `[data-nav-catalog-count="play"]` |

A few smaller decisions came out of using it:

- **It clones an existing anchor** instead of building one from scratch, so each hub keeps its own markup shape, icon span and classes. The script never guesses at styling.
- **The current page marks itself.** A link whose URL matches `location.pathname` gets `.is-current` and `aria-current="page"` — the classes the hubs' drawers already use, so the highlight a reader expects survives the menu being rewritten.
- **Longer than five links, and the panel scrolls.** `is-scroll` is toggled by count; that is why the screenshot above has a thumb. Twelve apps do not fit a panel that stops at about 230px.
- **Local previews are untouched.** Unless the host is `hyangdan2.github.io` or the URL carries `?navcatalog=force`, the script returns before it does anything. CI screenshots and `file://` previews keep the committed markup, which is what makes browser tests stable.

## Rolling it out

The same two lines went into six places, and every hub had a different place to put them:

| Repository | Commit | What changed |
| --- | --- | --- |
| `HyangDan2.github.io` (Web-HQ) | `6959010` | `nav-catalog.js` + script tag on `/` and `/about/` |
| `ApplicationHub` | `e77a2e3` | script tag in `scripts/build.mjs` (one template, no page edits) |
| `GameHub` | `633a287` | script tag + the menu test learned the twelfth app |
| `TechnicalHub` | `d5e8273` | hub page and the profile layout |
| `InformationHub` | `570d36f` | base template + 64 rebuilt pages |
| `HD2's Diary` | `1c3f03c` | base template + 38 rebuilt files, and Statelia added to the static fallback |

GameHub's browser test needed a change, and it is a useful reminder of what did *not* change. The spec holds an `APPS_MENU` table of every expected label and URL, and it had to gain Statelia; the comments that said "11 apps" now say 12, and the assertion that the panel stays inside a five-row window (client height at most 230px) is unchanged. The fallback list is still a list somebody maintains — the test is what keeps it honest against the catalogue.

## Verification

Six live pages, one request each, checking for the script tag and then fetching the script itself:

| Hub | HTTP | `nav-catalog.js` reference |
| --- | --- | --- |
| `/` (Web-HQ) | 200 | 1 |
| `/ApplicationHub/` | 200 | 1 |
| `/GameHub/` | 200 | 1 |
| `/TechnicalHub/` | 200 | 1 |
| `/diary/` | 200 | 1 |
| `/InformationHub/` | 200 | 1 |

`https://hyangdan2.github.io/nav-catalog.js` returns 200 and 8,136 bytes. On the live Web-HQ page the Apps dropdown produced the twelve titles in catalogue order, Statelia in the fifth position where its `sortOrder` puts it.

## What this costs

Honesty about a fallback: the static menus still exist, so adding an app still means editing six lists if you care about the first paint before the fetch, or about the offline case. The script makes drift *less likely* and *visible*, not impossible.

The other costs are small and worth naming:

- **Up to five minutes of staleness.** `sessionStorage` holds the last good pair of lists for five minutes across all six hubs, which is deliberately longer than a page visit and shorter than a work session.
- **A rewritten menu is not in the HTML.** Anything that parses the page without running scripts — a crawler, a link checker scraping markup — sees the last committed fallback list, not the catalogue.
- **Caching needs both catalogues.** If one request fails, the other still updates the page, but nothing is cached, so the next page tries again. Half a cached menu is worse than a fresh attempt.

## What I learned

- **A catalogue that gets copied becomes a snapshot.** The JSON was already the truth for the hub grid; the menus were a comment on an older version of that truth. Pointing the menus at the source removed a whole class of "why is this missing here" bug.
- **The fallback is the feature.** Without the static markup, one failed fetch would leave six sites with an empty navigation. Because the markup is complete, the script can be purely additive — and additive code is what can be rolled out to six repositories on the same day.
- **Put the shared file at the root of the origin, not in a shared package.** These are six independent static sites with no build in common. A URL is the only dependency they can all take without a toolchain.
- **A rendered menu is a contract, not a list.** The moment six pages render from one source, the class names and `data-` attributes become the API. That contract already existed; this work just started using it.
