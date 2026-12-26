# Aesthetic pass: design

Date: 2026-12-25. Status: approved by the owner on 2026-12-25, after the clickable mockup below.
Builds on: `2026-12-23-microlearning-feed-design.md` (the product) and the approved visuals:
- Card looks mockup: artifact 5d915161-8ad2-4f32-b840-bc69389d2b74.
- Drawing gallery, 59 drawings, all kept: artifact bfc326b4-9a65-454f-a095-57a346ba054d. Its source is `docs/superpowers/specs/reference/drawings-gallery.html`.
- New look mockup, approved: artifact e9b0263c-b7d1-4ac4-b010-f4532860f936. Its source, without the card data and with the drawing code left out, is `docs/superpowers/specs/reference/new-look-mockup.html`. Its CSS values are the approved ones.

## 1. Intent and why

The app works and the owner uses it. It still looks like a plain prototype: flat colored cards with a big word and a gray circle. He wants it to feel like a premium Apple app, so that opening it is as pleasant as opening Instagram. In his words: "very iOS oriented, very apple style, with liquid glass and matte textures... the design of the card fits the theme, subject of the card."

Success looks like this. Every card has art that matches what the card is about. The controls look like Apple's glass. The feed stays smooth on his iPhone. Nothing costs more than his Claude Max plan already covers.

## 2. Goals

- **Full-screen cards with art.** Each card shows one drawing from the approved menu of 59, chosen to fit the card's content.
- **The night run picks the drawing.** It reads a short menu (drawing name plus what it fits) and tags each card. When nothing fits, the card gets a general backdrop.
- **Variety in the backdrops.** 12 general backdrops, each in 4 colors (tone, accent, chrome, glass): 48 combinations. The card keeps its topic color, and the variety is in the objects.
- **A look per topic family.** The type style follows the topic, as in the mockup: Numeric (mono numbers) for tech, Editorial (heavy) for business, Soft (rounded) for mind, Gallery (italic serif) for culture. Any card whose drawing is a history drawing gets the Archive look (serif, old-style numbers).
- **Frosted glass and matte grain.** Real background blur on the floating controls (top pill, settings button, the rail, the chip, toasts, the sheet's close button, the swipe buttons), plus a fine grain on every card.
- **Motion on the visible card only.** Drawings move only while their card is on screen. The big word and the drawing scroll at different speeds (parallax). With iPhone's Reduce Motion setting on, everything is still.
- **The rest of the app matches.** The deep-dive sheet opens with the card's art, "Words to know" shows as a small glossary, and the actions sit in one pinned row. Saved shows a small picture of each card's art. Settings and topics turn monochrome and matte, with the topic colors toned down.
- **Rename and new icon last.** Once the look is in, the owner picks a new name and home-screen icon.

## 3. Non-goals

- Animations that exist only in swipe mode. Anything shared with swipe mode (card art, fonts, glass, grain) applies there too.
- Photos or generated images. Art is drawn in code.
- Changing how the feed behaves: ordering, reactions, review, pruning and research rules stay as they are.
- New drawings. The menu is the 59 approved ones. Adding more later is a separate request.

## 4. Anti-goals: a failure even if it technically works

- Scrolling stutters, or the phone heats up or drains while sitting on a card.
- Text over art becomes hard to read.
- A drawing runs into the big word or the title.
- The same drawing on card after card, so the feed feels repetitive.
- Research cost per night goes up noticeably.
- An old card without a drawing breaks or looks broken.

## 5. Constraints

- **iPhone Safari (iOS 26).**
  - No liquid-glass refraction on web pages, so the glass is frosted blur (`backdrop-filter` with the `-webkit-` prefix).
  - No CSS `corner-shape`, so squircles are SVG masks.
  - No vibration.
- **Artifact rules.**
  - Images only from `data:` / `blob:` URLs or the artifact's own files.
  - Fonts only from Google Fonts or cdnjs.
  - Plain ES modules, no build step.
  - Never animate an element that has a filter or blend mode on it.
- **Storage.** The database stores only the drawing's id per card: a few bytes. The drawing code ships with the app, about 60 KB.
- **Night run.** It stays on Sonnet with the cap of 30 cards. The menu adds about 2 KB of reading per run.
- **Tests.** `npm test` (unit) and `npm run e2e -- --trace off` (pages) stay green, and new behavior gets tests.

## 6. Approaches

**Who picks the drawing**

| Approach | Trade-off | Verdict |
|---|---|---|
| A. The night run tags each card from the menu | Uses the run's understanding of the content. Costs about 2 KB of reading per night | **Chosen.** The owner asked for this: "use the menu... use them when they fit a card's content" |
| B. The app matches keywords in the title | Free, but crude: "AI bubble" would get Bubbles | Rejected |
| C. Generate an image per card | Too costly, blocked by the artifact's image rules, and needs storage | Rejected |

**How drawings reach the app**

| Approach | Trade-off | Verdict |
|---|---|---|
| A. Move the gallery's drawing code into app modules and draw each card's art when it nears the screen | Keeps seeded variety and motion. Needs care with performance | **Chosen** |
| B. Pre-render static SVG files | Simpler at runtime, but loses motion and per-card variety, and adds 59+ files | Rejected |

## 7. The design

### 7.1 Card data

- New optional field on a card: `drawing`.
  - Its value is a menu id (for example `"tokens"`, `"map"`) or `"none"`.
  - A card without the field, or with an unknown id, counts as `"none"`.
- When a card has `"none"`, the app picks the backdrop itself, from the card id, so the same card always looks the same:
  - backdrop = one of the 12 general backdrops, chosen by a hash of the id;
  - color = one of the 4 colors, chosen by a second hash.
- No other new field. The color version and the look are worked out in the app, never stored.

### 7.2 The menu, shared by the app and the night run

- One module, `app/js/art/menu.js`, lists every drawing:
  - `id`, `name`, `group` (`ai`, `science`, `money`, `mind`, `business`, `history`, `culture`, `nature`, `health`, `society`, `general`), and the one-line `fits` text from the gallery.
- The night run gets the 47 subject drawings: all except the 12 general backdrops, which are only for "none".
- `node research/cli.mjs drawings` prints the subject menu, one line per drawing: `id: fits`.
- `validate` gains one check, `drawing`: the value must be a subject id or `"none"`. A missing field fails, so every new card is tagged.

### 7.3 Night-run rules (added to `research/night-run.md`)

- Read the menu once, at the start of the run.
- For each card, pick the drawing that fits what the card is about, not just its topic. A negotiation card about a famous 1970s deal can take Stamp or Timeline.
- A card built around a dated past event may take a history drawing (Stamp, Timeline, Engraving, Map, Column), whatever its topic.
- If nothing clearly fits, write `"none"`. A general backdrop is better than a forced match.
- Spread the choices: one drawing at most 3 times in a night. When two fit, pick the one used less tonight.
- Batch JSON gains `drawing` beside `big`.

### 7.4 Rendering in the feed

- Card structure, from the gallery:
  - `.world`: the art, set slightly taller than the card so parallax has room;
  - `.scrim`: a gradient in the card color behind the text;
  - `.grain`;
  - the text block: big word, chip, title, hook, "Tap for the deep dive";
  - the glass rail.
- The art is drawn only for cards near the screen: the visible card and 2 on each side. Art more than 4 cards away is removed and redrawn when the owner scrolls back. The feed can hold 200+ cards, and drawing them all at once would be slow.
- Drawings with timed motion (Digits, Network, Pulse and the others) run from one shared animation loop:
  - it serves only the card that is at least 60% visible;
  - it stops when the feed is hidden (settings open), when the deep dive covers the feed, and when the app is in the background.
- Drawings with CSS motion animate only while their card has the `live` class.
- Reduce Motion: no drawing motion, no parallax, no burst. The art is drawn still.
- Placement: drawings live in the top part of the card, as in the gallery.
  - The text block keeps its current bottom-anchored layout.
  - The big word's size comes from its length (the gallery's table: 8 characters gives 60px, 1 character gives 120px).
  - Must hold: at 390×844 no drawing touches the big word.
  - At 375×667 the scrim keeps all text readable. The art may tuck behind it, but must never cover text.
- **Short screens** (viewport height 760px or less: small iPhones, and the Claude app's viewer, whose own bar takes space). Found in the mockup at 375×667, where the big word ran into the drawing:
  - the big word shrinks to 0.66 of its size, with a 12px gap under it;
  - the card title is 24px;
  - the hook shows at most 3 lines (2 on swipe cards), ending in an ellipsis;
  - the rail buttons are 48px with a 10px gap.

### 7.4b Ink rule: art on yellow cards

- **Which cards.** Two topics use yellow (`#F2B600`) with dark text:
  - Culture & arts;
  - Business rules, a per-topic color in `catalog.js`. The gallery showed it on business orange, so the approved art was never seen on yellow.
- **What changes.** The drawings' white and cream lines and fills would almost vanish there, so every drawing takes its line color from the card's text color:
  - white on dark cards, exactly as approved;
  - near-black `#141414` on yellow, at the same opacities.
- **Per kind of drawing** (a builder's call, marked as such):
  - History drawings' cream `#ffe7d6`, and their paper lines, become dark brown `#3a2410` on yellow.
  - Notes, drawn in fixed `#141414` in the gallery, also follows the rule, so it is white on dark cards.
  - The accent color version of a backdrop uses red `#C93A22` on yellow, because the business accent `#FFC56B` is invisible there.
- **Other per-topic colors.** Personal finance (green `#0E7A4F`) and Learning how to learn (teal `#0B6E7A`) are dark, so white art works unchanged. The screenshot check covers them anyway.
- The owner sees screenshots of yellow cards before the update goes live.

### 7.5 Looks and fonts

- **Looks by family.**
  - tech: Numeric
  - business: Editorial
  - mind: Soft
  - culture: Gallery
  - science, money, history, society, health, nature: the default look
  - Archive replaces any of these when the drawing is in the `history` group.
  - The default look is SF Pro with a heavy big word, as now.
- **Fonts come from the iPhone itself**, so nothing downloads on his phone:
  - Numeric: `ui-monospace` (SF Mono)
  - Soft: `ui-rounded` (SF Pro Rounded)
  - Archive and Gallery: `ui-serif` (New York)
  - everything else: `-apple-system` (SF Pro)
- Fallbacks for other devices: JetBrains Mono, Nunito, Newsreader and Inter from Google Fonts. Each font stack puts the system font first, so the iPhone never fetches them.
- Culture keeps dark ink (`#141414`) on its yellow.

### 7.6 Glass, grain and shapes

- **Glass recipe** (new tokens in `theme.css`):
  - fill: white at 14–18% on dark art, and black-tinted on the yellow culture cards;
  - blur: `backdrop-filter: blur(20px) saturate(160%)`, with the `-webkit-` prefix;
  - edges: a 0.5px inner highlight;
  - where: the top pill, settings button, rail buttons, chip, toast, sheet close button and swipe buttons.
  - A pressed Save keeps today's solid fill, and a pressed More stays pink.
  - The pop animation runs on the icon inside the button, never on the blurred button itself.
- **Grain**: a noise texture as an SVG data URI over each card.
  - opacity about 0.1;
  - 0.2 on the archive drawings, 0.16 on Painted and Bands, 0.14 on Stage (the gallery's values).
- **Squircles**: an SVG-mask utility class, used where the corner is large enough to see:
  - the deep-dive hero;
  - Saved thumbnails;
  - swipe cards;
  - settings group corners, the rank squircles and the sheet's action buttons.
  - Round buttons stay round and pills stay pills.
  - The home-screen icon gets Apple's own mask.

### 7.7 Deep-dive sheet

- **Hero**: the card's art drawn still at hero size, with the chip, big word and title. Same look and fonts as the card.
- **Reading body**: stays on the plain system surface (white in light mode, near-black in dark) for comfortable long reading. Line length at most about 65 characters, 17px with 1.55 line height. Section headings use the card's look font.
- **"Words to know"**: when the last section has this heading, its lines (`Term: what it means.`) show as a glossary.
  - term in bold, meaning below;
  - a thin rule between entries.
- **Top bar**: frosted glass with the grab handle and close button.
- **Actions: one pinned row** (owner request on the mockup). Three equal buttons at the bottom of the sheet, each an icon with a label: More (heart), Save (bookmark), Less (cross).
  - The row is frosted and stays pinned while the owner reads, so More and Save are always one tap away.
  - A pressed More is pink with a filled heart. A pressed Save is solid ink with a filled bookmark and reads "Saved". Less marks the card and closes the sheet, as today.
  - It replaces the three full-width buttons. The toast confirms each tap, as today.

### 7.8 Saved, settings, topics, end card

- **Saved**: each row's thumbnail becomes a still, small render of the card's art, in a squircle, replacing the colored square with the big word.
- **Settings and topics: monochrome and matte** (owner request on the mockup: "why so many colors?").
  - Grouped iOS layout stays. The page gets the fine grain, so it reads matte.
  - Everything that was blue (links, Back, Edit, Add topics, primary buttons) is ink: black in light mode, white in dark. The switch's on state and the selected segment are ink too.
  - Topic colors stay, toned down: each is mixed with gray, 58% topic color, in OKLab (gray `#8e8e93` in light mode, `#707075` in dark).
  - Each topic row shows its rank number in a small toned-down squircle, in place of the dot.
  - The bar becomes one mark per card, so the topic's share is visible: a solid mark is a card ready to read, an outlined mark is a card coming tonight, a plain mark is one not planned yet. A legend under the list says "Each mark is one card." with keys for Ready and Coming tonight.
  - The status on the right is ink and bold when cards come tonight ("+2 tonight"), gray otherwise ("Full", "Waits").
  - The Saved row shows up to 3 small thumbnails of saved cards' art, slightly desaturated, before the count.
  - The research box becomes a dark night panel with a few faint stars, in both themes. Its by-topic bar uses the toned-down colors, with thin gaps.
  - The topic browser shares these rules: its category dots are toned down the same way.
  - The top bar turns frosted when the page scrolls under it.
  - Pages follow the iPhone's light or dark setting.
- **End card**: the Sleep drawing's moon and stars replace the flat moon icon.

### 7.9 Old cards

- The 48 cards in the database have no drawing. Until they are tagged, they show a general backdrop, which already looks finished.
- During the build, I tag them once, by hand, with the same rules as the night run.
  - It touches only the `drawing` field: one small write per card.
  - It costs a few minutes of this session, not night usage.

### 7.10 Name and icon (last step)

- After the look is in, I propose 5 names, each with an icon drawn in the new style, and the owner picks.
- The artifact's title changes to the chosen name.
- The icon:
  - The page runs inside claude.ai, so whether it can set its own home-screen icon gets checked at that step.
  - If it can't, I say so and give the closest option.

## 8. Testing

- **Unit**:
  - the menu ids are unique, and every menu id has a drawing function;
  - the fallback pick is stable for the same id and spreads across the 48 combinations;
  - `validate` passes a subject id and `"none"`, and rejects an unknown id and a missing field;
  - the look mapping, including Archive for history drawings;
  - the ink rule: dark-ink cards get dark line art and the red accent;
  - the night-run document names the drawing rules.
- **Pages (e2e)**:
  - every one of the 59 drawings renders inside a real app card with no console error;
  - only the visible card animates, and nothing animates under Reduce Motion;
  - art far from the screen is removed;
  - an old card without a drawing renders a backdrop;
  - the deep dive shows the hero art and a "Words to know" glossary;
  - Saved shows art thumbnails;
  - the sheet's actions sit in one row and toggle as described;
  - topic rows show rank numbers in order and one mark per card in the right states;
  - at 375×667 the short-screen rule applies (smaller big word, 3-line hook).
- **Visual check**:
  - screenshots of a sample of cards at 375×667, 390×844 and 430×932, checking that no drawing touches the big word and all text is readable;
  - all 59 drawings on yellow, checking that every line is visible and nothing looks heavy;
  - a sample on each of the 13 card colors (10 families plus the 3 per-topic colors).
- **Performance check**: in a Chromium trace while scrolling through 20 cards, frame time stays under 16 ms on a mid-range CPU throttle (4×). One animation loop runs at most.
- **On his iPhone**: the owner scrolls for a minute and reports stutter or heat, if any.

## 9. Rollout

1. Push the night-run and validation changes first. The app ignores the `drawing` field until it has art, so the order is safe.
2. Update the app artifact: same link, same data.
3. Tag the 48 old cards.
4. Name and icon.

## 10. Left to the builder

- How the drawing code splits into modules: one file per group is fine.
- Exact glass and grain values within the ranges above, tuned by screenshot.
- The hash function for the fallback pick: anything stable and well spread.

## 11. What shipped differently

The build and the owner's feedback changed a few points above. Where this section and an earlier one disagree, this section describes the app as it is. The reasons are in `docs/superpowers/plans/2026-12-25-aesthetic-pass-decisions.md`.

- **Short screens (7.4).** The art never touches the big word on any screen, short ones included: on a short screen the drawing lifts clear of the text instead of tucking behind it. The Claude app's viewer on a regular iPhone (390×664) is a short screen, so this is the main case. Digits, painted, soft and letter fill the card behind the text by design and do not lift.
- **Big word (7.4, 7.5).** The big word stays on one line. When it is wider than its space, it shrinks just enough to fit. In the feed its space stops where the More, Save and Less buttons start, as the title's does.
- **Toast (7.6).** The toast stays solid, not frosted: it animates, and a moving blurred element makes scrolling stutter.
- **Deep-dive hero (7.7).** The hero is as tall as its text plus a 76px strip of art, with the drawing behind the text, instead of a full drawing above it (owner request).
- **Settings matte (7.8).** Topic colors are mixed at 54% with `light-dark(#6e6e73, #b8b8bd)` instead of 58% with `#8e8e93` and `#707075`, so the marks and rank numbers keep their contrast. The night panel always uses the light gray.
- **Yellow topics (7.4b).** The chrome version of a backdrop also draws dark lines on yellow. Glass panes and cubes keep a white glint on their edges: a highlight, not a line.
- **Stamp and timeline (7.3).** They need a four-digit year in `big`. The night run's check names any other card `drawing-year`, and a stored timeline card without a year gets a backdrop.
- **Name and icon (7.10).** The app is called Rabbit Hole. On claude.ai the home-screen icon is always claude.ai's own symbol on its color, so the artifact uses the Goal symbol. The Ears icon, drawn in the new style, is in `docs/brand/` for an iPhone Shortcuts shortcut.
