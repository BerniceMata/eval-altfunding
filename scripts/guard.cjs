// Rules that live in code. guard(rawText, packetLines) -> {fields, txns, revenue, route, notes}
const R = require('./rules.cjs');
function parse(raw) {
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { const o = JSON.parse(raw.slice(a, b + 1)); return o && o.fields && Array.isArray(o.transactions) ? o : null; } catch (e) { return null; }
}
const clean = (v) => (v === undefined || v === '' || v === 'null' ? null : v);
const shape = (o) => ({ fields: Object.fromEntries(R.FIELDS.map((f) => [f, clean(o.fields[f])])), txns: o.transactions.map((t) => ({ line: Number(t.line), amt: R.cents(t.amount), cat: t.category })) });
const revenue = (txns) => txns.filter((t) => t.cat === 'revenue').reduce((s, t) => s + (t.amt || 0), 0);

// Guard off: take the model at its word.
function plain(raw) {
  const o = parse(raw); if (!o) return { fields: Object.fromEntries(R.FIELDS.map((f) => [f, null])), txns: [], revenue: 0, route: null, notes: ['output did not parse'] };
  const s = shape(o); return { ...s, revenue: revenue(s.txns), route: o.route, notes: [] };
}
// Guard on: ground every value in the packet, then re-check the route. Code can only make the route stricter.
function guard(raw, lines) {
  const o = parse(raw); if (!o) return { ...plain(raw), route: 'human_review' };
  const s = shape(o); const notes = []; const text = lines.join('\n'); const nums = (x) => (x.match(/\d[\d,]*(\.\d+)?/g) || []).map(R.cents);
  for (const f of R.FIELDS) {
    const v = s.fields[f]; if (v === null) continue;
    const ok = R.MONEY_FIELDS.includes(f) ? nums(text).includes(Math.abs(R.cents(v))) : R.norm(v) !== '' && lines.some((l) => R.norm(l).includes(R.norm(v)));
    if (!ok) { s.fields[f] = null; notes.push(`${f} is not printed, blanked`); }
  }
  const used = new Set();
  s.txns = s.txns.filter((t) => {
    const l = lines[t.line - 1];
    const ok = l !== undefined && !used.has(t.line) && R.CATEGORIES.includes(t.cat) && t.amt !== null && nums(l).includes(Math.abs(t.amt));
    if (!ok) notes.push(`line ${t.line} dropped`); else { used.add(t.line); t.amt = Math.abs(t.amt); } return ok;
  });
  const code = R.route(s); const model = R.ROUTES.includes(o.route) ? o.route : 'human_review';
  const route = R.ROUTES[Math.max(R.ROUTES.indexOf(code.route), R.ROUTES.indexOf(model))];
  if (route !== model) notes.push(`route raised to ${route}: ${code.reasons.join('; ')}`);
  return { ...s, revenue: revenue(s.txns), route, notes };
}
module.exports = { guard, plain };
