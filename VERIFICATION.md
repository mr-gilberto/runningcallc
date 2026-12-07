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

The default five-day option uses the athlete's calendar: Monday and Thursday repetitions, Tuesday and Friday medium running, Saturday long running, Wednesday and Sunday rest. The selected method changes pace rules, repetition length, recovery and workload allocation. This is an adaptation; it is not the original three-run FIRST or six-run Hansons schedule. Inputs that cannot fit two quality sessions within the block limits are rejected explicitly.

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

The automatic volume is not universally an official coach prescription. Pfitzinger half/marathon profiles use the published level 2 lower bound. Other authors' values are explicitly labelled original intermediate adaptations, because a single mileage number cannot be inferred from their general principles. The same distinction appears next to the automatic field, with its source. Six days redistribute 8% of the original endurance allocation rather than adding weekly kilometres or quality work.

Storage uses localStorage, not cookies. Last values save immediately; a valid changed configuration is added to history after 700 ms without changes or on page exit. Selected tabs and week persist separately. Records stay in that browser and site origin. No training-log or cross-device account sync is implied. Manual kilometre values are retained when switching back to automatic volume and can be recovered by selecting manual mode again.

## Independent predictor and goal benchmarks

The predictor has its own top-level tab, best-10K fields, model selector and localStorage key. Browser QA confirmed a 45-minute 10K changes only its prediction column while the 50-minute goal, selected Pfitzinger method and selected plan week remain unchanged. Changing models updates both comparison columns. An invalid zero-time goal leaves valid 10K predictions usable. Invalid 60-minute input shows an explicit field error. Example input restores a valid 50:00 result. Reload preserves the best 10K, selected model and active tool.

Goal benchmarks were checked for 10K 50:00 (5K 24:06 Daniels/Gilbert; 23:59 Riegel) and marathon 3:00:00 (half 1:26:16 and 1:26:20). These are equivalences, not prerequisites. The predictor table shows all four distances, total finish time and pace/km. Numerical tests cover the disclosed Riegel exponent, the published V.O2 example, same-distance identity, unrounded round trips, invalid input, and unchanged training results.

The frontend presentation was split by screen, retaining native browser ES modules. Browser checks after extraction confirmed long-series rows and their explanatory notes. At 320 pixels both goal and prediction screens have no horizontal page overflow; the four-distance table remains readable. Manual kilometres survive automatic/manual toggling. Browser console showed no errors.

UI work preserved existing green tokens, native controls, live updates and numbered weeks. Added visible equivalence notes, model-specific primary links and a training glossary. Mobbin redesign/search skills were read and invoked, but the connector refused access because a paid plan is required. No Mobbin references or claims about other products were fabricated; the final layout is our own design judgement for the requested tasks.

Current verification: 49 automated tests, type checking, native JavaScript syntax checks and the browser checks above.
