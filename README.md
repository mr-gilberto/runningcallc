# Ritmo

A running pace calculator and four-week training explorer in Spanish. Change distance, finish time or training method and see the results immediately, without a calculation button. Each session distinguishes the time for one repetition from the total session, including warm-up, active recovery and cooldown.

## Run locally

Requires Node.js 22.13 or later for the application; the test command uses Node's TypeScript stripping and is verified with Node.js 24.

```sh
npm install
npm run dev
```

Open the URL printed by the development server. To select a port:

```sh
npm run dev -- --port 5184
```

## Included behaviour

- 5K, 10K, half-marathon at 21.0975 km, and marathon at 42.195 km.
- Six selectable approaches: Daniels, Higdon, Hansons, Pfitzinger, 80/20 and FIRST.
- Actual differences in repetitions, recovery, endurance allocation and supported pace rules, within a fixed five-day calendar.
- A four-week block and the following four-week block, with explicit dates.
- Editable weekly distance and start date. Monday/Thursday repetitions, Tuesday/Friday medium runs, Saturday long run; Wednesday/Sunday rest.
- Optional recent performance, kept separate from the race goal.
- Browser-local preferences; no app account or database.
- One deterministic domain engine shared by the browser and HTTP API.

These are original blocks inspired by the cited principles, not official author schedules. All methods are adapted to this calendar, including FIRST and Hansons. Without a recent performance, paces are projections of the goal. They are approximate model outputs rather than a measurement of current fitness. The app does not infer a race date or promise that a four-week block prepares someone for the requested finish time.

## Server API

`GET /api/methods` returns the six methods and their sources.

`POST /api/plan` returns a structured plan. Durations are seconds, paces are seconds per kilometre and distances are kilometres, except an explicitly named `distanceMeters` repetition field.

```sh
curl http://localhost:5184/api/plan \
  -H 'Content-Type: application/json' \
  -d '{"distanceKm":21.0975,"goalSeconds":5340,"methodId":"daniels","startDate":"2026-12-07","weeklyKm":35,"daysPerWeek":5,"blockOffset":0}'
```

To base training on a recent race, add `"fitness":{"distanceKm":10,"seconds":3000}`. The original goal remains in `target`; training paces use the recent performance.

## Checks and production

```sh
npm test
npm run typecheck
npm run build
npm start
```

Tests cover race-distance and pace units, time per repetition, recovery counts, total durations, method differences, FIRST's per-mile conversions, Daniels' quality caps, the 80/20 time budget, date transitions, invalid inputs and parity between browser and server calculations.

The production build is a Cloudflare Worker produced by the included Vinext/Sites scaffold. Preserve `vite.config.ts`, the Sites plugin and `.openai/hosting.json` for hosting. The registered Site is private by default.

See [VERIFICATION.md](VERIFICATION.md) for the three cases checked against the official V.O2 calculator.

See [ARCHITECTURE.md](ARCHITECTURE.md) for ownership and units, and [SOURCES.md](SOURCES.md) for scientific references, adaptations and licences. The reused MIT-licensed `vdot-runner` source and full upstream licence live in `lib/training/vendor/`.
