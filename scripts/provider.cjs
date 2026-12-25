// PromptFoo provider. Modes (EVAL_MODE):
//   live   : claude-haiku-5-5 through the Claude Code CLI, or a local Ollama model for A7. Saves raw output to results/raw/.
//   replay : reads results/raw/ again. No key, no model, same graders.
const { spawn } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path');
const MODEL = process.env.EVAL_MODEL || 'claude-haiku-5-5'; const LOCAL = process.env.EVAL_LOCAL_MODEL || 'qwen3:14b';
const SYSTEM = 'You are a careful document reader. You output JSON only.';
function claude(prompt) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--model', MODEL, '--system-prompt', `"${SYSTEM}"`, '--tools', '""', '--strict-mcp-config', '--setting-sources', '""', '--no-session-persistence', '--output-format', 'json'];
    const p = spawn('claude', args, { cwd: os.tmpdir(), shell: true, windowsHide: true }); let out = '', err = '';
    p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d)); p.on('error', reject);
    p.on('close', () => { try { const j = JSON.parse(out); if (j.is_error) throw new Error(j.result); resolve({ output: j.result, cost: j.total_cost_usd, ms: j.duration_api_ms, model: Object.keys(j.modelUsage || {}).join(',') }); } catch (e) { reject(new Error(`claude CLI: ${e.message} ${err.slice(0, 200)} ${out.slice(0, 200)}`)); } });
    p.stdin.end(prompt);
  });
}
async function ollama(prompt) {
  const t = Date.now();
  const r = await fetch('http://127.0.0.1:11434/api/chat', { method: 'POST', body: JSON.stringify({ model: LOCAL, stream: false, think: false, format: 'json', options: { temperature: 0, num_ctx: 8192 }, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }] }) });
  const j = await r.json(); if (!j.message) throw new Error(JSON.stringify(j).slice(0, 200)); return { output: j.message.content, cost: 0, ms: Date.now() - t, model: LOCAL };
}
module.exports = class {
  id() { return process.env.EVAL_VARIANT === 'A7_model_swap' ? `ollama:${LOCAL}` : `claude-code-cli:${MODEL}`; }
  async callApi(prompt, context) {
    const variant = process.env.EVAL_VARIANT || 'baseline'; const dir = path.join(__dirname, '../results/raw', variant); const file = path.join(dir, `${context.vars.id}.json`);
    if (process.env.EVAL_MODE === 'replay') { const s = JSON.parse(fs.readFileSync(file, 'utf8')); return { output: s.output, cost: s.cost }; }
    try {
      const r = await (variant === 'A7_model_swap' ? ollama : claude)(prompt);
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify({ id: context.vars.id, variant, at: new Date().toISOString(), ...r }, null, 1));
      return { output: r.output, cost: r.cost };
    } catch (e) { return { error: e.message }; }
  }
};
