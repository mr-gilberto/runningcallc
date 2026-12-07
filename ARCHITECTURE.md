# Architecture

Ritmo is a reactive running calculator and a four-week training block explorer. The interface and HTTP API use the same deterministic domain engine. Changing an input recalculates locally; it does not wait for a network request or require a calculation button.

## Ownership

- `lib/training/types.ts` defines the public domain contract.
- `lib/training/pacing.ts` owns fitness estimates, pace ranges and method-specific unit conversions.
- `lib/training/methods.ts` owns method metadata, supported weekly schedules and primary references.
- `lib/training/planner.ts` validates inputs and creates dated sessions with explicit work, recovery, warm-up and cooldown segments.
- `lib/training/format.ts` formats output. It never changes training values.
- `app/page.tsx` owns browser preferences and presentation. It must not implement a second pace calculator.
- `app/api/plan/route.ts` exposes the shared engine as JSON. `app/api/methods/route.ts` exposes method metadata.

All internal durations are seconds, distances are kilometres, and paces are seconds per kilometre. Convert metre repetitions and per-mile adjustments at the domain boundary. A repetition time is pace multiplied by repetition distance, not the pace displayed under a different label.

## Method fidelity

The app builds original blocks inspired by the cited principles. It does not reproduce book schedules or claim author endorsement. Method choice changes quality-work structure, recovery, volume allocation and, where supported by a public primary source, pace rules. Unverified author pace tables must not be added as purported official data.

The athlete explicitly requested five run days: Monday and Thursday repetitions, Tuesday and Friday medium running, Saturday long running, Wednesday and Sunday rest. This calendar overrides native author schedules for every method. FIRST and Hansons are identified as adaptations; author names must never imply their original three-/six-run calendars are being followed. Method choice changes work/recovery structure, pace rules and volume allocation within the fixed calendar.

With no recent performance, paces are projections of the requested goal. With a recent performance, training paces use that performance while the race goal remains visible separately. Completing an isolated interval does not automatically update fitness.

The first three weeks develop the supplied volume modestly; the fourth reduces it. The following block continues from the same baseline. These are explicit product rules, not a claim that every author's full programme uses this progression. No race date or taper is inferred from the selected month.

Product guardrails limit easy runs to 90 minutes/20 km, medium runs to 120 minutes/24 km, and long runs to 150 minutes for Daniels or 180 minutes otherwise. Long-distance ceilings are 16/22/28/35 km for 5K/10K/half/marathon respectively. Sustained work is capped at 40 minutes, or 60 minutes for Hansons race-pace practice; warm-up and cooldown each have a 20-minute ceiling. Caps use the slow end of the pace range. These conservative product limits are not presented as universal author rules. A workload reduced by more than 20% is rejected explicitly; smaller adjustments are disclosed.

Baseline pace reference observations and their limits are documented in `VERIFICATION.md`. Quality days must have explicit repetitions; when the supplied volume cannot support both sessions, return a clear input error instead of silently replacing them with a different weekday type.

## Boundaries

This version has no accounts, activity sync, AI coaching, injury prediction or automatic training-history adaptation. Preferences remain in browser storage. Private hosting authentication is provided by Sites, not custom app authentication.

Preserve the shared engine, clear instructions, readable mobile layout and instant updates. Before shipping domain changes, run the tests, type check and production build.
