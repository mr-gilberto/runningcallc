# Sources and attribution

## Reused source code

`lib/training/vendor/vdot-runner.mjs` preserves the calculation functions of `dortaldt/vdot-runner/index.js`, commit `2875ac0b15a1b6c1ae472b4ba95c3f4deb323691`. It is MIT licensed; the complete licence and provenance accompany the file. Repository: https://github.com/dortaldt/vdot-runner .

The CommonJS export was converted to an ESM default export for browser compatibility; the original CommonJS file is retained for comparison.

The wrapper uses its Daniels/Gilbert performance equations, prediction and oxygen-cost inversion. Training intensity fractions are approximate physiological references, not a reproduction of official VDOT tables. Numerical domain values are never treated as exact measurements of the athlete.

`hoovercj/time-to-run` and `alarboulletmarin/zoned` were inspected for catalogue structure, author attribution and plan modelling. Their book-derived schedules and CC BY workout catalogue were not copied into this version. https://github.com/hoovercj/time-to-run ; https://github.com/alarboulletmarin/zoned .

## Primary methodological references

- Daniels: https://vdoto2.com/learn-more/training-definitions and https://support.vdoto2.com/v-o2-faq/ . Quality caps apply to actual weekly kilometres; long runs are capped at 30% and 150 minutes in this implementation. The fixed five-day schedule is the athlete's requested adaptation, not a claim about every Daniels programme.
- Higdon: https://www.halhigdon.com/training-programs/half-marathon-training/intermediate-2-half-marathon/ . The source's approach to race-based quality and comfortable endurance inspires this adaptation; the athlete's Monday/Thursday/Saturday calendar takes precedence. Series use estimated current 5K pace. This app's sustained-work block is a simplified alternative, not a transcription of Higdon's progressive tempo prescription.
- Hansons: https://hansons-running.com/content/training-plans and https://lukehumphreyrunning.com/long-run-pace-progression/ . The source uses six run days, Wednesday off, Tuesday quality, Thursday race-pace work and Sunday long run. Our adaptation instead follows the athlete's fixed five-day calendar. From the fifth week, the half-marathon strength session uses HMP minus 10 seconds per mile, converted to 6.2137 seconds per kilometre. The simplified workload is not the official schedule. Easy/long estimates come from our common physiological engine; they are not attributed to an unverified Hansons pace formula.
- Pfitzinger: https://www.pfitzingercoaching.com/about-the-plans and https://www.pfitzingercoaching.com/training-pace-table . Midweek endurance and threshold work inspire the structure. The engine estimates a threshold range corresponding to 45–60 minute race effort. Easy, medium and long pace estimates are our common model; the official current table does not publicly establish coefficients for those categories.
- McMillan: https://www.mcmillanrunning.com/training-plan-guide/ . Greg McMillan distinguishes sprint repetitions with recovery two to five times the work duration from speed repetitions with recovery of half the distance or an equal duration. This adaptation uses approximately three times the work for short repetitions and an equal duration for speed repetitions; Thursday resistance repetitions have brief recovery. Lengths, quality budgets and the five-day distribution are product choices. Pace estimates use our common model, not the proprietary McMillan calculator.
- Tinman: https://cdn4.sportngin.com/attachments/document/0116/3775/CriticalVelocityPPT_.pdf . Tom Schwartz’s authored 2016 presentation defines CV as an effort sustainable for 30–35 minutes, gives kilometre repetitions and describes increasing repetition length or reducing recovery. Our model estimates the pace associated with that duration instead of copying his pace tables. The 800/1000/1200-metre progression, 90/75/60-second recovery cycle, Thursday resistance work, quality limits and fixed five-day calendar form an original adaptation. No official endorsement or complete Tinman programme is implied.
- FIRST: https://www.furman.edu/first/services-training-programs/ and https://www.furman.edu/first/wp-content/uploads/sites/168/2020/01/Fast-Results.pdf . The original method has three quality runs plus two gentle cross-training sessions. This version keeps its public pace rules but adds the athlete's two medium runs and follows the fixed five-day calendar; it is not the original FIRST schedule. The publicly hosted simplified guide specifies current 5K pace for intervals, plus 40–50 seconds/mile for tempo and 75–90 seconds/mile for long running. This older simplified guidance is not the complete modern book table.

Default workload, preparation progression, exercise allocation and calendar adaptation are original product choices. Author names identify inspiration, not endorsement. Goal-derived paces are explicitly marked as projections; a recent race changes the training basis.

The shared baseline was checked against three observed official V.O2 results; see `VERIFICATION.md` for values and the one-second comparison tolerance.

## Preparation length references

The editable product defaults are 8 weeks for 5K/10K, 12 for half-marathon and 18 for marathon. Public intermediate programmes establish these useful reference lengths: https://www.halhigdon.com/training-programs/5k-training/intermediate-5k/ ; https://www.halhigdon.com/training-programs/10k-training/intermediate-10k/ ; https://www.halhigdon.com/training-programs/half-marathon-training/intermediate-2-half-marathon/ ; https://www.halhigdon.com/training-programs/marathon-training/intermediate-2-marathon/ . These lengths are not attributed to all seven authors or claimed to be ideal for every runner. The original progression and taper rules are documented in ARCHITECTURE.md; no published schedule was copied.

## Automatic volume profiles

The automatic volume selector distinguishes published facts from our own intermediate profiles. Pfitzinger level 2 publishes 48–55 km for the first half-marathon week and 48–56 km for the first marathon week: https://www.pfitzingercoaching.com/halfmarathonplans ; https://www.pfitzingercoaching.com/marathonplans . We select the published lower end, 48 km, and adapt the calendar to five or six run days. The original level 2 calendar differs.

Other per-method and per-distance values in volume.js are original product profiles. They are labelled adapted, not claimed as an author's universal kilometre recommendation. In particular, McMillan explicitly notes that mileage depends on the athlete, rather than a single example: https://www.mcmillanrunning.com/mcmillans-six-step-training-system/ . Adding a sixth day redistributes the same total rather than prescribing a volume increase. Existing five-day adaptations now also allow a sixth easy Wednesday; Sunday remains off.

## Independent race equivalences

Daniels/Gilbert uses the already attributed MIT performance equations, not a new proprietary calculator integration. V.O2 explains that equivalents describe comparable physiological performances, not guaranteed predictions, and that training focus, volume, course and weather affect distance-specific results: https://support.vdoto2.com/2022/03/equivalent-performances/ . Its published 22:38 5K / 3:35:59 marathon example is checked with a three-second approximation tolerance.

Riegel uses T2 = T1 × (D2/D1)^1.06. The exponent is an explicitly labelled common variant, not claimed as the universal or original 1981 fitted exponent. Primary research presents this default and explains why individual fatigue parameters vary: Drake, Finke and Ferguson, “Modelling human endurance: power laws vs critical power”, https://link.springer.com/article/10.1007/s00421-023-05274-5 . Riegel's original paper: https://www.rrtc.net/Articles/ARHE.pdf . A single 10K cannot calibrate an individual's fatigue exponent or establish marathon preparation.

Goal benchmarks and predictor estimates share this pure domain module but have separate inputs. Neither coaching-method names nor proprietary McMillan/Tinman prediction formulas are invented. No copyrighted pace tables or published training schedules were copied.
