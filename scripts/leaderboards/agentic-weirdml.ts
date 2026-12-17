// The May report uses the same 17 tasks as WeirdML v2 but gives the
// agents a sandbox, a GPU and training data before each submission.
import { createHash } from 'node:crypto';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const url = 'https://htihle.github.io/agentic_weirdml.html';

export function agenticWeirdML(html: string): LeaderboardRow[] {
  const start = html.indexOf('<h1 id="agentic-weirdml">');
  const end = html.indexOf('</main>', start);
  const body = text(html.slice(start, end));
  // Review any change to the published comparison or the rules together.
  const digest = createHash('sha256').update(body).digest('hex');
  if (start < 0 || end < start || digest !== 'aceb937bfa54a64094f44781773bcf5b346ad8e772a082b14ee882f8b7652b2b') {
    throw new Error('Review the Agentic WeirdML report');
  }
  const values = (pattern: RegExp) => {
    const match = body.match(pattern);
    if (!match) throw new Error('Missing Agentic WeirdML results');
    return match.slice(1).map(Number);
  };
  const [gpt, opus] = values(/Averaged over two runs, GPT-5\.5 scored ([\d.]+)% and Claude Opus 4\.7 scored ([\d.]+)%/);
  const [opusPath, opusText, gptPath, gptText] = values(
    /path runs \(Opus 4\.7: ([\d.]+)% vs\. ([\d.]+)%; GPT-5\.5: ([\d.]+)% vs\. ([\d.]+)%/,
  );
  const [gptTotal, opusTotal] = values(/two runs per model cost \$(\d+) in total for GPT-5\.5 and \$(\d+) for Opus 4\.7/);
  const [opusCost, gptCost] = values(/Opus 4\.7 \(\$1\.8 → \$([\d.]+) per task-run\) and only about 2× for GPT-5\.5 \(\$2\.6 → \$([\d.]+)\)/);
  const [opusWeights, gptWeights] = values(/Opus 4\.7 did this on (\d+) of the 17 tasks and GPT-5\.5 on (\d+) /);
  // Use the author's means and rounded per-task prices. Check their
  // consistency without reconstructing them from rounded inputs.
  const rows = [
    { model: 'GPT-5.5', harness: 'Codex CLI', score: gpt, cost: gptCost,
      metrics: { path: gptPath, plaintext: gptText, totalCost: gptTotal, embeddedWeights: gptWeights } },
    { model: 'Claude Opus 4.7', harness: 'Claude Code', score: opus, cost: opusCost,
      metrics: { path: opusPath, plaintext: opusText, totalCost: opusTotal, embeddedWeights: opusWeights } },
  ];
  for (const { score, cost, metrics: m } of rows) {
    if (![score, cost, ...Object.values(m)].every(Number.isFinite) ||
        Math.abs((m.path + m.plaintext) / 2 - score) > 0.100001 ||
        Math.abs(m.totalCost / 34 - cost) > 0.065 || cost <= 0 || m.embeddedWeights > 17) {
      throw new Error('Inconsistent Agentic WeirdML means or costs');
    }
  }
  return rows;
}

export default {
  benchmark: 'agentic-weirdml', url, feed: url, static: 'paper', harnesses: 'system',
  aliases: { 'GPT-5.5': 'gpt-5-5', 'Claude Opus 4.7': 'claude-opus-4-7' },
  terms: 'Håvard Tveit Ihle publishes both agent runs and their costs in the Agentic WeirdML report.',
  headline: 'Each agent made up to five submissions per task. The mean covers the best test accuracy for each of 17 tasks across two runs.',
  parts: {
    path: { name: 'File path', group: 'Submission mode', note: 'One run per agent. The agent submits a path to a code file.' },
    plaintext: { name: 'Plain text', group: 'Submission mode', note: 'One run per agent. The agent submits code as text.' },
  },
  stats: {
    cost: { name: 'Approximate cost per task', unit: 'usd', better: 'lower', note: 'The author rounds the cost per task across 34 task runs.' },
    totalCost: { name: 'Total cost for both runs', unit: 'usd', better: 'lower' },
    embeddedWeights: { name: 'Tasks with embedded weights', unit: 'count', note: 'Out of 17 tasks in the file path run. The author allowed these submissions.' },
  },
  async fetch() { return agenticWeirdML(await fetchText(url)); },
} satisfies Leaderboard;
