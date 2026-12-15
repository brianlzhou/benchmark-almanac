// ZendoWorld evaluates visual rule induction and active experimentation across 22 3D Zendo board-game rules.
// Table 5 of the benchmark-introducing paper publishes Win Rate (%), Avg Turns, and Label Accuracy (%) across five backbone models for VLM and VLP agents.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2607.08233';

// Exact backbone model identities stated in Section 4.3 prose introducing Table 5.
const MODEL_MAP: Record<string, string> = {
  GPT: 'GPT-5-mini',
  Gemma: 'Gemma 4 31B',
  Qwen: 'Qwen3.5-27B',
  Claude: 'Claude Opus 4.8',
  Gemini: 'Gemini 3.1 Pro Preview',
};

const parseLead = (s: string | undefined) => num((s ?? '').split(/\\pm|±/)[0]);

const board: Leaderboard = {
  benchmark: 'zendoworld',
  static: 'paper',
  url: 'https://arxiv.org/abs/2607.08233',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2607.08233 with robots.txt allowing HTML access.',
  harnesses: 'system',
  headline: 'ZendoWorld game win rate (%) across 22 visual rule-induction tasks for VLM and VLP agents (Table 5).',
  stats: {
    avg_turns: { name: 'Average turns to win', unit: 'count', better: 'lower' },
    label_acc: { name: 'Label accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (tbl) => tbl[0]?.[0] === 'Agent' && tbl[0]?.[1] === 'Model' && tbl[0]?.includes('Wins (%)'),
    );
    if (!t) throw new Error('ZendoWorld Table 5 not found');

    const rows: LeaderboardRow[] = [];
    let currentHarness = '';
    for (const r of t.slice(1)) {
      const agent = (r[0] ?? '').trim();
      if (agent) currentHarness = agent;
      const shortModel = (r[1] ?? '').trim();
      const score = num(r[2]);
      if (!currentHarness || !shortModel || score === undefined) continue;
      const avgTurns = parseLead(r[3]);
      const labelAcc = parseLead(r[4]);
      const metrics: Record<string, number> = {};
      if (avgTurns !== undefined) metrics.avg_turns = avgTurns;
      if (labelAcc !== undefined) metrics.label_acc = labelAcc;
      rows.push({
        model: MODEL_MAP[shortModel] ?? shortModel,
        harness: currentHarness,
        score,
        metrics,
      });
    }
    return checked(rows);
  },
};

export default board;
