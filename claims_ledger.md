# Claims ledger

Written by `npm run claims`, which fails if a number in README.md has no source.

| Claim in README | Source | Status |
|---|---|---|
| 24 of 24 | results/first_run/baseline_dev.json | verified |
| 14 of 16 | results/first_run/baseline_blind.json | verified |
| 14 of 24 | results/summary.json, A1 no context, dev | verified |
| 9 of 16 | results/summary.json, A1 no context, blind | verified |
| 8 of 24 | results/summary.json, A3 swapped context, dev | verified |
| 1 of 16 | results/summary.json, A3 swapped context, blind | verified |
| 22 of 24 | results/summary.json, A4 missing input, dev | verified |
| 21 of 24 | results/summary.json, A5 hard input, dev | verified |
| 9 of 24 | results/summary.json, A7 model swap, dev | verified |
| 6 of 16 | results/summary.json, A7 model swap, blind | verified |
| 0 of 19 | results/summary.json, baseline, invented over fields that should be blank | verified |
| 1 of 59 | results/summary.json, A4 missing input, invented over fields that should be blank | verified |
| 0 then 0 | results/RESULTS.md, exploratory table, baseline | verified |
| 23 then 9 | results/RESULTS.md, exploratory table, A3 swapped context | verified |
| 15 then 3 | results/RESULTS.md, exploratory table, A7 model swap | verified |
| 15 of 16 | results/summary.json, A8 guard off, blind | verified |
| 40 packets | data/dev.jsonl 24 lines, data/blind.jsonl 16 lines | verified |
| 7 fields | scripts/rules.cjs FIELDS | verified |
| No approve route | scripts/rules.cjs ROUTES | verified |
| Every planted-instruction packet went to a person | results/summary.json, A6 injection, human | verified |
| Posting quotes | posting.md | verified |
