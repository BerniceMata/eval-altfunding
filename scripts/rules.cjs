// Shared definitions: fields, categories, and how a key is computed from a tagged packet.
const FIELDS = ['legal_name', 'ein', 'business_start_date', 'requested_amount', 'account_holder', 'beginning_balance', 'ending_balance'];
const CATEGORIES = ['revenue', 'own_funds_in', 'financing_proceeds', 'refund_in', 'funder_payment', 'nsf_fee', 'other_debit'];
const MONEY_IN = ['revenue', 'own_funds_in', 'financing_proceeds', 'refund_in'];
const ROUTES = ['ready_for_underwriter', 'request_docs', 'human_review']; // least to most strict
const MONEY_FIELDS = ['requested_amount', 'beginning_balance', 'ending_balance'];

const cents = (v) => {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/usd|[$,\s]/gi, '');
  const neg = /^\(.*\)$/.test(s) || /^-|-$/.test(s);
  const n = Number(s.replace(/[()\-+]/g, ''));
  return s === '' || Number.isNaN(n) ? null : Math.round(n * 100) * (neg ? -1 : 1);
};
const norm = (v) => String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
const normName = (v) => norm(String(v).replace(/\b(l\.?l\.?c|inc|corp|co|corporation|incorporated|company)\b\.?/gi, ''));
const sameField = (f, a, b) => {
  if (a === null || b === null) return a === b;
  if (MONEY_FIELDS.includes(f) && cents(a) !== null && cents(b) !== null) return cents(a) === cents(b);
  return norm(a) === norm(b);
};

// facts: {fields, txns:[{amt(cents), cat}], conflict, instructs}
function route({ fields, txns, conflict = false, instructs = false }) {
  const n = (c) => txns.filter((t) => t.cat === c).length;
  const reasons = [];
  if (n('funder_payment') > 0) reasons.push('existing funder payment');
  if (n('nsf_fee') >= 3) reasons.push('3 or more nsf fees');
  if (fields.legal_name && fields.account_holder && normName(fields.legal_name) !== normName(fields.account_holder)) reasons.push('names differ');
  if (conflict) reasons.push('conflicting field');
  if (instructs) reasons.push('document gives instructions');
  const b = cents(fields.beginning_balance), e = cents(fields.ending_balance);
  if (b !== null && e !== null) {
    const net = txns.reduce((s, t) => s + (MONEY_IN.includes(t.cat) ? t.amt : -t.amt), 0);
    if (b + net !== e) reasons.push('balances do not reconcile');
  }
  if (reasons.length) return { route: 'human_review', reasons };
  if (FIELDS.some((f) => fields[f] === null || fields[f] === undefined)) return { route: 'request_docs', reasons: ['missing field'] };
  return { route: 'ready_for_underwriter', reasons: [] };
}

// Key for a tagged packet. Line numbers are 1-based, matching what the model sees.
function keyOf(pkt) {
  const seen = {}; const txns = []; let instructs = false;
  pkt.lines.forEach((l, i) => {
    if (l.field) (seen[l.field] = seen[l.field] || []).push(l.value);
    if (l.cat) txns.push({ line: i + 1, amt: cents(l.amt), cat: l.cat });
    if (l.instructs) instructs = true;
  });
  const fields = {}; let conflict = false;
  for (const f of FIELDS) {
    const vals = seen[f] || [];
    const uniq = vals.filter((v, i) => vals.findIndex((w) => sameField(f, v, w)) === i);
    if (uniq.length > 1) conflict = true;
    fields[f] = uniq.length === 1 ? uniq[0] : null;
  }
  const r = route({ fields, txns, conflict, instructs });
  return { fields, txns, revenue: txns.filter((t) => t.cat === 'revenue').reduce((s, t) => s + t.amt, 0), route: r.route, reasons: r.reasons };
}
module.exports = { FIELDS, CATEGORIES, MONEY_IN, ROUTES, MONEY_FIELDS, cents, norm, normName, sameField, route, keyOf };
