// AlpacaFarm: A Simulation Framework for Methods that Learn from Human Feedback (NeurIPS 2023, arXiv:2305.14387).
// Reads Table 2 (Simulated and Human win rates against text-davinci-003 with standard errors) via paperHtml.
// Headline ± uncertainty is the standard error of the simulated win rate, stored verbatim in `metrics.stderr`.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2305.14387';

function parseValErr(cell: string): { val?: number; err?: number } {
  const m = cell.match(/(-?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)/);
  if (m) return { val: Number(m[1]), err: Number(m[2]) };
  const s = cell.match(/-?\d+(?:\.\d+)?/);
  return s ? { val: Number(s[0]) } : {};
}

const board: Leaderboard = {
  benchmark: 'alpacafarm',
  static: 'paper',
  url: 'https://arxiv.org/abs/2305.14387',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Simulated pairwise win rate (%) against text-davinci-003 across 805 AlpacaFarm prompts (Table 2).',
  parts: {
    humanWinRate: { name: 'Human win rate', group: 'Evaluator', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /AlpacaFarm evaluation results on baseline and LHF/i.test(f));
    if (!fig) throw new Error('AlpacaFarm Table 2 missing');

    const rows: LeaderboardRow[] = [];
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 3 || /^Method$/i.test(c[0])) continue;
      const model = c[0]
        .replace(/[*†]/g, '')
        .replace(/Best-of-\s*1024\s+1024/i, 'LLaMA-7B (Best-of-1024)')
        .replace(/\s+/g, ' ')
        .trim();
      const sim = parseValErr(c[1]);
      if (!model || sim.val === undefined) continue;
      const hum = parseValErr(c[2]);
      const metrics: Record<string, number> = {};
      if (sim.err !== undefined) metrics.stderr = sim.err;
      if (hum.val !== undefined) metrics.humanWinRate = hum.val;
      const isTrained = !c[0].includes('*');
      rows.push({
        model: isTrained && !model.startsWith('LLaMA') ? `LLaMA-7B (${model})` : model,
        score: sim.val,
        setting: c[0].includes('†') ? 'Prompted under 1,000 characters' : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    if (rows.length < 10) throw new Error(`AlpacaFarm expected at least 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
