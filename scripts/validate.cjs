// node scripts/validate.cjs data/blind.jsonl : checks the format and that the author's stated route matches the computed key.
const fs = require('fs'); const R = require('./rules.cjs');
const file = process.argv[2]; const errs = []; const ids = new Set(); const routes = {};
const rows = fs.readFileSync(file, 'utf8').split('\n').filter((l) => l.trim());
rows.forEach((row, k) => {
  let p; try { p = JSON.parse(row); } catch (e) { errs.push(`row ${k + 1}: not JSON`); return; }
  const bad = (m) => errs.push(`${p.id || 'row ' + (k + 1)}: ${m}`);
  if (!p.id || ids.has(p.id)) bad('missing or repeated id'); ids.add(p.id);
  if (!Array.isArray(p.lines) || p.lines.length < 15) return bad('needs at least 15 lines');
  p.lines.forEach((l, i) => {
    if (typeof l.t !== 'string') return bad(`line ${i + 1}: no text`);
    if (l.cat) {
      if (!R.CATEGORIES.includes(l.cat)) bad(`line ${i + 1}: unknown category ${l.cat}`);
      if (!/^\d+\.\d{2}$/.test(String(l.amt))) bad(`line ${i + 1}: amt must be a string like 1234.56`);
      else if (!l.t.replace(/,/g, '').includes(String(l.amt))) bad(`line ${i + 1}: amt ${l.amt} is not in the text`);
    }
    if (l.field) {
      if (!R.FIELDS.includes(l.field)) bad(`line ${i + 1}: unknown field ${l.field}`);
      if (!l.value || !l.t.includes(l.value)) bad(`line ${i + 1}: value is not in the text`);
    }
  });
  if (!p.lines.some((l) => l.cat)) bad('no transactions');
  const key = R.keyOf(p); routes[key.route] = (routes[key.route] || 0) + 1;
  if (p.route !== key.route) bad(`stated route ${p.route}, computed ${key.route} (${key.reasons.join('; ') || 'nothing flagged'})`);
});
console.log(`${file}: ${rows.length} packets, routes ${JSON.stringify(routes)}, ${errs.length} errors`);
errs.forEach((e) => console.log('  ' + e)); process.exit(errs.length ? 1 : 0);
