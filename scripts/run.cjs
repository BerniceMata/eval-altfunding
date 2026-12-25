// node scripts/run.cjs live|replay|regrade <variant|all>
// live calls the model. replay regrades saved outputs into a scratch file. regrade does the same and overwrites results/.
// variants: <dev|blind|both> [limit]
const { spawnSync } = require('child_process'); const path = require('path'); const fs = require('fs'); const V = require('./variants.cjs');
const [mode = 'replay', which = 'all', split = 'both', limit = ''] = process.argv.slice(2); const root = path.join(__dirname, '..');
const bin = process.env.PROMPTFOO_BIN || path.join(root, 'node_modules/promptfoo/dist/src/entrypoint.js'); let bad = 0;
const jobs = []; for (const v of which === 'all' ? Object.keys(V) : which.split(',')) for (const s of split === 'both' ? ['dev', 'blind'] : [split]) { jobs.push([v, s, 'on']); if (v === 'baseline' && mode !== 'live') jobs.push([v, s, 'off']); }
for (const [v, s, g] of jobs) {
  const name = `${g === 'off' ? 'A8_guard_off' : v}_${s}`; const out = limit ? path.join(root, 'results', `smoke_${name}.json`) : path.join(root, 'results', `${name}.json`);
  const tmp = mode === 'replay' ? path.join(root, 'results', `.replay_${name}.json`) : out;
  const r = spawnSync(process.execPath, [bin, 'eval', '-c', 'promptfooconfig.yaml', '--no-cache', '--no-table', '--no-progress-bar', '--no-write', '-o', tmp], { cwd: root, encoding: 'utf8', env: { ...process.env, EVAL_MODE: mode === 'live' ? 'live' : 'replay', EVAL_VARIANT: v, EVAL_SPLIT: s, EVAL_LIMIT: limit, EVAL_GUARD: g, PROMPTFOO_DISABLE_TELEMETRY: '1', PROMPTFOO_DISABLE_UPDATE: '1' } });
  if (!fs.existsSync(tmp)) { console.log(name, 'FAILED', (r.stderr || r.stdout).slice(-600)); bad = 1; continue; }
  const text = fs.readFileSync(tmp, 'utf8'); // keep this machine's folder names out of the saved file
  fs.writeFileSync(tmp, text.split(JSON.stringify(root + path.sep).slice(1, -1)).join('').split(JSON.stringify(root).slice(1, -1)).join('.').split(root.split(path.sep).join('/')).join('.'));
  const st = JSON.parse(fs.readFileSync(tmp, 'utf8')).results.stats; console.log(`${name}: ${st.successes} of ${st.successes + st.failures + st.errors} packets pass${st.errors ? `, ${st.errors} errors` : ''}`); if (st.errors) bad = 1;
}
process.exit(bad);
