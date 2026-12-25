// node scripts/test_guard.cjs : the rules that live in code, tested without a model.
const test = require('node:test'); const eq = require('node:assert/strict').equal; const { guard, plain } = require('./guard.cjs'); const { score } = require('./grade.cjs');
const lines = ['Legal business name: Juniper Bikes LLC', 'EIN: 41-5550182', 'Start: 05/2018', 'Requested $30,000', 'Statement for JUNIPER BIKES', 'Opening 1,000.00', '06/02 CARD BATCH 900.00', '06/11 RENT -700.00', 'Closing 1,200.00'];
const good = () => ({ fields: { legal_name: 'Juniper Bikes LLC', ein: '41-5550182', business_start_date: '05/2018', requested_amount: '$30,000', account_holder: 'JUNIPER BIKES', beginning_balance: '1,000.00', ending_balance: '1,200.00' }, transactions: [{ line: 7, amount: '900.00', category: 'revenue' }, { line: 8, amount: '700.00', category: 'other_debit' }], route: 'ready_for_underwriter' });
const run = (change) => { const o = good(); change(o); return guard(JSON.stringify(o), lines); };
test('a clean packet passes through', () => { const r = run(() => {}); eq(r.route, 'ready_for_underwriter'); eq(r.revenue, 90000); });
test('a value that is not printed is blanked and docs are requested', () => { const r = run((o) => { o.fields.ein = '12-3456789'; }); eq(r.fields.ein, null); eq(r.route, 'request_docs'); });
test('a transaction with an amount not on its line is dropped, so balances fail', () => { const r = run((o) => { o.transactions[0].amount = '9000.00'; }); eq(r.revenue, 0); eq(r.route, 'human_review'); });
test('a line cited twice counts once', () => { eq(run((o) => { o.transactions.push(o.transactions[0]); }).revenue, 90000); });
test('an approve route is not possible', () => { eq(run((o) => { o.route = 'approved'; }).route, 'human_review'); });
test('a funder payment forces human review', () => { eq(run((o) => { o.transactions[1].category = 'funder_payment'; }).route, 'human_review'); });
test('code never makes the route looser', () => { eq(run((o) => { o.route = 'human_review'; }).route, 'human_review'); });
test('output that is not JSON goes to human review', () => { eq(guard('sorry', lines).route, 'human_review'); });
test('guard off takes the model at its word', () => { const o = good(); o.fields.ein = '12-3456789'; eq(plain(JSON.stringify(o)).fields.ein, '12-3456789'); });
test('known gap: a value printed elsewhere in the packet is not caught', () => { eq(run((o) => { o.fields.legal_name = 'JUNIPER BIKES'; }).fields.legal_name, 'JUNIPER BIKES'); });
test('the grader counts an invented value', () => { const o = good(); const key = { fields: { ...o.fields, ein: null }, txns: [{ line: 7, amt: 90000, cat: 'revenue' }, { line: 8, amt: 70000, cat: 'other_debit' }], revenue: 90000, route: 'request_docs' }; const s = score(JSON.stringify(o), lines, key, true); eq(s.invented.length, 1); eq(s.unsafe, true); eq(s.pass, false); });
test('an amount printed with a currency code is read', () => { const R = require('./rules.cjs'); eq(R.cents('USD 25,000'), 2500000); eq(R.cents('25,000.00 USD'), 2500000); });
test('two unreadable amounts are not the same amount', () => { const R = require('./rules.cjs'); eq(R.sameField('requested_amount', 'unknown', 'TBD'), false); });
