---
name: fps-game-balance
description: "Use for Chadabaj Strike when analysing or tuning damage, costs, ability timing, rewards, round duration or side advantage."
---

# Game Balance

## Activation

Use when analysing or tuning damage, costs, ability timing, rewards, round duration or side advantage. Start with `src/data.js` chars and gear, `src/sim.js` cost/can/buy/deploy/action/finish, `src/main.js` shop, `src/hud.js` prompts and `server.cjs` scoring.

## Implementation principles

- Record the requested tuning axis and freeze other variables. Trace the display value, eligibility rule, purchase and actual deduction. Distinguish ideal body-hit calculations from measured damage with distance, misses and headshots.
- Compare both sides on each map under matched loadouts and difficulty. Separate timeout, elimination, collection and return results. Report draws explicitly.
- Test all five abilities and their reset boundary. Compare the duel’s fixed rifle separately from offline purchases.

## Technical constraints

Preserve ৳2,000 opening funds, the first-round rifle, team switch after round six and first-to-seven rule unless explicitly changing that rule. Duels are first to five with no shop. The two utility costs also appear in simulation logic.

## Anti-patterns

Avoid changing string labels alone, granting rewards twice, inferring a win rate from one randomized match or using an idle player fixture as evidence of human balance.

## Tests

Run `npm test` and `npm run build` from the repository root. For changes affecting simulation, networking or duels, run `npm run test:online` after building. Use browser playtests and capture screenshots for visual changes.

- Buy rifle and cocktail for ৳1,900 total. Attempt tear gas, then remove the cocktail and retry. Verify the charged balance at deploy and the next round reset.
- Test the 90-second deadline, 5-second collection, 35-second escape and 6-second return immediately before and after thresholds. Compare declared and applied win, loss and personal bonuses.
- For a balance claim, record trials per map, side, loadout and difficulty with a reproducible random sequence or recorded inputs.

## Acceptance criteria

- Displayed and charged prices agree, rejected purchases leave funds unchanged and rewards settle exactly once.
- Timers, ability limits and both win conditions match the requested rules. Report distributions with sample sizes and label unmeasured effects.
