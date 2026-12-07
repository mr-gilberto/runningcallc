# Pace verification

On 7 December 2026, the official V.O2 calculator at https://vdoto2.com/calculator was opened in a browser. Each distance and finish time was entered, Calculate was pressed and the Training tab was inspected. The observations are stored in `tests/official-reference.json` and tested independently of our calculator implementation.

| Race entered | Official VDOT | Official easy pace / km | Official threshold / km | Official interval / km | Official repetition / 400 m |
| --- | --- | --- | --- | --- | --- |
| 5K in 20:00 | 49.8 | 5:08–5:39 | 4:16 | 3:56 | 1:28 |
| 10K in 50:00 | 40.0 | 6:07–6:43 | 5:06 | 4:42 | 1:47 |
| Half-marathon in 1:29:00 | 51.6 | 4:59–5:30 | 4:09 | 3:49 | 1:26 |

The original easy range's fast end and interval intensity were adjusted following this comparison. Current baseline easy, threshold and interval paces, and 400-metre repetition times, differ by at most one rounded second in these three cases. The half-marathon example agrees to the displayed second for all these fields. These observations do not certify every possible input or all supported author approaches. Method-specific formulas such as FIRST's published per-mile increments are tested separately.

The engine remains an approximate physiological model. It does not call the official calculator at runtime, copy its complete pace tables or imply endorsement. With only a desired finish time, it projects the training level associated with that goal. A recent result changes the training basis independently of the goal.

The same official Training tab also displayed repetition times for 200 and 300 metres: 44/66 seconds for 5K 20:00, 53/80 seconds for 10K 50:00, and 43/64 seconds for half-marathon 1:29:00. These observed values are tested with the same one-rounded-second tolerance. The distance tables do not extrapolate a per-400-metre time as though it were seconds per kilometre.

For half-marathon 1:29:00, the full easy range remains 4:59–5:30/km, a difference of 31 seconds/km. The interface now highlights 5:15/km as a convenient reference derived from that range. That reference is a display and planning choice, not a new official or uniquely optimal easy pace.

## Requested weekly schedule

The default five-day option uses the athlete's calendar: Monday and Thursday quality work, Tuesday and Friday medium running, Saturday long running, Wednesday and Sunday rest. The selected method changes pace rules, repetition length, recovery and workload allocation. This is an adaptation; it is not the original three-run FIRST or six-run Hansons schedule. Inputs that cannot fit two quality sessions within the block limits are rejected explicitly.

## Buildless page and relative preparation

The active frontend loads native ES modules with no React, Vite, CDN or API requests. Browser QA ran at `/runningcallc/`, the same repository subpath used by GitHub Pages. Checked live goal changes, short/long repetition tabs, independent pace calculation with missing weekly kilometres, all-week tab generation, custom length, selected-week clamping, arrow/Home navigation, method selection and stored preferences after reload. A 320-pixel viewport had no page overflow; the week strip scrolls inside its own container. Race week replaces the last Saturday long run with the goal distance and time. No calendar dates appear.

Domain tests cover 8/12/18-week defaults, custom 4–24-week lengths, every method's two quality sessions and five-/six-day schedule, race placement, taper, unchanged pace units and legacy API parity. Native module references and static package contents are checked independently.

## Author catalogue update

80/20 was removed and replaced by Greg McMillan and Tom “Tinman” Schwartz, leaving seven choices. Checks cover method-specific repetition distances, recovery timing, Tinman’s 30–35-minute modelled effort and migration of an old saved 80/20 selection without losing goal or volume. Existing official Daniels comparisons remain unchanged.

## Goal adjustment controls

Time and pace/km now have native sliders, keyboard support and −/+ buttons. Time buttons change one minute; pace buttons change five seconds/km. Empty hour/minute/second parts count as zero, and empty fields display 0 after blur. A 10K in 50 minutes remains valid when hours are cleared. Browser checks verified changes in both directions, exact half-marathon distance conversion, plan updates and preference persistence. The 320-pixel layout has no page overflow; sliders have a 44-pixel interaction height. Focused sliders also accept wheel changes without intercepting page scrolling elsewhere. Automated regression checks cover empty input, hour/minute carry, pace units, finish-time rounding and the existing calculation limits at both slider endpoints.

## Method explanations

Each of the seven methods now displays author priorities, the actual pace-estimation approach used here, runner profile and a reason to choose it. All have a primary-source link. Browser checks confirmed all four sections for every method, correct switching without goal errors, and no page overflow at 320 pixels. The descriptions distinguish published author principles from our own calculator estimates and calendar adaptations. Changing time or pace does not replace the explanation or repeatedly announce its full text.

## Repetition notes and terminology

The interface replaces the vague duration warning with a concrete shorter alternative at the same pace. A 1,000-metre fast repetition at 5:12/km suggests 800 metres in 4:10; a short 600-metre repetition at 3:35/km suggests 500 metres in 1:48. Linked asterisks explain each column and the suggestion below the table. Browser checks covered the link destination, long and short tables, preserved original reference times, Hansons race-pace wording, Tinman controlled-effort wording and mobile overflow. The duration caps remain transparent product references for these repetitions rather than limits on normal runs. A regression test checks shorter alternatives, unchanged pace and the full range's slow-end duration.

## Final requirements audit: storage, volume and six days

| Requirement | Evidence | Result |
| --- | --- | --- |
| Native JavaScript on GitHub Pages, without a framework build | Static entry and recursive relative-module graph test; source served at `/runningcallc/` | Passed |
| Seven methods, no 80/20, author rationale and primary links | Catalogue tests and browser inspection of method profiles | Passed |
| Synchronized time/pace sliders, empty hours = 0 | Input conversion tests and browser checks for a 50-minute 10K | Passed |
| Short distances 200/300/400/500/600 m and longer repetitions | Catalogue/unit tests, keyboard tab switching and browser row counts | Passed |
| Concrete comments with linked asterisks | Shorter-reference regression and browser inspection; old warning absent | Passed |
| Numbered preparation weeks and final race | Domain tests, restored week after reload and final Saturday race check | Passed |
| Choice of five/six days with Monday/Thursday series | All seven methods × four race distances × both schedules; Wednesday easy on six days, Sunday off | Passed |
| Automatic method/distance volume with transparent provenance | Volume profile tests; automatic input read-only; published Pfitzinger level 2 reference; manual override check | Passed with provenance limitation below |
| Saved changes and recoverable history | Preferences v3 migration, last-state/tab/week reload, 20-entry bound and browser restore to an older five-day setting | Passed |
| Clear distinction between calculated reference and ideal | Same midpoint mathematics retained; browser text explicitly says it is not an author-prescribed ideal | Passed |
| Mobile usability | Browser at 320 pixels: no page overflow, readable history and restore controls, 44-pixel sliders | Passed |

The automatic volume is not universally an official coach prescription. Pfitzinger half/marathon profiles use the published level 2 lower bound. Hansons and Higdon 10K now also use explicit published references. All unverified method-specific numbers were removed in favour of a neutral app baseline, labelled as such. The same distinction appears next to the automatic field, with its source. Six days redistribute 8% of the original endurance allocation rather than adding weekly kilometres or quality work.

Storage uses localStorage, not cookies. Last values save immediately; a valid changed configuration is added to history after 700 ms without changes or on page exit. Selected tabs and week persist separately. Records stay in that browser and site origin. No training-log or cross-device account sync is implied. Manual kilometre values are retained when switching back to automatic volume and can be recovered by selecting manual mode again.

## Independent predictor and goal benchmarks

The predictor has its own top-level tab, best-10K fields and localStorage key. The initial goal-comparison column was removed at the athlete's request. Both remaining columns predict from that same 10K using Daniels/Gilbert and Riegel; neither reads the goal, coach or plan. Invalid input reports an explicit field error. Empty hours/seconds normalize to 0 and save on blur. Reload preserves the 10K and active tool.

Goal benchmarks were checked for 10K 50:00 (5K 24:06 Daniels/Gilbert; 23:59 Riegel) and marathon 3:00:00 (half 1:26:16 and 1:26:20). These are equivalences, not prerequisites. The predictor table shows all four distances, total finish time and pace/km. Numerical tests cover the disclosed Riegel exponent, the published V.O2 example, same-distance identity, unrounded round trips, invalid input, and unchanged training results.

The frontend presentation was split by screen, retaining native browser ES modules. Browser checks after extraction confirmed long-series rows and their explanatory notes. At 320 pixels both goal and prediction screens have no horizontal page overflow; the four-distance table remains readable. Manual kilometres survive automatic/manual toggling. Browser console showed no errors.

UI work preserved existing green tokens, native controls, live updates and numbered weeks. Added visible equivalence notes, model-specific primary links and a training glossary. Mobbin redesign/search skills were read and invoked, but the connector refused access because a paid plan is required. No Mobbin references or claims about other products were fabricated; the final layout is our own design judgement for the requested tasks.

Current verification: 63 automated tests, type checking, native JavaScript syntax checks and the browser checks above.

## Bug and author audit follow-up

Fixed the mixed-session total label: work pace is now explicitly named «Ritmo de los tramos» or «Ritmo de trabajo», rather than appearing to be the average of warm-up, recoveries and work. Fixed zero-field persistence in predictor. Removed the training-goal column from predictor. Author regression tests independently check Higdon per-mile conversion and 400-metre work, Hansons half/marathon phase distinctions, McMillan endurance paces, continuous FIRST/Hansons tempo, published duration defaults and calculator-table alignment with actual short work (including Pfitzinger activation).

A separate reviewer swept 2,800 method/distance/pace/volume/day inputs after the core fixes: 1,129 valid plans and 1,671 explicit expected rejections; no negative distances, invalid durations or exceeded work limits. All 56 default profiles (7 methods × 4 distances × 2 day choices) remained usable. This is structural and numerical validation, not a claim that seven proprietary calculators agree or that complete official schedules are reproduced. The athlete explicitly chose the fixed 5/6-day adaptation.

Final native-browser checks used a separate localhost origin to preserve the athlete's saved inputs. Confirmed the two predictor columns, 50→45-minute live updates, hours cleared→blur→0→reload, unchanged training goal, Hansons 18-week default and continuous Thursday tempo, Higdon 32.2-km reference with 400-metre work, six run days and Wednesday recovery, Pfitzinger 11-week half default, visible source/adaptation panel and explicit work-pace labels. Both predictor and plan stayed within a 320-pixel viewport. No console errors were captured.

## Expanded predictor and volume profiles

The predictor now accepts 3/5/10/15K, half/marathon and custom 1.5–42.195 km. It compares three fixed models and an optional personal Riegel fit from two actual races. State migrates from v1 (10K) to v2 without touching training preferences. Independent Cameron fixture: 5K 20:00 to 10K 2499.661372648436 s, matched within 1e-9 seconds. New tests cover custom-distance validation, order/units, calibration through both records, published Pfitzinger level bounds, McMillan duration conversion and 24 usable profile/day combinations for the reviewed intermediate goals.

The read-only reviewer found no new reproducible issues: 90 distance/model/boundary combinations produced finite ordered outputs; 180 profile/pace/day combinations yielded 167 valid plans and 13 explicit existing-limit rejections. Manual kilometres remain independent of profile selection. Both profile and expanded predictor data save and restore. Source details and scope are recorded in SECOND-EVALUATION.md.

Browser QA for this expansion used a separate localhost origin. Confirmed 5K 20:00, custom 7.5K, three-model updates, optional personal fit, invalid custom distance and incompatible second marks, reload of both races, unchanged training goal, McMillan L3→L4 kilometre recalculation, preserved manual 62 km on profile change, and Pfitzinger level 3 restored at 68 km. A 320-pixel viewport has no page overflow; the comparison region scrolls internally and visually exposes Cameron/personal columns. Model explanations now follow results in a collapsed source section. No console errors were captured.


## Scientific and product audit release

7 December 2026: 124 Node tests and TypeScript checks passed. Three anonymous Vickers supplemental fixtures reproduce the published predictions. The reproducible full holdout analysis reports policy-Automatic MAE10.30min/bias−0.77min on156 adjusted recreational marathon records, versus15.98/15.28/12.61min for formerDaniels/Riegel/Cameron. These are retrospective point-model errors; empirical reference bands are not independently validated individual intervals. See docs/FORECAST-VALIDATION.md.

Native browser QA used separate localhost origins to preserve production preferences. Verified blank recent-race seconds, actual40km cap, storing a7.4km/44min/RPE6 session, reload, archived records after goal change, timer start/pause/next, predictor10K50+50km selectingVickers1 with310-case band, invalid second mark preserving primary outputs, Cooper2800m and CS400/800/5000. GPX uploads were generated synthetic courses, not real runner validation:5km with97mup/down,10kmflat source, both profile and separate scenario displayed. Exported and restored full backup; CSV247rows/20columns; ICS60events for12×5. The server was then stopped; reload and10K45 recalculation still worked through the cached app. No new console errors on a fresh QA tab.

Additional sports QA after the user's series follow-up: shared intensity metadata in tables and sessions; Tinman CV1000m5:05/1200m6:06 no inappropriate five-minute truncation. Hansonsweek11 with marathon3h, current10K50 and50km actual:4×1600m9:09,400m2:34recovery, specific pace5:43/km; continuous specific work5:49/km. Warmup≥10min andcooldown≥5min held in56method/distance/day combinations through recovery and taper. Selected-week table1600m exactly matched9:09. Final native page at320px had no global overflow, and console was clear.

CSV/ICS and backup downloads were inspected; the print-to-PDF path was implemented with afterprint cleanup but no PDF was generated during QA. Safari, screen-reader and installation-specific platform testing were not performed. GitHub Pages uses tracked files directly; optional Sites packaging is a static copy and its root manifest/serviceworker/docs were checked.


## Prescription engine and own-method revision — 7 December 2026

136 automated tests and type checking pass. The new prescription gate includes 192 synthetic full preparations, 2,286 weeks and 4,572 quality sessions across eight methods, four distances, five/six days and three current 10K fitness levels. It checks actual weekly budgets including race substitution, per-bout bounds, work/rest counts and totals, recovery pace, stimulus-specific 1K timings and stability/recalibration rules. Separate observed official V.O2 cases retain their one-second rounded tolerance. These are software/numerical checks, not prospective validation of training outcomes.

Native browser QA on a fresh localhost origin verified Ritmo first/default, current 10K 50:00 plus 42 km, actual endurance distances, intensity and week navigation, keyboard ArrowLeft, saved week/threshold tab on reload, the correct session in timer and record dialog, and six-day redistribution retaining exactly 42 km. At a 320-pixel viewport, document client/scroll widths both measured 305 px (scrollbar excluded): no horizontal page overflow. Four intensity tabs wrap into two rows. Interval conversions exclude 1,200/1,600/2,000 m for the tested fitness; threshold shows its own 2 × 2 km session. No browser warnings or errors. Temporary viewport reset; QA tab closed; public user inputs untouched.

The final review additionally bounded own-method 5K/10K specific intervals and their recoveries; their exact quantities remain covered by the 192-plan suite. Public docs identify borrowed Daniels guards, operational choices and missing individual physiology/long-run tolerance. Old activity snapshots remain readable under a new plan-identity seed revision, so changed sessions do not inherit old completion flags.

Final browser check also exercised a current 60-minute 10K with a 5K goal: the specific week prescribed 4 × 800 m in 4:37 with 4:45 jogs. Its conversion table retained 200–800 m and excluded 1,000 m and longer; no console errors.
