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

Every method uses the athlete's fixed five-run calendar: Monday and Thursday repetitions, Tuesday and Friday medium running, Saturday long running, Wednesday and Sunday rest. The selected method changes pace rules, repetition length, recovery and workload allocation. This is an adaptation; it is not the original three-run FIRST or six-run Hansons schedule. Inputs that cannot fit two quality sessions within the block limits are rejected explicitly.

## Buildless page and relative preparation

The active frontend loads native ES modules with no React, Vite, CDN or API requests. Browser QA ran at `/runningcallc/`, the same repository subpath used by GitHub Pages. Checked live goal changes, short/long repetition tabs, independent pace calculation with missing weekly kilometres, all-week tab generation, custom length, selected-week clamping, arrow/Home navigation, method selection and stored preferences after reload. A 320-pixel viewport had no page overflow; the week strip scrolls inside its own container. Race week replaces the last Saturday long run with the goal distance and time. No calendar dates appear.

Domain tests cover 8/12/18-week defaults, custom 4–24-week lengths, every method's two quality sessions and five-day schedule, race placement, taper, unchanged pace units and legacy API parity. Native module references and static package contents are checked independently.

## Author catalogue update

80/20 was removed and replaced by Greg McMillan and Tom “Tinman” Schwartz, leaving seven choices. Checks cover method-specific repetition distances, recovery timing, Tinman’s 30–35-minute modelled effort and migration of an old saved 80/20 selection without losing goal or volume. Existing official Daniels comparisons remain unchanged.

## Goal adjustment controls

Time and pace/km now have native sliders, keyboard support and −/+ buttons. Time buttons change one minute; pace buttons change five seconds/km. Empty hour/minute/second parts count as zero, and empty fields display 0 after blur. A 10K in 50 minutes remains valid when hours are cleared. Browser checks verified changes in both directions, exact half-marathon distance conversion, plan updates and preference persistence. The 320-pixel layout has no page overflow; sliders have a 44-pixel interaction height. Focused sliders also accept wheel changes without intercepting page scrolling elsewhere. Automated regression checks cover empty input, hour/minute carry, pace units, finish-time rounding and the existing calculation limits at both slider endpoints.

## Method explanations

Each of the seven methods now displays author priorities, the actual pace-estimation approach used here, runner profile and a reason to choose it. All have a primary-source link. Browser checks confirmed all four sections for every method, correct switching without goal errors, and no page overflow at 320 pixels. The descriptions distinguish published author principles from our own calculator estimates and calendar adaptations. Changing time or pace does not replace the explanation or repeatedly announce its full text.

## Repetition notes and terminology

The interface replaces the vague duration warning with a concrete shorter alternative at the same pace. A 1,000-metre fast repetition at 5:12/km suggests 800 metres in 4:10; a short 600-metre repetition at 3:35/km suggests 500 metres in 1:48. Linked asterisks explain each column and the suggestion below the table. Browser checks covered the link destination, long and short tables, preserved original reference times, Hansons race-pace wording, Tinman controlled-effort wording and mobile overflow. The duration caps remain transparent product references for these repetitions rather than limits on normal runs. A regression test checks shorter alternatives, unchanged pace and the full range's slow-end duration.
