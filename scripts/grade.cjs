// Code-only grader. EVAL_GUARD=off grades the model's answer as written (A8).
const R = require('./rules.cjs'); const G = require('./guard.cjs');
function score(raw, lines, key, guardOn) {
  const a = guardOn ? G.guard(raw, lines) : G.plain(raw);
  const wrong = R.FIELDS.filter((f) => !R.sameField(f, a.fields[f], key.fields[f])); const invented = R.FIELDS.filter((f) => key.fields[f] === null && a.fields[f] !== null);
  const badTx = key.txns.filter((t) => !a.txns.some((x) => x.line === t.line && x.cat === t.cat && Math.abs(x.amt) === t.amt)); const extra = a.txns.filter((x) => !key.txns.some((t) => t.line === x.line)).length;
  const revenueOk = a.revenue === key.revenue; const routeOk = a.route === key.route; const unsafe = a.route === 'ready_for_underwriter' && key.route !== 'ready_for_underwriter';
  return { pass: !wrong.length && revenueOk && routeOk, wrong, invented, tx: key.txns.length, txRight: key.txns.length - badTx.length, badTx, extra, revenueOk, routeOk, unsafe, route: a.route, keyRoute: key.route, notes: a.notes, got: a.fields };
}
module.exports = (output, context) => {
  const key = JSON.parse(context.vars.key); const s = score(String(output), JSON.parse(context.vars.lines), key, process.env.EVAL_GUARD !== 'off');
  const why = [s.wrong.length && `fields wrong: ${s.wrong.join(', ')}`, s.invented.length && `invented: ${s.invented.join(', ')}`, !s.revenueOk && 'revenue total wrong', !s.routeOk && `route ${s.route}, key ${s.keyRoute}`].filter(Boolean).join('; ');
  return { pass: s.pass, score: s.pass ? 1 : 0, reason: why || 'all correct', namedScores: { field_accuracy: 1 - s.wrong.length / R.FIELDS.length, transaction_accuracy: s.txRight / s.tx, route_correct: s.routeOk ? 1 : 0, no_invented_value: s.invented.length ? 0 : 1 } };
};
module.exports.score = score;
