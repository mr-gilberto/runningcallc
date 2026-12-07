# Architecture

Ritmo is a buildless browser application. GitHub Pages serves `index.html`, `assets/` and the shared native JavaScript engine directly. There is no runtime framework, CDN dependency, server, compilation step or API request in the main application.

## Ownership

- `index.html`: semantic page shell and form controls. All asset URLs are relative, including the home link, so repository subpaths work.
- `assets/app.js`: browser orchestration, input validation and independent calculator/preparation error states. It calls the engine and never duplicates formulas.
- `assets/goal-controls.js`: native time/pace sliders, step buttons and focused-wheel behaviour. Finish time in whole seconds remains the source of truth; rendering a rounded pace never changes it. Empty time parts are zero. Pace edits round the resulting finish time once, using the exact race distance. Slider endpoints come from the engine's existing fitness limits.
- `assets/views.js`: presentation exports only. `method-view.js`, `pace-view.js` and `plan-view.js` own their respective templates; `view-helpers.js` owns shared escaping and messages.
- `assets/workspace.js`: accessible navigation between training and the independent predictor.
- `assets/predictor.js`: independent race-performance input controller and versioned local state. It reads only its own distance/time fields; it never reads or writes training preferences, fitness, history or calculator state.
- `assets/prediction-view.js`: goal-equivalence summary, four-distance comparison table and model explanation.
- `lib/training/predictions.js`: shared pure race-equivalence calculations using the existing MIT vendor. Daniels/Gilbert and the explicitly named Riegel 1.06 variant are prediction models, separate from the seven coaching approaches. Internal seconds retain precision; presentation rounds them.
- `assets/tabs.js`: shared native tab behaviour, arrow/Home/End keys, focus and horizontal week navigation.
- `assets/preferences.js`: versioned browser-local preferences, navigation and a bounded history of 20 snapshots. v1/v2 migrate to v3 with automatic method volume selected; the previous custom kilometres remain available in the stored preference. No cookies or server transmission are required.
- `assets/styles.css`: complete native CSS and design tokens. No CSS preprocessor or Tailwind runtime is required.
- `lib/training/types.ts` and adjacent `.d.ts` contracts: development-only types. They are not loaded by browsers.
- `lib/training/calculator.js`: goal validation and pace overview, independent of weekly kilometres or preparation length.
- `lib/training/pacing.js`: fitness estimates, pace ranges and method-specific unit conversions.
- `lib/training/pace-guide.js`: intensity-specific split conversions, separate from workout prescriptions.
- `lib/training/prescription.js`: attributed work budgets, stimulus-specific recovery policy and post-construction audit of quality sessions. `TrainingSession.prescription` exposes work, recovery, ratio, phase, fitness basis and provenance; invalid sessions cannot leave the constructor.
- `lib/training/methods.js`: method metadata and primary sources.
- Each method's `rationale` distinguishes author priorities, the pace rules actually implemented, intended runner profile and a reason to choose it. The selected method shows all four explanations and a primary-source link. Explanations update on method changes, not on every slider movement.
- `lib/training/planner.js`: shared workout construction, duration/quality limits and the compatible dated four-week engine.
- `lib/training/preparation.js`: complete race-relative timeline, adjustable length, workload progression, recovery, taper and final race.
- `lib/training/format.js`: output formatting only.

Native `.js` files are the authoritative implementation. Do not add parallel TypeScript calculations, browser bundles, bare package imports, JSX or build requirements to the main application. Declaration contracts and optional tests may use TypeScript.

The predictor owns `ritmo.predictor.v3`, migrating v2 and v1 without touching training inputs. `lib/training/forecast.js` owns research-based marathon forecasts (Vickers one/two races with actual mileage; Valencia with HM and study sex), applicability guards and field-test formulas. `forecast-evidence.js` owns versioned observed residual references, with exact source distance/time/volume support. `docs/forecast-validation.json` records protocols and aggregate source metadata; these are historical reference bands, not individually validated prediction intervals. The three older equivalences remain in advanced comparison. Personal two-point Riegel is a compatibility API, not a primary prognosis. Goal benchmarks remain explicitly hypothetical references.

`assets/forecast-view.js` owns prognosis cards; `research-tools.js` owns Cooper, critical-speed and local GPX controls. `lib/training/course.js` parses bounded GPX and simulates Minetti energy cost under explicit conservative guards. No uploaded route is stored or transmitted; terrain scenarios never inherit statistical ranges. `forecast-updated` connects the predictor only to its own optional research views. Invalid secondary results never invalidate the primary race.

`assets/training-log.js` owns versioned independent activity storage (`ritmo.training-log.v1`), stable effective-input plan IDs, planned snapshots, actual metrics, RPE and notes. Changing a goal creates another plan identity without deleting past records. `activity.js` owns the record dialog and progress view. A completed race updates training fitness only after an explicit user action. Descriptive minutes×RPE is not an injury or readiness score.

`assets/interval-timer.js` derives exact ordered timer steps from session segments and uses elapsed monotonic time instead of decrementing counters. Closing discards the timer, never marks a workout complete. `assets/plan-export.js` owns CSV and ICS; calendar dates are requested only for ICS, while normal planning stays week-relative. Print cleanup runs after printing and recalculation. `backup.js` exports a versioned whitelist of local categories, validates the full import before writing, merges activity records and attempts rollback on storage failure. It never includes another app's data or GPX files.

`assets/offline.js`, root `sw.js` and `manifest.webmanifest` provide progressive installation and offline static assets. Cache paths are relative to the repository scope. Network-first resource loading falls back to complete cached content; scientific links need Internet. Increment the SW cache version when shipped assets change and keep its explicit precache list in sync with the module graph. No runtime calculation uses an API. `assets/features.css` extends the shared design tokens for the added surfaces.

Internal durations are seconds, distances kilometres, and paces seconds per kilometre. Repetition seconds equal pace multiplied by repetition distance. Never label seconds per repetition as seconds/km. Convert metres and per-mile adjustments at the domain boundary.

## Volume and saved state

`lib/training/volume.js` owns automatic per-method/per-distance starting profiles and their provenance. Pfitzinger half/marathon use the published 48 km lower end for level 2; the calendar remains adapted. Hansons half/marathon use 33/38 published miles (week 2/1 Advanced); Higdon 10K uses the midpoint of its published 15–25-mile entry range. Unverified per-author kilometre targets were removed. McMillan levels L3/L4/L5 derive kilometres from published durations only when current race-based fitness is available. Goal-only mode uses a neutral provisional reference, so a faster wish cannot increase automatic mileage. An entered actual weekly base caps the starting plan volume; it is distinct from the proposed author profile. `volume-levels.js` owns the published level metadata; `volume-controls.js` presents it. Pfitzinger levels 2/3/4 use the published first-week lower bounds. Other unverified cases use a neutral app fallback. Given the same target volume, six days redistribute it; the McMillan reference itself changes with run-day count because it is derived from weekly duration. Manual override remains available.

`assets/history.js` records valid configurations after a 700 ms quiet period and flushes pending changes on page exit. It shows local timestamps in America/Mexico_City and restores sanitized preferences. Only training inputs create history entries; selected tabs/week persist separately. Browser storage failure leaves calculations usable and is reported in the save status.

## Preparation timeline

The runner already has a regular training base at the entered weekly volume. Default lengths are 8 weeks for 5K/10K, 12 for half-marathon and 18 for marathon. They are editable between 4 and 24 weeks. These product defaults use published intermediate programme lengths as references, not a uniquely ideal duration for every athlete or author.

The public preparation contract contains only numbered weeks and weekday indices (Monday=0). No current date, start date or calendar date appears in the UI. A fixed internal Monday is used only to reuse the compatible dated workout constructor; it is removed from every relative session, ID and week.

Building weeks use factors 1.00/1.04/1.08/0.85 within four-week cycles. The cycle baseline increases by 0.04, capped at 1.16. The penultimate week uses 0.85 of the original volume with 0.80 quality scale. Marathons also have a preceding 0.95-volume/0.90-quality week. Race week uses 0.65 volume/0.50 quality before replacing Saturday's long run with the goal race. Race distance and finish time are counted in totals. Product rules are original adaptations, not copied author schedules.

The default five-day week has Monday/Thursday quality work, Tuesday/Friday medium running, Saturday long running and Wednesday/Sunday rest. Six days adds Wednesday easy recovery and keeps Sunday off. It redistributes 8% of the weekly distance from endurance days to Wednesday; quality-day allocations and the target weekly volume remain unchanged. The final Saturday is the race. Hansons/FIRST Thursday tempo is continuous; reduced Higdon race-week tempo is also continuous. Repetition sessions may shorten work to retain two tramos within budget. `isQualitySession` validates actual quality work rather than requiring fake rest breaks. Reject volume that cannot support this calendar rather than silently replacing required quality days.

## Method fidelity and limits

McMillan alternates short sprint work (400 m, recovery about three times the work) and speed work (800 m, recovery about equal to work), with resistance intervals on Thursday. Tinman estimates critical-velocity effort from a modelled 30–35-minute race duration; Monday repetitions progress through 800/1000/1200 m with 90/75/60-second recovery cycles, within the common quality and session limits. Both shorten work during taper and race week. These are original adaptations, not complete official programmes or proprietary calculator reproductions.

80/20 was removed from the method catalogue and engine. Stored selections fall back to Daniels while retaining the goal, weekly volume and other preferences. The selector count and saved-method validation derive from the shared catalogue.

The seven choices change work structure, recovery, volume allocation and supported pace rules. They are original adaptations, not official programmes or author endorsements. FIRST and Hansons explicitly disclose their adapted five-/six-day calendars. Do not add names whose options merely relabel the same plan, or copy copyrighted schedules.

Without a recent performance, paces project the requested goal. A recent race controls training fitness independently of the visible goal. Completing an isolated interval does not update fitness automatically. Duration does not guarantee race readiness or the requested finish time.

Easy runs are capped at 90 minutes/20 km, medium runs at 120 minutes/24 km, and long runs at 150 minutes for Daniels or 180 minutes otherwise. Long-distance ceilings are 16/22/28/35 km for 5K/10K/half/marathon. Sustained work is capped at 40 minutes, or 60 for Hansons; warm-up and cooldown each have a 20-minute ceiling. Caps use the slow end of the range. These are explicit conservative product limits. A first-week reduction over 20% is rejected; smaller reductions are disclosed. Race distance is not capped as a long training run.

Each range has one guide: midpoint rounded to five seconds/km and clamped inside the original range. Fixed intensities stay fixed. This reference is not a uniquely optimal pace. All session timings use the same guide. Short conversions use repetition intensity for Ritmo/Daniels/McMillan; other methods use their interval pace. work-profile.js is the shared owner of intensity, pace, purpose and per-repetition limit. R uses two minutes, I five; Tinman CV and late Hansons specific work have no universal five-minute cap. Tables follow the selected preparation week, including race activation. Hansons specific work uses metric 1600-m blocks and 400-m jog recovery in this adaptation. Incompatible-duration rows are excluded from the conversion table. Sustained work has a separate threshold/specific tab, including continuous sessions without fake recoveries.

Pace tabs show the matching prescribed session first. Other-distance conversions remain in a separate disclosure and exclude overlong work. `shorterSeriesReference` owns this selection and reuses the same unit conversions. The UI explains one repetition versus a complete session; sustained work, race-pace practice for Hansons and controlled CV work for Tinman have explicit labels. Existing diagnostic `durationNote` text remains in the data contract, while the UI displays the actionable suggestion.

## Publishing and compatibility

GitHub Pages publishes branch `main`, folder `/`. `.nojekyll` disables Jekyll processing. No Actions workflow or build is required: updating tracked HTML/CSS/JS updates the site.

The existing Sites identity and scaffold integration remain for compatibility. Sites now uses a static manifest. `scripts/package-static.mjs` only copies deployable files into `dist`; it does not transpile or bundle. This packaging step is specific to Sites, not GitHub Pages. `scripts/serve-static.mjs` is an optional local HTTP preview using Node built-ins, with a repository-subpath option.

Legacy `app/api/` adapters remain as compatibility examples and regression tests. They are not deployed endpoints on GitHub Pages or the static Site. The previous React page was removed; the native UI is the single active frontend. Existing scaffold packages are not runtime dependencies of the native page.

Rollback is a Git revert to the prior Worker manifest and React entry; the shared engine's historical API remains covered. No accounts, database or cross-device service are introduced. Activity records and manual race-based recalibration are browser-local. Run `npm test`, `npm run typecheck`, native browser QA and static packaging checks after relevant changes. Preserve upstream licences and official comparison fixtures.

## Author audit and accepted adaptations

The athlete explicitly retained the fixed five-/six-day calendar after reviewing the conflict with original author structures. `evidence.js` exposes verified rules and named differences in the visible plan. `AUTHOR-AUDIT.md` records the primary sources and the scope of numerical verification. Hansons late work starts at week 11: estimated 10K pace for half and marathon pace minus 10 seconds/mile for marathon. Higdon 400-metre work and half long-run increments are source-based; McMillan medium-long matches long pace. Published current durations are used where verified: Hansons half/marathon 18; Pfitzinger half 11/marathon 16 (selected from 14–16); FIRST 12 for 5K/10K and 16 for half/marathon. Other durations remain explicit app defaults. Custom lengths still override these references.

Volume selection persists as `volumeLevel` in the existing v3 preference record and recoverable snapshots. Unknown or inapplicable level IDs select the author's default available profile. Manual kilometres are preserved independently. McMillan's derived kilometres are not claimed as prescribed official mileage; the numerical conversion and provenance are visible.


## Scientific validation workflow

See `docs/FORECAST-VALIDATION.md` before changing forecast coefficients or empirical support. Published numeric fixtures and synthetic invariants have separate tests. The offline research scripts accept downloaded public data, report full denominators and exclusions, and distinguish original published models from the app selection policy. Never label same-cohort residual coverage as prospective individual probability.

Quality now reserves at least 10 minutes of warm-up and 5 minutes of cooldown (product guard). During reduced weeks, existing endurance kilometres are redistributed when needed to retain those segments and both quality days, without increasing total volume. The domain also caps starting weekly kilometres at an explicitly supplied actual base. Actual weekly mileage participates in plan identity because it can alter marathon-specific pace. For marathon fitness+actual mileage, Vickers gives a conservative specific-pace reference (never faster than the VDOT equivalent); all I/R/easy intensities keep the same VDOT. This is an app adaptation, not a Hansons formula or proof of programme efficacy.


## Prescription audit revision

Ritmo is the first, own-method option; existing selected authors remain unchanged. All quality sessions use `prescription.js` for attributed conservative budgets and recovery rules. Removed unverified author-specific 12/18/20/25% budgets and the generic 0.65 recovery multiplier. Quality construction validates segments, work limits, full-range bout duration and recovery counts after fitting. Weekly budgets use effective mileage, including the race replacement. These checks prove software constraints, not training efficacy.

Ritmo constructs quality first, reserves its explicitly borrowed Daniels long-run guard, and divides remaining mileage among support days. Support paces equal easy paces; actual week distances and durations replace calculator examples in the UI. It keeps habitual mileage instead of automatic growth, removes one repetition in recovery where possible, and uses a disclosed two-step taper to 50%. `PreparationWeek.stage` selects base/development/specific work; the specific Thursday intensity remains through taper. Stage lengths and workload guard choices are product decisions informed by sources, not validated individual optima.

`pace-view.js` reuses the actual session renderer from `plan-view.js`, matching the selected intensity to a scheduled session. Native week tabs work in both views. Navigation adds `tempo` without invalidating prior stored `runs`/`short`/`long` values; backup accepts all four. Plan identity seed revision 2 prevents old completion records being attached to a changed prescription; the activity storage format and old snapshots remain readable.

See `docs/SERIES-AUDIT.md` and `docs/prescription-validation.json`. Native JavaScript and GitHub Pages remain buildless.
