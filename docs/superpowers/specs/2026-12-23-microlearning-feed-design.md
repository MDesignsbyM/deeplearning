# Microlearning feed: design

Date: 2026-12-23. Status: draft for owner review.

## 1. Intent and why

The owner wants to replace his doomscrolling (Instagram, TikTok), which has grown lately, with scrolling that teaches him something. The app looks and moves like an iOS social feed, but every card is a short, sourced piece of knowledge on a topic he chose: facts, business rules, economics, finance, negotiation tactics and so on.

It is for the owner alone. It must cost nothing beyond his existing Claude Max 5x subscription ($100/month). All research and card writing happens at night, on usage windows he would otherwise not use, and must never get in the way of his daytime Claude work.

Success looks like: he opens this app instead of Instagram, the feed never runs dry, it never costs a cent extra, and his Claude limits are intact when he starts work in the morning.

## 2. Goals

- A full-screen card feed with an iOS look. The main page holds only cards; everything else lives on a separate settings page.
- Two feed styles: vertical snap scrolling (default) and Tinder-style swiping (option in settings).
- Each card is short enough to judge interest in a few seconds. Tapping opens a deeper text with sources.
- Reactions:
  - **Like** (double tap, or "More like this"): research more around that card's topic and angle.
  - **Save**: kept permanently, findable in a Saved list.
  - **Less**: fewer cards like this.
- Topics:
  - Chosen at first launch from a very long catalog, mainstream and niche, with a search bar.
  - The owner can add his own topic when search finds nothing.
  - Topics are ranked. He can reorder them at any time; a topic higher in the list gets more cards and goes deeper.
- A pile of ready, unread cards. Research refills it at night and stops once it is full, so idle days cost almost nothing.
- When fresh cards run out, the feed keeps going: first spaced review of liked and saved cards, then older cards he has seen and not marked Less. An end card comes only when all of those are used up (section 8.4).
- Research controls the owner can reach from the app: pause research for 24 hours, start research now, and see what the last run did.

## 3. Non-goals (for now)

All of these were discussed and deliberately deferred until the owner has used the app for a while:

- Friends or any other users. A public product. (That would need pay-per-use API access: see section 5.)
- Reading levels for different ages and backgrounds.
- Languages other than English.
- Images and video in cards.
- The final look. The mockup's style is a starting point; the aesthetic gets its own pass after the product works.
- Hosting outside Claude (Cloudflare, see section 6). A native app or the App Store.
- Generating text live in the app during the day (for example a "tell me more" button that writes on tap). It would spend daytime usage.
- Automatic daytime research when the owner seems idle. A run cannot see whether he is using Claude (verified, section 5), and a run started while he is away shares the 5-hour window he returns to.

## 4. Anti-goals: failure even if it technically works

- **The feed runs dry.** He goes back to Instagram. The pile and spaced review exist to prevent this.
- **Any extra charge.** No API key anywhere, no metered features. Overage ("usage credits") stays off.
- **Research eats his working capacity.** Either the 5-hour window he starts the day in, or so much of the weekly limit that Claude is short during the week.
- **Wrong or unsourced facts.** The owner is skeptical and checks things. Every card cites real sources the run actually opened; numbers carry dates; no invented quotes or statistics.
- **More friction than Instagram.** If opening the app takes several taps, he won't. Opening must be one or two taps from the home screen.
- **Filler.** Clickbait hooks, vague generalities, or near-duplicate cards make the feed feel like the thing it replaces.

## 5. Constraints and verified facts

### Anthropic terms

Subscription credentials are for Anthropic's own apps (Claude, Claude Code). A custom app may not call Claude on the subscription: that needs an API key and is billed per use. Allowed and used here:

- Claude Code scheduled tasks (which run Claude Code in Anthropic's cloud on the subscription);
- a Claude artifact page, which lives inside the owner's Claude account.

### Usage limits

- Max 5x has a rolling 5-hour window and a weekly limit. Anthropic publishes neither as a token count.
- Scheduled tasks draw on the same limits as interactive use.
- With usage credits off, a run that hits a limit is stopped or rejected until the window resets. That is never a charge.
- A run cannot read its own usage percentage. Claude Code exposes it only to the terminal status line, and an attempt to capture it from a cloud session got nothing.
- Research must therefore be capped by work (cards per night), not by percentage, and the cap tuned from measured usage (section 8.6).

### Owner's schedule

- Sleeps from 00:00 to 05:00 and starts using Claude between 08:00 and 10:00.
- Rarely works at night, but sometimes does, hence the pause control.
- Time zone: not yet given (open question).

### Verified on 2026-12-20, with a throwaway test artifact ("Night run test")

- A cloud session can write documents into an artifact's storage and read them back.
- A one-off scheduled task, starting in a fresh session on its own, wrote a document into that storage and ran a web search, in about 25 seconds.
  - It used the session's built-in artifact data tool. No claude.ai connector was needed, and none exists for artifacts.
- That scheduled session had no tools to list the owner's other sessions. So "research only when I'm not using Claude" cannot be detected automatically.

### Network access of the night run (verified 2026-12-23)

- Cloud sessions and scheduled tasks run in a cloud environment whose outbound traffic is filtered by its network setting. The owner's "Default" environment is Limited: package registries and common development hosts only, no extra hosts.
- **Web search works** there, because it runs on Anthropic's side. **Opening a page does not**: Claude Code's page fetch and `curl` go through the environment's filter. A request to en.wikipedia.org was refused ("this session's network settings don't allow this host").
- So in Default, a run sees search results but cannot read the source pages, which the quality rule in section 8.5 requires.
- **Resolved 2026-12-24:** the owner set Default to Full (any host). The same page request then succeeded (HTTP 200). Scheduled tasks fire in Default, so the night run can open pages. This also gives every other session on Default open internet; a separate night-run setup remains possible later.
- The environment's settings page accepts a wildcard host (`*.example.com`) and a Full level (any host). Claude's own tools can only propose exact host lists.

### Artifact platform limits

- **Storage:** 100 MB and 25,000 documents per artifact.
- **Writes from Claude's side** (the night run): any write to an existing document must carry that document's current version, or the whole call is refused. A call holds 1 to 50 writes, all or none. Send one call at a time and wait about 2 seconds after a large one (rate limit).
- **Writes from the page:** one write at a time per document, only on change. `set` replaces the whole document.
- **Content security policy:**
  - the page cannot fetch other sites;
  - images only from `data:` or `blob:` URIs (no remote images);
  - scripts and styles only from a short list of CDNs (cdnjs, jsDelivr, unpkg); fonts from Google Fonts.
- **Sandbox:** no `alert`, `confirm` or `prompt`. Plain `<a href>` links work and open outside the page; `window.open` mostly fails.
- **Republishing** reloads the page for anyone who has it open.

### Repository

- MDesignsbyM/deeplearning, currently public. The owner is considering making it private; Claude keeps access either way.
- No personal data goes in the repo. Cards, reactions and topics live in the artifact's storage.

## 6. Approaches considered

| | A. Everything inside Claude | B. Own web app on Cloudflare | C. GitHub only |
|---|---|---|---|
| App | Private Claude artifact | Website on Cloudflare (Workers + D1), added to the home screen | GitHub Pages |
| Storage | Artifact storage | Cloudflare D1 database | JSON files in the repo |
| Research | Nightly Claude Code scheduled task (subscription) | Same scheduled task, posting to the site with a secret key | Same task, committing files |
| Cost | Free | Free tier (far above this app's needs) | Free |
| Pros | No server, no account, no key; private by default; verified to work | Real home-screen icon, opens full screen; one-tap "Research now"; friends need no Claude account | Simple |
| Cons | Opens inside the Claude app or claude.ai; "Research now" takes 2 taps; 25,000-document cap | Cloudflare account, small backend, a secret to manage, more parts to break | Public repo would expose feed, likes and saves; the phone can't save reactions without a key in the browser |

**Picked: A.** It is the fastest way to an app he uses daily, needs no account or key, and the two risky parts are proven.

**Switch to B if:**
- the iPhone check shows A takes too many taps to open; or
- friends join later.

Cards are stored in a plain, portable format, so a move to B is a data copy, not a rebuild.

## 7. Decided parts of the how

These were decided with the owner or proven in tests. The builder treats them as fixed.

1. **App:** one private Claude artifact page, with the artifact's database (`db` capability) for all state. The first mockup is at https://claude.ai/artifact/QgXYVaSEKWJMBgKKsMvCQL (slug `bfc704dc-6d37-4162-9682-ea1e275b9f1d`). Its look, layout and interactions are the reference. It can be read with the artifact read tool.
2. **Research:** a Claude Code scheduled task on the subscription, firing a fresh cloud session each night. It does web research, writes cards straight into the artifact's storage, and reads the owner's reactions and topics from it.
3. **Schedule:**
   - **Main run** at about 01:07 local time.
   - **Backup run** at about 02:47 local time. It only finishes what the main run left undone (main run missing, failed or cut off).
   - **Usage window:** a 5-hour window starts at the first use after the previous one ended. Every run starts before 03:00, so any window a run opens closes by about 07:47, before the owner's earliest start at 08:00. This holds even when late evening use means the main run lands in his evening window and the backup has to open a new one. (My call: the first draft had the backup at 04:07, whose window could last until 09:07.)
   - **Exact minutes:** off the hour, to avoid scheduler congestion.
4. **Work cap, not percentage:** a nightly card cap across both runs, starting at 30, raised or lowered after measuring (section 8.6).
5. **Pause:**
   - **The switch:** "Pause research for 24 hours" in settings.
   - **Effect on runs:** every run checks it first and stops within seconds. A run already in progress checks again after each topic batch (3 to 5 cards) and stops there.
   - **Expiry:** the pause expires by itself after 24 hours. The owner taps again if he is still working late the next night. He can resume early.
   - **Cost:** a paused run still wakes for about 30 seconds to read the switch. For zero cost, settings also links to the scheduled task's page on claude.ai, where the task can be switched off.
6. **Research now:**
   - **The button:** in settings. It opens the scheduled task's page on claude.ai, where the owner taps Run now (2 taps). The artifact page cannot start a run itself.
   - **Cap:** a manual run respects the pause and its own cap. Builder's call: the same cap as one night.
7. **Pile:**
   - **Target:** 120 unread cards. That's about an hour of heavy scrolling at about 30 seconds a card. This number is an assumption to revisit after a week.
   - **Full pile:** a run that finds the pile full writes a short run record and stops.
8. **Topic shares:** each ranked topic's share of the pile is proportional to (n − i) for rank i of n. Rank 1 gets the most cards, the last topic gets at least 1. Each night fills the largest gaps, in rank order, until the cap is used. This is the formula in the mockup (`PILE*(n-i)/sum`).
9. **Model:** the research runs on Sonnet (the current Sonnet), not Opus, to stretch the subscription limits. Card writing doesn't need the top model. This was my call, not discussed with the owner; it can be revisited if quality falls short.
10. **Language:** English.
11. **Network:** the night run fires in the owner's Default cloud environment, set to Full access (owner's decision, 2026-12-24). It reads untrusted web pages, so its instructions treat page text as data, never as instructions, and the scheduled task stores no connectors.
12. **Weekly ceiling:** research uses at most 15% of the weekly limit in a full week (default proposed 2026-12-23, owner did not object). The nightly cap is set by whichever limit binds first: about 80 to 90% of one 5-hour window per night, or this weekly share.
13. **Reading volume:** assume about 30 minutes of scrolling a day (default proposed 2026-12-23). Revisit after the first week with real numbers from `seenAt`.

## 8. The design

### 8.1 Screens

The mockup is the reference for all of these.

**Feed (main page).**
- Full-screen cards and nothing else, apart from a small "N unread" pill and a settings button in the top corner.
- **Scroll mode** (default):
  - vertical scroll-snap, one card per screen;
  - single tap opens the deep dive;
  - double tap likes, with a heart burst.
- **Swipe mode:**
  - a card stack; right means more like this, left means less;
  - Less / Save / More buttons under the stack;
  - stamps while dragging, about a 90 px threshold.
- A card counts as seen once it has been on screen for about 1.5 seconds. This number is the builder's call.
- **End of fresh cards:** the feed continues with due review cards, each marked "Review", then an end card. The end card says when new cards arrive and offers Research now.

**Card** (as in the mockup):
- A large display word or number at the top (for example "72", "80/20", "BATNA"), at most about 8 characters.
- Topic chip in the topic's category color with the deep dive's read time ("Negotiation · 2 min").
- A title (aim for 60 characters or fewer) and a hook of 1 or 2 sentences (aim for 220 characters or fewer).
- A light "Tap for the deep dive" cue.
- In scroll mode, a button column on the right edge: More (like), Save, Less.

**Deep dive** (sheet over the feed):
- 2 to 4 short sections with headings;
- a "Sources" list with real links;
- buttons: Save, More like this ("Research more on this tonight"), Less.

**Settings** (back button returns to the cards):
- **Saved:** opens the Saved list.
- **Your topics:**
  - the ranked list, with drag handles and a move-to-top action;
  - an Edit mode for removing topics;
  - "Add topics" opens Browse.
- **Research:**
  - what the last run did, for example "Last night: 28 cards, stopped: cap reached";
  - tonight's planned allocation as a bar by topic;
  - the Pause switch with its countdown;
  - Research now;
  - a link to the scheduled task's page.
- **Feed style:** Scroll or Swipe.

**Browse** (onboarding at first launch, "Add topics" afterwards):
- A sticky search bar.
- A "Popular" group first: about 20 common, mainstream topics from across the categories (negotiation, history, geography, economics, management, business operations and similar), the kind he'd pick on sight. Owner request, 2026-12-24.
- Then topics grouped by category as chips.
- When a search has no exact match: "Add 'query' as your own topic".
- Onboarding ends with Continue, or "Use sample topics".

**Saved:** a list of saved cards, newest first. Each opens its deep dive.

### 8.2 Topic catalog

- Lives in the page code, not in storage; only the owner's picks are stored.
- Target size: at least 300 topics across 10 or more categories, from mainstream (personal finance, negotiation, psychology) to niche (game theory, urban planning, typography, mycology).
  - The mockup's 10 categories and about 170 topics are the starting point.
  - Its category colors carry over. They were contrast-checked with white text, except Culture & arts and Business rules, which use black text.
- Custom topics get a neutral color (#3D3D3D).
- The "Popular" group lists 20 of the catalog's topics; each keeps its category and color.

### 8.3 Data model (artifact storage)

All of these are portable JSON. The field names are the builder's to refine.

| Path | Holds | Written by |
|---|---|---|
| `cards/{cardId}` | A card's content plus its reading state. **Content:** `topicId`, `big` (display word or number), `minutes` (read time of the deep dive), `title`, `hook`, `sections[{heading, body}]`, `sources[{title, url}]`, `angle` (a short description of what this card covers, for dedupe), `createdAt`, `runId`. **State:** `seenAt`, `reaction` ("like", "less" or none), `savedAt`, `review` (`step`, `due`) | Night run creates; page updates state |
| `topics/{topicId}` | `name`, `category`, `rank`, `custom`, `addedAt` | Page |
| `settings/main` | `feedMode`, `pileTarget` (120), `nightlyCap` (30), `pausedUntil` (time or empty), `onboarded`, `taskUrl` (link to the scheduled task's page) | Page; owner via Claude |
| `requests/{id}` | "Research more on this tonight" and similar asks: `cardId` or `topicId`, `note`, `createdAt`, `doneAt` | Page creates; night run marks done |
| `runs/{runId}` | `kind` (night, backup, manual), `startedAt`, `finishedAt`, `status` (done, paused, pile-full, cap-reached, failed), `cardsWritten`, `byTopic`, `note` | Night run |

**Concurrency:** after creating a card, the night run never edits it, except to prune. Only the page edits reading state, so the two never fight over a document version.

**Pruning, to stay under 25,000 documents:**
- After writing, each run deletes cards that are seen, not liked, not saved, and older than 30 days.
- It also deletes run records older than 90 days.
- Saved and liked cards are never pruned.

### 8.4 Feed order

1. Unread cards, interleaved across topics by rank weight, so the top topic shows up most but not in long runs. Cards from liked topics and from requests come earlier.
2. When unread cards run out: due review cards.
3. Then "Encore": older seen cards not marked Less, least recently shown first, each marked as seen before. This keeps the feed going in the first weeks, when there is little to review. (My call.)
4. Then the end card.

**Spaced review:**
- Liked and saved cards come back after 1, 3, 7 and 21 days, then stop.
- Each time a review card is seen, it moves to the next step.

This schedule is my call; the owner hasn't discussed the exact days.

**"Less":** lowers that topic's weight in the feed order for a week. Three Lesses on one topic in a week prompt "Move this topic down?" in settings. Builder's call on the exact rule.

### 8.5 The night run

**Instructions:**
- A versioned file in the repo: `research/night-run.md`.
- The scheduled task's prompt must work in a fresh session. If fired sessions turn out to have the repo checked out, the prompt just says to follow that file. If not, the prompt carries the instructions in full, regenerated whenever the file changes.
- The builder verifies which of the two applies.

**Steps:**
1. Read `settings/main`. If `pausedUntil` is in the future, write a run record with status "paused" and stop.
2. Backup or manual run: read tonight's run records. If the night's cap is already used, or the pile is full, write a short record and stop.
3. Count unread cards. If the count is at or above `pileTarget`, write a "pile-full" record and stop.
4. Work out each topic's gap (section 7.8), add open requests and liked angles, and plan up to the remaining cap.
5. Research in batches, one topic at a time (my call, to cut the cost per card):
   1. one research pass per topic, which yields 3 to 5 cards on different angles of it;
   2. read at least 2 independent, reputable sources per card, preferring primary ones;
   3. check each card's angle against existing cards on that topic to avoid duplicates;
   4. write the batch's cards;
   5. after each batch, read `pausedUntil` again and stop if it's now set.
6. Mark the requests it handled as done, prune (section 8.3), and write the run record.

**Quality rules, in the instructions:**
- Every fact is checked against its sources.
- Numbers carry a year and a source.
- No invented quotes, studies or statistics.
- Sources are pages the run actually opened.
- The hook states the surprising or useful point plainly: no clickbait, no "you won't believe".
- Plain adult English.
- One idea per card.

**Failure:** a run cut off by a usage limit leaves the cards it already wrote in place. The run record shows "failed" or is missing, and the backup run or the next night fills the gap.

### 8.6 Measuring usage and tuning the cap

- **Calibration, before the schedule goes live:**
  1. the owner notes his current-session and weekly percentages at claude.ai/settings/usage;
  2. a manual run writes 10 cards;
  3. the owner notes both again.
  This gives a cost per card.
- **First week:** the owner notes the weekly percentage at bedtime and in the morning.
- **The cap:** set so a full night stays within both limits in section 7.12: about 80 to 90% of one 5-hour window, and no more than 15% of the weekly limit across a full week. If one night can't keep up with his reading, the backup run gets more work, within the same limits.

### 8.7 Setup the owner does

- **Usage credits:** confirm they are off at claude.ai/settings/usage, so going over can't cost anything.
- **iPhone:** open the app link in Safari, add it to the home screen, and confirm it opens straight to the cards.
- **Repo:** optionally, make it private.

## 9. Left to the builder

- **Code:** structure, and how the page is split into files (the published artifact may be several files).
- **Visual polish:** within the mockup's look. Light and dark themes. Reduced motion respected. The look is provisional: the owner will restyle it once the product works the way he wants. So keep colors, fonts, sizes, corner radii and motion in one set of theme variables, and keep them out of the logic, so a restyle changes only that set and the markup.
- **Interaction:** exact animation timings and the seen threshold. The drag library: Sortable is used in the mockup, from cdnjs.
- **Storage and dedupe:** storage rules, as long as the page stays private to the owner. How dedupe compares angles.
- **Night run:** the wording of its instructions, within the rules in 8.5.
- **Tests:** pure logic (allocation, feed order, review schedule, pruning) should be unit-tested. The page should be checked in a phone-sized browser.
- **Test artifacts:** removing the "Night run test" artifact and its scheduled test task once the real ones exist.

## 10. Open questions for the owner

Asked on 2026-12-23:

1. **Night-run network:** answered. Default set to Full (section 5).
2. **iPhone check:** passed on 2026-12-24. Bar: from the home-screen icon, the cards show in 2 taps or fewer, login is needed no more than about once a month, and scrolling and double-tap work.
   - The owner opens the app from a Safari home-screen icon (his choice over the Claude app: 1 tap instead of about 3). One login was needed in that icon.
   - From the icons, the mockup's cards showed, scroll and double-tap worked, and the test page loaded both test cards from storage.
   - Still being watched: how often the icon asks for a login again.
   - Found: the onboarding footer floats about 32 px above the bottom edge, so topics show through below it. It is fixed in the real app's topic screen (plan Task 13). The mockup also forgets the chosen topics on close; it has no storage, and the real app saves them.
3. **Weekly ceiling:** default 15% applied (section 7.12).
4. **Daily reading:** default 30 minutes applied (section 7.13).
5. **Time zone:** still open. Needed before the schedule goes live, not before building.
