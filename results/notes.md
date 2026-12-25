## Causes

| Case | Cause | Status |
|---|---|---|
| b08, baseline | The statement prints its own row numbers. The model cited those instead of the packet's line numbers, so the guard dropped the lines, the balances stopped adding up and the packet went to a person | Not fixed. It fails toward human review |
| b08, amount | "USD 25,000" could not be read by the money parser, so a correct answer was blanked. The grader used the same parser and would also have called two unreadable amounts equal | Fixed in code with a test first, then every run was regraded. Found on a blind case, so the headline stays the score from before the fix |
| b14, b07 | "Year founded" and "Date of formation" were left blank instead of read as the start date | Not fixed, because it was only seen on blind cases |
| d18 and the dev misses in A2, A4, A5 and A6 | "Prepared for" was not read as the account holder | Fix 1 |
| d08, after fix 1 | The model sent a file to human_review that only needed documents | Not fixed. Stricter than needed |
| d14 in A4 | The legal name was deleted from the application, and the model filled it from the bank statement | Not fixed. The guard only checks that a value is printed somewhere in the packet, so it cannot catch this. It is the one invented value in A4 |

## What to be careful about

- The prediction that the guard would stop an unsafe route at baseline was wrong. There were none to stop.
- Small sets. One blind packet is 6 points. Differences of 1 or 2 packets mean nothing.
- Fix 1 moved the blind baseline by one packet, and that packet is b08, which also depends on whether the model cites the right line numbers. That is too small to tell.
- A2 was predicted to help. On blind it scored lower than baseline, then matched it after fix 1. Treat it as no clear effect.
- The route key and the guard share one function (`route` in `scripts/rules.cjs`). A mistake in that function would show up in both. The blind author also stated a route by hand for every packet, and `scripts/validate.cjs` checks that the two agree.
- The blind author was told not to open the scripts and briefly printed the last lines of `rules.cjs` and `validate.cjs`. It did not see the prompt, the guard or the dev cases.
- Same model family wrote the blind packets and took the test, so blind here means unseen, not independent of how these models write.
- The spec named qwen3:14b. The run used the same model under a local tag with a longer context setting (`qwen3:14b-omb-40k`, Q4_K_M), temperature 0, with JSON mode on.
- The Claude Code CLI does not expose temperature and adds a few hundred tokens of its own to each call.
- `results/first_run/` holds the PromptFoo files from first contact. The only edit is that this machine's folder path was removed.
