# Usage calibration

Measured 2026-12-24, during Anthropic's 2x usage promotion (limits doubled until Jan 4).

## Run

- Run `run-20261224-1252`: 15 cards over 10 topics, 10 minutes, 160 turns, Sonnet 5.5 (Haiku 5.5 summarized fetched pages).
- API-equivalent cost reported by the session: $1.99 ($0.13 a card). The subscription pays; this is only a size gauge.
- All 15 cards passed validation, each with 2 sources from different sites.

## Readings (usage page, whole percents)

| | Current session | Weekly (all models) |
|---|---|---|
| Before (fresh window) | 0% | 3% |
| After | 1% | 3% |

## Worst case per card

The page rounds to whole percents, so take the largest true change the readings allow, then double it for normal limits after the promotion.

- Session: under 1.5 points, so at most 3% per 15 cards normally: `cs = 0.2` points a card.
- Weekly: under 1 point, so at most 2% per 15 cards normally: `cw = 0.133` points a card.

## Cap

`nightlyCap = floor(min(85 / cs, (15 / 7) / cw))`, at least 10.

- Session bound: 85 / 0.2 = 425.
- Weekly bound (15% of the week spread over 7 nights): 2.14 / 0.133 = 16.07.
- **nightlyCap = 16** (`settings/main`, version 11).

The weekly bound decides. It is a worst case: the true cost is likely half of it or less. Recalibrate from real nights (weekly reading at bedtime and on waking, before using Claude) and raise the cap when a night of 16 cards moves the weekly reading by 1 point or less.
