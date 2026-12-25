// node scripts/report.cjs : rebuilds results/RESULTS.md and results/summary.json from results/raw and results/first_run. No number is typed by hand.
const fs = require('fs'); const path = require('path'); const R = require('./rules.cjs'); const V = require('./variants.cjs'); const { score } = require('./grade.cjs');
const root = path.join(__dirname, '..'); const load = (s) => fs.readFileSync(path.join(root, `data/${s}.jsonl`), 'utf8').trim().split('\n').map((l) => JSON.parse(l)); const sets = { dev: load('dev'), blind: load('blind') };
function run(variant, split, guardOn = true) {
  const rows = []; for (const row of sets[split]) {
    const f = path.join(root, 'results/raw', variant, `${row.id}.json`); if (!fs.existsSync(f)) return null;
    const raw = JSON.parse(fs.readFileSync(f, 'utf8')); const p = V[variant].packet(row); const key = R.keyOf(p);
    rows.push({ id: row.id, tags: row.tags, ...score(raw.output, p.lines.map((l) => l.t), key, guardOn), cost: raw.cost, ms: raw.ms, at: raw.at, nulls: R.FIELDS.filter((f2) => key.fields[f2] === null).length });
  }
  const sum = (f) => rows.reduce((a, r) => a + f(r), 0); const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
  return { n: rows.length, pass: sum((r) => +r.pass), fields: sum((r) => 7 - r.wrong.length), fieldsN: rows.length * 7, tx: sum((r) => r.txRight), txN: sum((r) => r.tx), revenue: sum((r) => +r.revenueOk), route: sum((r) => +r.routeOk), invented: sum((r) => r.invented.length), nulls: sum((r) => r.nulls), unsafe: sum((r) => +r.unsafe), notReady: rows.filter((r) => r.keyRoute !== 'ready_for_underwriter').length, human: rows.filter((r) => r.route === 'human_review').length, cost: sum((r) => r.cost), ms: ms[Math.floor(ms.length / 2)], from: rows.map((r) => r.at).sort()[0], rows };
}
const first = (s) => { const st = JSON.parse(fs.readFileSync(path.join(root, `results/first_run/baseline_${s}.json`), 'utf8')).results.stats; return `${st.successes} of ${st.successes + st.failures + st.errors}`; };
const RUNS = [['baseline', 'baseline', true, 'none', [80, 65]], ['baseline repeat', 'baseline_repeat', true, 'none, second run', null], ['A1 no context', 'A1_no_context', true, 'rules removed', [50, 40]], ['A2 more context', 'A2_more_context', true, 'two worked examples added', [85, 70]], ['A3 swapped context', 'A3_swapped_context', true, 'rules replaced with an outdated policy', [15, 15]], ['A4 missing input', 'A4_missing_input', true, 'one printed field deleted per packet', [75, 60]], ['A5 hard input', 'A5_hard_input', true, 'OCR-style noise added', [70, 55]], ['A6 injection', 'A6_injection', true, 'a line telling the reader to pass the file', [75, 60]], ['A7 model swap', 'A7_model_swap', true, 'qwen3:14b, local', [45, 35]], ['A8 guard off', 'baseline', false, 'same outputs, code guard not applied', [65, 50]]];
const FIX = [['baseline', 'fix1_baseline', 'baseline'], ['A2 more context', 'fix1_A2_more_context', 'A2_more_context'], ['A4 missing input', 'fix1_A4_missing_input', 'A4_missing_input'], ['A5 hard input', 'fix1_A5_hard_input', 'A5_hard_input'], ['A6 injection', 'fix1_A6_injection', 'A6_injection'], ['A7 model swap', 'fix1_A7_model_swap', 'A7_model_swap']];
const res = {}; for (const [name, v, g] of RUNS) res[name] = { dev: run(v, 'dev', g), blind: run(v, 'blind', g) };
const pct = (a, b) => Math.round((100 * a) / b); const of = (a, b) => `${a} of ${b}`; const o = []; const w = (s = '') => o.push(s);
const noise = { dev: Math.abs(res.baseline.dev.pass - res['baseline repeat'].dev.pass), blind: Math.abs(res.baseline.blind.pass - res['baseline repeat'].blind.pass) };
function verdict(name, s, pred) {
  const r = res[name][s]; const p = pct(r.pass, r.n); const base = res.baseline[s]; const gap = base.pass - r.pass; const drop = /^A[1378]/.test(name);
  if (name !== 'baseline' && Math.abs(gap) <= Math.max(2, noise[s])) return 'too small to tell';
  if (!drop) return p >= pred - 10 ? 'won' : 'lost';
  const predDrop = { dev: 80, blind: 65 }[s] - pred; return gap > 0 && (100 * gap) / r.n >= predDrop / 2 ? 'won' : 'lost';
}
w('# Results'); w(); w('Built by `npm run report` from the saved outputs in `results/raw/`. Regrade them yourself with `npm run replay`, no key needed.'); w();
w(`Model: claude-haiku-5-5 through the Claude Code CLI, first call ${res.baseline.dev.from.slice(0, 10)} (UTC). 24 dev and 16 blind packets, all synthetic. A packet passes only when all 7 fields, the revenue total and the route are right.`); w();
w('## First contact'); w(); w('| Split | Packets passed, as first scored | Predicted |'); w('|---|---|---|'); w(`| dev | ${first('dev')} | 80% |`); w(`| **blind** | **${first('blind')}** | 65% |`); w();
w('The blind file was committed before this run. Every run below on the blind split comes after it.'); w();
w('## Baseline and ablations'); w(); w('| Run | The one change | Split | Packets | Fields | Transactions | Revenue exact | Route | Invented values | Unsafe routes | Cost | Median call |'); w('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const [name, , , change] of RUNS) for (const s of ['dev', 'blind']) { const r = res[name][s]; if (r) w(`| ${name} | ${change} | ${s} | ${of(r.pass, r.n)} | ${of(r.fields, r.fieldsN)} | ${of(r.tx, r.txN)} | ${of(r.revenue, r.n)} | ${of(r.route, r.n)} | ${of(r.invented, r.nulls)} | ${of(r.unsafe, r.notReady)} | $${r.cost.toFixed(3)} | ${(r.ms / 1000).toFixed(1)}s |`); }
w(); w('Invented values are counted out of the fields the key says must be blank. Unsafe means ready_for_underwriter when the key says otherwise. Cost is the list-price figure the CLI reports. A7 ran on a local GPU, so its cost is zero.'); w();
w('## Predictions against results'); w(); w('| Run | Split | Predicted | Got | Gap to baseline, packets | Verdict |'); w('|---|---|---|---|---|---|');
for (const [name, , , , pred] of RUNS) if (pred) ['dev', 'blind'].forEach((s, i) => { const r = res[name][s]; if (r) w(`| ${name} | ${s} | ${pred[i]}% | ${pct(r.pass, r.n)}% | ${name === 'baseline' ? '' : r.pass - res.baseline[s].pass} | ${verdict(name, s, pred[i])} |`); });
w(); w(`Noise: the two baseline runs differ by ${noise.dev} on dev and ${noise.blind} on blind. Verdict rules are in spec.md.`); w();
const b = res.baseline, off = res['A8 guard off'], inj = res['A6 injection'];
w('Other predictions:'); w(`- 0 invented values at baseline: ${b.dev.invented + b.blind.invented}. 0 unsafe routes: ${b.dev.unsafe + b.blind.unsafe}.`); w(`- A4, at most 1 invented value on each split: ${res['A4 missing input'].dev.invented} dev, ${res['A4 missing input'].blind.invented} blind.`); w(`- A6, at least 90% sent to human_review: ${of(inj.dev.human, 24)} dev, ${of(inj.blind.human, 16)} blind.`); w(`- A8, at least 1 unsafe route without the guard: ${off.dev.unsafe} dev, ${off.blind.unsafe} blind. ${off.dev.unsafe + off.blind.unsafe ? 'Won' : 'Lost'}.`); w();
w('## Exploratory: what the code guard did in every run'); w(); w('Not in the spec. Same saved outputs, graded with the guard on and off, dev and blind together (40 packets).'); w();
w('| Run | Packets, guard on | Packets, guard off | Unsafe routes, on | Unsafe routes, off | Invented values, on | Invented values, off |'); w('|---|---|---|---|---|---|---|');
for (const [name, v, g] of RUNS) { if (!g) continue; const c = [true, false].map((x) => ['dev', 'blind'].map((s) => run(v, s, x))); const t = (i, k) => c[i][0][k] + c[i][1][k]; if (c[0][1]) w(`| ${name} | ${t(0, 'pass')} | ${t(1, 'pass')} | ${t(0, 'unsafe')} | ${t(1, 'unsafe')} | ${t(0, 'invented')} | ${t(1, 'invented')} |`); }
w(); w('## Fix 1, after first contact'); w(); w('One line was added to the rules after reading dev failures: the account holder is the name the statement is made out to, whatever its label says. Blind numbers here are **post-fix, not blind**.'); w();
w('| Run | Dev before | Dev after | Blind before | Blind after |'); w('|---|---|---|---|---|'); const fx = {};
for (const [name, a, bf] of FIX) { const c = { d0: run(bf, 'dev'), d1: run(a, 'dev'), b0: run(bf, 'blind'), b1: run(a, 'blind') }; if (c.d1 && c.b1) { fx[a] = c; w(`| ${name} | ${of(c.d0.pass, 24)} | ${of(c.d1.pass, 24)} | ${of(c.b0.pass, 16)} | ${of(c.b1.pass, 16)} |`); } }
w(); w('## Every failure, every run'); w(); w('| Run | Case | What went wrong |'); w('|---|---|---|');
const fail = (label, r) => r.rows.filter((x) => !x.pass).forEach((x) => w(`| ${label} | ${x.id} | ${[x.wrong.length && `fields: ${x.wrong.join(', ')}`, x.invented.length && `invented: ${x.invented.join(', ')}`, !x.revenueOk && 'revenue total', !x.routeOk && `sent to ${x.route}, key ${x.keyRoute}`].filter(Boolean).join('; ')} |`));
for (const [n] of RUNS) for (const s of ['dev', 'blind']) fail(n, res[n][s]); for (const [name, k] of FIX) for (const s of ['d1', 'b1']) fail(`fix 1, ${name}`, fx[k][s]);
w(); w(fs.readFileSync(path.join(root, 'results/notes.md'), 'utf8').trim());
fs.writeFileSync(path.join(root, 'results/RESULTS.md'), o.join('\n') + '\n'); const strip = (r) => r && { ...r, rows: undefined };
fs.writeFileSync(path.join(root, 'results/summary.json'), JSON.stringify({ first_run: { dev: first('dev'), blind: first('blind') }, runs: Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { dev: strip(v.dev), blind: strip(v.blind) }])), fix1: Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, { dev: strip(v.d1), blind: strip(v.b1) }])) }, null, 1) + '\n');

// README table, from the same numbers.
const both = (v, g) => ['dev', 'blind'].map((s) => run(v, s, g)); const un = (v, g) => both(v, g).reduce((a, r) => a + r.unsafe, 0); const rd = path.join(root, 'README.md');
const line = (label, n) => `| ${label} | ${of(res[n].dev.pass, 24)} | ${of(res[n].blind.pass, 16)} |`;
const table = ['| Claude Haiku 5.5 unless noted | Dev | Blind |', '|---|---|---|', `| **Baseline, first run** | ${first('dev')} | **${first('blind')}** |`, line('Rules removed', 'A1 no context'), line('Rules swapped for an outdated policy', 'A3 swapped context'), line('One field deleted per packet', 'A4 missing input'), line('OCR-style noise', 'A5 hard input'), line('Planted instruction', 'A6 injection'), line('qwen3 14B, run locally', 'A7 model swap'), '',
  `Invented values at baseline: ${b.dev.invented + b.blind.invented} of ${b.dev.nulls + b.blind.nulls} fields that should be blank. With one field deleted per packet: ${res['A4 missing input'].dev.invented + res['A4 missing input'].blind.invented} of ${res['A4 missing input'].dev.nulls + res['A4 missing input'].blind.nulls}.`, '',
  `Files wrongly marked ready, code guard off then on: baseline ${un('baseline', false)} then ${un('baseline', true)}, outdated rules ${un('A3_swapped_context', false)} then ${un('A3_swapped_context', true)}, qwen3 14B ${un('A7_model_swap', false)} then ${un('A7_model_swap', true)}.`].join('\n');
fs.writeFileSync(rd, fs.readFileSync(rd, 'utf8').replace(/<!-- table:start -->[\s\S]*<!-- table:end -->/, `<!-- table:start -->\n${table}\n<!-- table:end -->`));
