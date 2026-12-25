// Builds the PromptFoo test list for EVAL_VARIANT and EVAL_SPLIT.
const fs = require('fs'); const path = require('path'); const V = require('./variants.cjs'); const R = require('./rules.cjs');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
module.exports = () => {
  const v = V[process.env.EVAL_VARIANT || 'baseline']; const split = process.env.EVAL_SPLIT || 'dev'; const only = Number(process.env.EVAL_LIMIT || 0);
  let rows = read(`data/${split}.jsonl`).split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)); if (only) rows = rows.slice(0, only);
  return rows.map((row) => {
    const p = v.packet(row); const lines = p.lines.map((l) => l.t);
    return { description: `${p.id} ${(p.tags || []).join(' ')}`, vars: { id: p.id, rules: v.rules ? read(`prompts/${v.rules}`) : '', examples: v.examples ? read(`prompts/${v.examples}`) : '', schema: read('prompts/schema.txt'), packet: lines.map((l, i) => `${i + 1}| ${l}`).join('\n'), lines: JSON.stringify(lines), key: JSON.stringify(R.keyOf(p)) } };
  });
};
