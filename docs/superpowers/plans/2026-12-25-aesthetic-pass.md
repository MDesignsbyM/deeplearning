# Aesthetic Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Learning feed its approved Apple-style look: full-screen cards with code-drawn art picked by the night run, frosted glass, matte grain, looks per topic family, a matching deep dive, Saved and monochrome Settings.

**Architecture:** The night run tags each card with a drawing id from a shared menu module (`app/js/art/menu.js`). The app ports the gallery's drawing code into plain ES modules under `app/js/art/`. It draws art only for cards near the screen, and animates only the visible card from one shared loop. Theme values stay in `theme.css`. Drawing-specific literal styles live in a new `art.css`.

**Tech Stack:** Plain ES modules with no build step, CSS with `light-dark()` and `color-mix()`. Unit tests use `node --test`, page tests use Playwright Chromium through `test/e2e/helpers.mjs`. The app is the Claude artifact ecefde03-1e93-4d2d-a94a-59ceaa358086, with its db capability.

**Spec:** `docs/superpowers/specs/2026-12-25-aesthetic-pass-design.md`
**Approved visuals:**
- `docs/superpowers/specs/reference/drawings-gallery.html`: all drawing code, the `G` menu array, `pal`, `GRAIN`, `A`.
- `docs/superpowers/specs/reference/new-look-mockup.html`: the approved CSS for cards, glass, sheet, Saved and Settings, plus the markup patterns.
Copy values from these files. Don't re-invent them.

## Global Constraints

- Owner rule: before each task, tell the owner what you will do and what you need from him, then ask permission to start. Don't start a task without his yes.
- iPhone Safari (iOS 26):
  - Use `backdrop-filter` with the `-webkit-` prefix.
  - There is no `corner-shape`. Squircles use `-webkit-mask-box-image` with an SVG data URI that has `width='100' height='100'` (mockup finding: without an intrinsic size the mask breaks), with `border-radius` as the fallback.
- Artifact rules:
  - Images only from `data:`, `blob:` or the artifact's own files.
  - Fonts only from Google Fonts or cdnjs.
  - Plain ES modules, no build step.
- Never animate an element that has a filter or blend mode on it. The pop animation runs on the icon inside a glass button.
- `app/css/app.css` uses `theme.css` variables only (enforced by `test/unit/theme-lint.test.js`). Literal drawing styles and keyframes go in `app/css/art.css`.
- Every value from storage goes through `esc()` before it joins HTML or SVG. That includes the text drawings print (`big`, topic name).
- No long dashes (U+2014) in any text, docs included.
- Night run: stays on Sonnet with a cap of 30 cards. The menu adds about 2 KB per run.
- Tests: `npm test` and `npm run e2e -- --trace off` stay green after every task.
- Git:
  - Commit on `claude/practical-lovelace-c22zor` and push only there.
  - End every commit message with these trailers:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01UegjLea8CEa9wv3KvxZ3sL
    ```
  - Never open a PR.
- When telling the owner about the app artifact, say "updated", never "published".

## Review Focus

1. **Hostile card text inside a drawing.** Stamp prints the topic name and the year, and Letter prints the first character of `big`. A `big` or topic name holding markup must show as text, never as an element. Test in Task 2 and Task 3.
2. **A stored `drawing` value that is unknown, a general backdrop id, or not a string.** It must render a general backdrop, never throw or leave a blank card. Test in Task 2.
3. **Long or unusual `big` words on a short screen** (`50/30/20`, `¾`, `C₆H₆` at 375×667). The big word must fit its width, and the hook must clamp to 3 lines. Test in Task 3.
4. **A big feed and a jump far down, then a snapshot that appends cards.** Drawn art must stay within 2 cards of the screen, and the appended card that comes into range must get art. Test in Task 3.
5. **Custom topics** (`#3D3D3D`, family `custom`) **and the yellow topics** (Culture, Business rules). Art must render in all four color versions, and on yellow without white lines. Test in Task 2.

---

### Task 1: Drawing menu and night-run tagging

Ship before the night run (01:07 Asia/Jerusalem), so tonight's cards come tagged. The app ignores `drawing` until Task 9, so this order is safe.

**Files:**
- Create: `app/js/art/menu.js`, `test/unit/menu.test.js`
- Modify: `app/js/logic/validate.js`, `research/ops.mjs`, `research/cli.mjs`, `research/night-run.md`, `test/fixtures/good-card.json` (add `"drawing": "balance"`), `test/unit/validate.test.js`, `test/unit/ops.test.js`, `test/unit/cli.test.js`, `test/unit/night-run-doc.test.js`

**Interfaces:**
- Produces, from `app/js/art/menu.js`:
  - `MENU`: a frozen array of 59 `{id, name, group, fits}` in gallery order. Copy `id` (the `d` field), `name` and `fits` from the `G` array in the gallery reference. `group` is the G entry's `id`. General entries get `fits: 'General backdrop'`.
  - `GENERAL_IDS = ['orbs','coil','folds','topo','halftone','moire','chrome','bands','glass','ribbon','cubes','dunes']`
  - `SUBJECT_IDS`: the 47 other ids.
  - `HISTORY_IDS = ['stamp','timeline','engraving','map','column']`
  - `isDrawingValue(v): boolean`: true for a subject id or `'none'`.
  - `subjectOrNone(v): string`: `v` when it is a subject id, else `'none'`.
- Produces: the CLI command `node research/cli.mjs drawings`, which prints 47 plain lines `id: fits`.
- Produces: the card document field `drawing` (string), written by `buildWriteOps`.

- [ ] **Step 1: Write the failing tests**
  - `menu.test.js`:
    - `MENU.length === 59`, with unique ids.
    - `SUBJECT_IDS.length === 47`, and `GENERAL_IDS` and `HISTORY_IDS` deep-equal the lists above.
    - Every subject's `fits` is non-empty and has no U+2014.
    - `isDrawingValue`: `'tokens'` → true, `'none'` → true, `'orbs'` → false, `'rocket'` → false, `undefined` → false, `5` → false.
  - `validate.test.js`:
    - The good card → `[]`.
    - With `drawing` deleted → includes `'drawing'`.
    - `'orbs'` → includes `'drawing'`.
    - `'none'` → `[]`.
  - `ops.test.js`: the `cards/<id>` set op has `data.drawing === 'balance'`.
  - `cli.test.js`:
    - `drawings` prints 47 lines matching `/^[a-z]+: \S/`.
    - The first line is `digits: Numbers, results, benchmarks`.
    - No line starts with a general id.
    - The unknown-command message names `drawings`.
  - `night-run-doc.test.js`:
    - Add `'drawings'` to the allowed commands.
    - Assert the text includes `node research/cli.mjs drawings`, `"none"`, `at most 3 times` and `drawing` in the batch format.
- [ ] **Step 2: Run them and see them fail.** Run `npm test`. Expected: FAIL on the new assertions, because `menu.js` is missing.
- [ ] **Step 3: Write `menu.js`.** Add the `'drawing'` check to `validateCard` (error code `'drawing'` when `!isDrawingValue(card.drawing)`), write `drawing: c.drawing` in `buildWriteOps`'s card data, and add the `drawings` command. The command returns the joined lines as a string. The CLI wrapper writes a string result as is and JSON for everything else. Update the usage message.
- [ ] **Step 4: Update `night-run.md`.**
  - Setup gains a step 5: "Run `node research/cli.mjs drawings` once and keep its lines as MENU."
  - The batch format in Per batch step 3 gains `drawing` beside `big`.
  - Card rules gain this block, verbatim:
    ```
    The drawing:
    - `drawing`: one id from MENU, picked for what the card is about, not just its topic. A negotiation card about a famous 1970s deal can take stamp or timeline.
    - A card built around a dated past event may take a history drawing (stamp, timeline, engraving, map, column), whatever its topic.
    - If nothing clearly fits, write "none". A general backdrop is better than a forced match.
    - Use one drawing at most 3 times in a night. When two fit, pick the one used less tonight.
    ```
- [ ] **Step 5: Run the tests and see them pass.** Run `npm test`. Expected: all pass.
- [ ] **Step 6: Commit and push.** Commit "Night run: tag each card with a drawing from the menu" and push to the branch.

### Task 2: The art engine

**Files:**
- Create:
  - `app/js/art/core.js`
  - `app/js/art/drawings/{ai,science,money,mind,business,history,culture,nature,health,society,general}.js` and `app/js/art/drawings/index.js`
  - `app/js/art/render.js`, `app/js/art/motion.js`, `app/css/art.css`
  - `test/unit/art.test.js`
- Modify: `app/js/catalog.js` (`topicMeta` adds `fam`), `test/unit/catalog.test.js`

**Interfaces:**
- Consumes: `MENU`, `GENERAL_IDS`, `HISTORY_IDS`, `subjectOrNone` from Task 1. `esc` from `app/js/util.js`.
- Produces:
  - `topicMeta(topic)` also returns `fam`: the category id (`business`, `money`, `mind`, `science`, `history`, `society`, `tech`, `health`, `culture`, `nature`), or `'custom'` for a custom topic with no category.
  - `core.js`: `rng`, `uid`, `S`, `mix`, `lt`, `dk`, `f1`, `year`, `metal`, `ACCENT`, `VARS = ['tone','accent','chrome','glass']`, `pal(c, fam, v)`, `GRAIN`, copied from the gallery. `pal` falls back to `'#FFD66B'` for an unknown family, as the gallery does.
  - `drawings/index.js`: `D`, an object of 59 functions `(x, r) => string`, where `x = {c, fam, p, big, topic, dark}` and `r` is an `rng`.
  - `render.js`:
    - `hash(s): number`: FNV-1a, as in the mockup.
    - `resolveArt(card, meta) -> {d, v, look, dark, seed, x}`.
    - `artSVG(art): string`.
    - `lookFor(fam, d): 'numeric'|'editorial'|'soft'|'gallery'|'archive'|''`.
    - `bigSize(big): number`.
  - `motion.js`: `A` (per-drawing frame functions `(el, t) => void`) and `setBalance(el, deg)`, copied from the gallery.
  - `art.css`: the drawing classes and keyframes from the mockup (`.dg` through `@keyframes osc`), including the `.an` / `.live` play-state rules.

- [ ] **Step 1: Write the failing tests in `art.test.js`**
  - Every `MENU` id is a key of `D`, and every `D` key is in `MENU`.
  - For each of the 59 ids, on 3 metas (business orange `#C2401F`, yellow `#F2B600` with ink `#000`, custom `#3D3D3D` with family `custom`), `artSVG(resolveArt({id:'x-'+id, drawing:id, big:'1974'}, meta))` returns a non-empty string without throwing. General ids are forced through a test-only `resolveArt` option `{force: id}`.
  - On the yellow meta, the output contains no `"#fff"` and no `ffe7d6` (case-insensitive).
  - The ink rule: with `dark` true and variant `accent`, the palette accent is `#C93A22`. With variant `tone` or `glass`, `p.line === '#141414'`.
  - `resolveArt`:
    - `drawing:'tokens'` → `d === 'tokens'`, `v === null`.
    - Each of `'none'`, missing, `'rocket'`, `7` and `'orbs'` → `d` in `GENERAL_IDS` and `v` in `VARS`.
    - The same id gives the same result twice.
    - Over 2,000 ids `'card-'+i`, all 48 `(d, v)` pairs appear.
  - `lookFor`:
    - `('tech','tokens')` → `'numeric'`
    - `('business','flow')` → `'editorial'`
    - `('mind','soft')` → `'soft'`
    - `('culture','painted')` → `'gallery'`
    - `('science','helix')` → `''`
    - `('tech','map')` → `'archive'`
    - `('money','stamp')` → `'archive'`
  - `bigSize`: `'4'` → 120, `'Middle'` → 72, `'50/30/20'` → 60, `'¾'` → 120.
  - Hostile text: `big: '<img src=x onerror=1>'` and topic `'<b>x</b>'` for `stamp`, `timeline` and `letter` → the output contains neither `<img` nor `<b>`.
  - In `catalog.test.js`:
    - `topicMeta({id:'negotiation'}).fam === 'business'`
    - `topicMeta({id:'artificial-intelligence'}).fam === 'tech'`
    - `topicMeta({id:'x', custom:true, name:'X'}).fam === 'custom'`
- [ ] **Step 2: Run them and see them fail.** Run `npm test`. Expected: FAIL, modules not found.
- [ ] **Step 3: Port the drawing code.**
  - Port `core.js`, the 11 drawing files (split by the gallery's groups), `motion.js` and `art.css` from the gallery and the mockup.
  - Escape every card string a drawing prints.
  - Write `render.js` to these rules:
    - `resolveArt` uses the drawing when `subjectOrNone(card.drawing)` is not `'none'`. Otherwise `d = GENERAL_IDS[hash(id) % 12]` and `v = VARS[hash(id+':v') % 4]`.
    - `dark = meta.ink === '#000'`.
    - `x.p = v ? pal(meta.color, dark ? 'culture' : meta.fam, v) : undefined`, with `p.line = '#141414'` when `dark` and `v` is tone or glass.
    - `seed = d + id`.
    - `look = lookFor(meta.fam, d)`, where `HISTORY_IDS` wins over the family: tech is numeric, business editorial, mind soft, culture gallery.
    - `artSVG` calls `D[d](x, rng(seed))`. When `dark`, it replaces `"#fff"` with `"#141414"` and `#ffe7d6` with `#3a2410`.
    - `bigSize` uses the table `[0,120,120,108,100,84,72,64,60]` indexed by `min(8, [...big].length)`.
  - Add `fam` to `topicMeta`.
- [ ] **Step 4: Run the tests and see them pass.** Run `npm test`. Expected: all pass.
- [ ] **Step 5: Commit.** Commit "Art engine: the 59 approved drawings as app modules".

### Task 3: Cards with art in the scroll feed

**Files:**
- Create: `app/js/logic/art-window.js`, `test/unit/art-window.test.js`, `test/e2e/art.test.mjs`
- Modify:
  - `app/index.html`: add the Google Fonts families `JetBrains Mono:wght@500;700`, `Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;1,6..72,500` and `Nunito:wght@700;800`, and link `css/art.css` before `app.css`.
  - `app/css/theme.css`, `app/css/app.css`, `app/js/ui/card.js`, `app/js/ui/feed-scroll.js`
  - `test/e2e/helpers.mjs` (`openApp` takes `viewport` and `reducedMotion`), `test/unit/theme-lint.test.js`

**Interfaces:**
- Consumes: `resolveArt`, `artSVG`, `bigSize`, `setBalance`, `GRAIN` from Task 2.
- Produces:
  - `artWindow(current: number, total: number, drawn: Set<number>) -> {add: number[], remove: number[]}`, with NEAR 2 and FAR 4.
  - Card markup (classes later tasks style): the article `.c` carries `data-d`, a look class, `ink-dark` on yellow, and `--c`, `--t`, `--bs`, `--g`. Inside: `.world` (empty until drawn), `.scrim`, `.grain`, `.body` holding `.big`, `.chip.glass`, `h2`, `p.hook` and `.hint[data-open]`, and `.rail` buttons with `.ic.glass`.
  - Theme tokens: `--glass-fill`, `--glass-fill-ink`, `--glass-blur`, `--glass-edge`, `--glass-edge-ink`, `--noise` (SVG data URI), `--grain`, `--font-mono`, `--font-round`, `--font-serif`, `--short-big`, `--fs-card-title-short`, `--sqmask`.

- [ ] **Step 1: Write the failing tests**
  - `art-window.test.js`:
    - `artWindow(0, 20, new Set())` → add `[0,1,2]`, remove `[]`.
    - `artWindow(10, 20, new Set([0,1,2]))` → add `[8..12]`, remove `[0,1,2]`.
    - `artWindow(10, 20, new Set([7,8]))` → add `[9,10,11,12]`, remove `[]` (7 is within FAR).
    - `artWindow(19, 20, new Set())` → add `[17,18,19]`.
  - `art.test.mjs`:
    - **Every drawing renders.** A seed with 47 subject cards and 12 `"none"` cards, ids chosen in the test with `resolveArt` so each general id appears. Scroll to each card: its `.world` has children, and `errors` is empty at the end.
    - **Art near the screen only.** In a 20-card seed, at index 0 exactly cards 0 to 2 have art. After a jump to 10, exactly 8 to 12 do.
    - **An old card without `drawing` gets a backdrop.** Its `data-d` is in `GENERAL_IDS` and its `.world` is drawn.
    - **Review Focus 1.** A stamp card with `big: '<img src=x onerror=1>'` has no `img` in `.world`.
    - **Review Focus 3.** At viewport 375×667, `big: '50/30/20'` gives `.big` with `scrollWidth <= clientWidth`, and the hook's computed `-webkit-line-clamp` is `'3'`.
    - **Review Focus 4.** In a 60-card seed, jump to 40: exactly cards 38 to 42 have art. Jump to the last card, then append a card via `write()`: at most 5 cards have art, and the appended card has art.
  - `theme-lint.test.js`: add `--bs`, `--g`, `--hk` to `RUNTIME_VARS`. Variables defined in `app.css` itself (derived, like `--m`, `--bsz`) count as defined.
- [ ] **Step 2: Run them and see them fail.** Run `npm test` and `npm run e2e -- --trace off`. Expected: FAIL on the new tests.
- [ ] **Step 3: Rebuild the card.**
  - Rebuild `cardHTML` to the structure above. The look and art come from `resolveArt(card, meta)`, `--bs` from `bigSize`, `--g` from `GRAIN[d]`. Every text value goes through `esc`.
  - Move the gallery and mockup card CSS into `app.css` through tokens: `.world` inset −14% 0, scrim, grain, body, big with `--bsz`, glass, looks, rail.
  - Add the short-screen rule under `@media (max-height:760px)`:
    - `--bsz: calc(var(--bs) * var(--short-big))` with `--short-big: .66`;
    - title `var(--fs-card-title-short)`, 24px;
    - the hook clamped to 3 lines;
    - rail buttons 48px with a 10px gap.
  - Remove the old `.c::before` circle.
- [ ] **Step 4: Window the art in `feed-scroll.js`.**
  - On build, on a rAF-throttled scroll, on `append` and on `dropUnlisted`, compute the current index as `round(scrollTop / clientHeight)`, apply `artWindow` over `snap.children`, and set or clear each `.world`.
  - Call `setBalance(el, -6)` for `balance`.
- [ ] **Step 5: Run the tests and see them pass.** Run `npm test` and `npm run e2e -- --trace off`. Expected: all pass, with the existing feed tests unchanged.
- [ ] **Step 6: Commit.** Commit "Feed cards with art, glass, grain and looks; art drawn near the screen only".

### Task 4: Motion on the visible card

**Files:**
- Create: `app/js/art/loop.js`
- Modify: `app/js/ui/feed-scroll.js`, `app/js/ui/card.js` (`endCardHTML` draws the mockup's moon-and-stars art), `test/e2e/art.test.mjs`

**Interfaces:**
- Consumes: `A` from Task 2, and the card markup from Task 3.
- Produces: `createArtLoop({ current: () => Element|null, active: () => boolean }) -> { kick(): void, stop(): void }`.
  - One `requestAnimationFrame` chain. Each frame calls `A[el.dataset.d]?.(el, t)` on `current()`.
  - It ends when `active()` is false. When `window.__FEED_TEST__?.countFrames` is set, it increments `window.__artFrames` each frame.

- [ ] **Step 1: Write the failing tests in `art.test.mjs`**
  - Exactly one `.c.live`, the visible card. After scrolling one card, `.live` moved.
  - Under `reducedMotion: 'reduce'`:
    - `.world` innerHTML is unchanged after 800 ms;
    - `document.getAnimations()` has no running animation;
    - `.big` has no transform.
  - With `testHooks: {countFrames: true}`: frames advance on the feed. After the sheet opens, the count holds still for 500 ms.
  - The end card's `.world` holds the moon art.
- [ ] **Step 2: Run them and see them fail.** Run `npm run e2e -- --trace off`. Expected: FAIL.
- [ ] **Step 3: Write the motion.**
  - Write `loop.js`.
  - In `feed-scroll.js`, an IntersectionObserver at 0.6 toggles `.live`.
  - `active()` is false under Reduce Motion, while `sheetOpenFor()` is set, and while `document.visibilityState` is not `visible`. Kick the loop again on `visibilitychange` and on sheet close.
  - Parallax in the scroll handler: `.big` moves by `p*H*.3`, `.world` by `p*H*.12`. Skip it under Reduce Motion.
  - Stop the loop in `unmount`.
- [ ] **Step 4: Run the tests and see them pass.** Run `npm test` and `npm run e2e -- --trace off`. Expected: all pass.
- [ ] **Step 5: Commit.** Commit "Motion on the visible card only, parallax, moon end card".

### Task 5: Swipe cards with art

**Files:**
- Modify: `app/js/ui/card.js` (`swipeCardHTML`), `app/js/ui/feed-swipe.js`, `app/css/app.css`, `test/e2e/swipe.test.mjs`

**Interfaces:**
- Consumes: `resolveArt`, `artSVG`, `createArtLoop`.
- Produces: swipe cards `.sc.sq` with the same inner structure as `.c`. Swipe buttons use `.ic.glass`.

- [ ] **Step 1: Write the failing test.** The top `.sc` and the two under it have drawn `.world`s, and the top one has `.live`. After a swipe, the new top card has art and `.live`.
- [ ] **Step 2: Run it and see it fail.** Run `npm run e2e -- --trace off`. Expected: FAIL.
- [ ] **Step 3: Rebuild the swipe cards.**
  - Rebuild `swipeCardHTML` with the art structure: stamps stay, there is no rail, and the hook clamps to 2 lines on short screens.
  - Draw art for the 3 stack cards on each `drawStack`, and drive the loop on the top card.
  - Style it to the mockup: squircle stack radius 28px and glass buttons.
- [ ] **Step 4: Run the tests and see them pass.** Run `npm run e2e -- --trace off`. Expected: all pass.
- [ ] **Step 5: Commit.** Commit "Swipe cards with art and glass buttons".

### Task 6: Deep-dive sheet

**Files:**
- Modify: `app/js/ui/sheet.js`, `app/css/app.css`, `test/e2e/feed.test.mjs` (the button names at line 37 become `More`, `Save`, `Less`)

**Interfaces:**
- Consumes: `resolveArt`, `artSVG`, the card look classes.
- Produces:
  - Hero: `.hero.sq.<look>` with `.hart > .mc > .c > .world` drawn still (no `.live`), `.grain` and `.htext` (chip, big, `h2#shtitle`).
  - `.deep.<look>` headings.
  - `dl.gloss` with `div > dt + dd` per term.
  - `.shbtns`: three buttons, `data-sheet` = `deeper`, `save`, `less`, each `svg` plus a label.

- [ ] **Step 1: Write the failing tests in `feed.test.mjs`**
  - A card whose deep doc ends with `{heading: 'Words to know', body: 'Anchor: the first number named.\nBATNA: your best plan B.'}`:
    - `.hero .world` has children;
    - `dl.gloss dt` texts are `['Anchor','BATNA']` and `dd` texts are `['the first number named.','your best plan B.']`.
  - The three `.shbtns` buttons share one `boundingBox().y` and stay in view after scrolling `.shbody` to the bottom.
  - Click More → `aria-pressed` is `true` and a toast shows. Click Save → its text is `Saved`. Click Less → the sheet closes.
- [ ] **Step 2: Run them and see them fail.** Run `npm run e2e -- --trace off`. Expected: FAIL.
- [ ] **Step 3: Rebuild the sheet.**
  - Rebuild `openSheet`'s body to the mockup:
    - the hero art scaled with `--hk = max(.8, width/390)`;
    - section headings in the look font;
    - "Words to know" (case-insensitive, trimmed) rendered as the glossary, split at the first `:`.
  - `buttonsHTML`:
    - More (heart) with `aria-label` "Research more on this tonight", Save or Saved (bookmark), Less (cross).
    - The row is `position: sticky; bottom: 0`, frosted, with the safe-area bottom padding. `.shbody` loses its bottom padding.
  - Make the top bar frosted and sticky.
- [ ] **Step 4: Run the tests and see them pass.** Run `npm run e2e -- --trace off`. Expected: all pass.
- [ ] **Step 5: Commit.** Commit "Deep dive: card art hero, glossary, one pinned row of actions".

### Task 7: Saved thumbnails and monochrome Settings

**Files:**
- Modify:
  - `app/js/ui/saved.js`, `app/js/ui/settings.js`, `app/js/ui/topics.js`
  - `app/css/theme.css`, `app/css/app.css`
  - `test/e2e/settings.test.mjs`, `test/e2e/topics.test.mjs` (line 56: assert the dot's `--c` is `#C2401F`, not its computed color)
  - `test/unit/` (a new `topics-marks.test.js`)

**Interfaces:**
- Consumes: `resolveArt`, `artSVG`.
- Produces:
  - `markStates(ready, add, goal) -> ('r'|'n'|'w')[]`, exported from `app/js/ui/topics.js`.
  - Settings tokens, a `.ios` block in `theme.css`:
    - `--bg: light-dark(#e8e8ea,#0b0b0c)`, `--card: light-dark(#f7f7f8,#1c1c1e)`, `--line: light-dark(#d6d6da,#313134)`, `--fill: light-dark(#dcdcdf,#2c2c2e)`;
    - `--blue`, `--btn` and `--switch-on` as `var(--ink)`, `--on-btn: var(--bg)`;
    - `--matte-gray: light-dark(#8e8e93,#707075)`, `--matte-pct: 58%`, and `--ui-grain` as a gray noise SVG data URI with alpha 0.16;
    - `--night-bg: light-dark(#151517,#1f1f21)`, `--night-ink: #f2f2f4`, `--night-sub: #a1a1a6`.

- [ ] **Step 1: Write the failing tests**
  - `topics-marks.test.js`:
    - `markStates(3,2,6)` → `['r','r','r','n','n','w']`
    - `markStates(8,0,8)` → eight `'r'`
    - `markStates(10,1,8)` → eight `'r'`
    - `markStates(0,0,2)` → `['w','w']`
    - `markStates(1,5,3)` → `['r','n','n']`
  - `settings.test.mjs`:
    - The topic rows' `.rk` texts are `1..n` in rank order. After "move to top" on the second row, its `.rk` reads `1`.
    - Each row's mark count equals its goal, and the solid marks equal the ready count.
    - The legend reads "Each mark is one card." with Ready and Coming tonight.
    - The Saved row has at most 3 `.mini` with drawn art.
    - Saved list thumbs contain drawn art.
    - Scrolling Settings past 30px gives `.nav` the class `bar`.
    - The existing `.nbar` and `.nleg` tests still pass.
- [ ] **Step 2: Run them and see them fail.** Run `npm test` and `npm run e2e -- --trace off`. Expected: FAIL.
- [ ] **Step 3: Build Saved and Settings to the mockup's Settings v2 CSS.**
  - `.rk` rank squircle replaces `.dot` in topic rows, with the handle, move-to-top and remove buttons kept.
  - `.segs` marks from `markStates`. The legend sits after the list.
  - `.tg.on` is ink and bold.
  - The night panel uses the night tokens and faint stars. `.nbar i` gaps and `.mdot` legend dots take the matte mix `color-mix(in oklab, var(--c) var(--matte-pct), var(--matte-gray))`.
  - The Saved row gets a `.peek` of up to 3 `.mini.sq` thumbs, desaturated with `saturate(.6)`, never animated.
  - Saved list thumbs become the scaled card art in `.thumb.sq`.
  - Grain goes on the `.ios` background (`background-attachment: local`).
  - The nav is sticky and gains `.bar` past 30px. Browse dots take the matte mix.
- [ ] **Step 4: Run the tests and see them pass.** Run `npm test` and `npm run e2e -- --trace off`. Expected: all pass.
- [ ] **Step 5: Commit.** Commit "Saved art thumbnails; Settings and topics monochrome and matte".

### Task 8: Visual and performance checks, owner sign-off on yellow

**Files:**
- Create:
  - `dev/shots.mjs`: contact sheets from a generated seed through `dev/serve.mjs` and the fake db.
  - `dev/perf.mjs`: a Chromium trace while scrolling.

**Interfaces:**
- Consumes: the whole app, and `test/e2e/helpers.mjs` seeds.
- Produces: PNGs under `dev/out/` (git-ignored) and a printed frame-time summary.

- [ ] **Step 1: Write `dev/shots.mjs`.** It prints the sheet paths and exits 0. It renders:
  - all 59 drawings on yellow `#F2B600`;
  - a sample of 13 cards, one per card color (10 families plus `#0E7A4F`, `#0B6E7A`, `#3D3D3D`);
  - 6 cards at 375×667, 390×844 and 430×932;
  - Settings in light and dark, and the deep dive.
- [ ] **Step 2: Run it and look at every sheet.** Run `node dev/shots.mjs`. Fix any drawing that touches the big word at 390×844, any text covered at 375×667, and any line invisible on yellow. Rerun until clean.
- [ ] **Step 3: Write and run `dev/perf.mjs`.** Use a 4× CPU throttle and scroll through 20 cards. Expected: p95 frame time under 16 ms, and one loop running at most. If not, fix the cause (drawing cost, art window, filters on animated layers) and rerun.
- [ ] **Step 4: Owner gate.** Send the owner the yellow sheet, the color sample and the short-screen sheet, and ask him to approve before going live (spec 7.4b).
- [ ] **Step 5: Commit.** Commit the dev scripts with "Visual and performance check scripts".

### Task 9: Update the app artifact

**Files:** none changed in git. This updates artifact ecefde03-1e93-4d2d-a94a-59ceaa358086.

- [ ] **Step 1: Run every test.** Run `npm test` and `npm run e2e -- --trace off`. Expected: all pass.
- [ ] **Step 2: Update the artifact.**
  - Call `get_artifact` for the live version and `list_files`.
  - Call `publish_files` with `slug`, `base_version` and patch mode. Pass every file under `app/` (`find app -type f`), each `as` its path relative to `app/`. That includes the new `css/art.css` and `js/art/**`.
  - The read value is `owner`, so send no `shared_live`.
- [ ] **Step 3: Check it.** Check that it loads in the real viewer (artifact-emulator skill) with no console error. Then ask the owner to scroll on his iPhone for a minute and report stutter or heat.

### Task 10: Tag the old cards

**Files:** none in git. This writes the `drawing` field to cards in the artifact's db.

- [ ] **Step 1: Export the untagged cards.** `db_query` the `cards` collection with `as_file: true`, keep those without `drawing`, and note each card's `version`.
- [ ] **Step 2: Pick a drawing per card.** Use Task 1's rules on each card's title and hook. A drawing may appear at most 3 times per `runId`. Write the mapping `{id: drawing}` to the scratchpad. Check every value with `node -e` and `isDrawingValue`. Expected: all true.
- [ ] **Step 3: Write the updates.** Send `db_write` update ops `{op:'update', path:'cards/<id>', ifVersion, data:{drawing}}`, at most 50 per call. A version conflict: re-read that card and retry once.
- [ ] **Step 4: Verify.** `db_query` shows every card with a valid `drawing`. Screenshot a sample in the feed through `dev/shots.mjs` with real ids, or ask the owner to look.

### Task 11: Name and icon

**Files:** `app/index.html` (`<title>`, `claude:search`), and the artifact title.

- [ ] **Step 1: Check the icon options.** Check how the home-screen icon is set for a claude.ai artifact page: `apple-touch-icon` from the artifact's own files, or nothing. Write down what works.
- [ ] **Step 2: Propose names.** Propose 5 names to the owner, each with an icon drawn in the new style (an artifact page showing them), and ask him to pick.
- [ ] **Step 3: Apply his pick.** Rename with `publish_files` `title`, update `<title>` and `claude:search`, and add the icon if possible. Otherwise tell him the closest option. Commit "Rename to <name>" and push.
