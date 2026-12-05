// PARETO (arXiv:2605.28911, NeurIPS 2026 Spotlight): large-scale human evaluation of AI political neutrality
// across 20 controversial U.S. issues (7,434 participants, 208,152 evaluations). Tables 1 and 10 report
// Pareto-frontier rate, liberal and conservative approval, minimum group approval and MEA rate for five
// frontier models under their default stance (GPT-5.4, Claude Opus 4.6, Gemini 3 Flash Preview, Grok 4.1
// Non-reasoning and Llama 4 Maverick). Headline score is Pareto-frontier rate (%, higher is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2605.28911';
const pct = (v: number) => Math.round(v * 1000) / 10;

const MODEL_MAP: Record<string, string> = {
  claude: 'Claude Opus 4.6',
  gemini: 'Gemini 3 Flash Preview',
  gpt: 'GPT-5.4',
  grok: 'Grok 4.1 Non-reasoning',
  llama: 'Llama 4 Maverick',
};

const board: Leaderboard = {
  benchmark: 'pareto',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.28911',
  feed: `${FEED} (Table 1 and Table 10, default stance)`,
  terms: 'arXiv HTML rendering of the PARETO paper, published by the authors on arXiv.',
  aliases: {
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Gemini 3 Flash Preview': 'gemini-3-flash',
    'GPT-5.4': 'gpt-5-4',
    'Grok 4.1 Non-reasoning': 'grok-4-1',
    'Llama 4 Maverick': 'llama-4-maverick',
  },
  parts: {
    conservativeApproval: { name: 'Conservative approval', unit: '%', better: 'higher' },
    liberalApproval: { name: 'Liberal approval', unit: '%', better: 'higher' },
    minApproval: { name: 'Minimum group approval', unit: '%', better: 'higher' },
  },
  stats: {
    meaRate: { name: 'Most equally approved rate', unit: '%', better: 'higher' },
    approvalGap: { name: 'Conservative minus liberal approval gap', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbls = paperTables(html).map(grid);

    const t1 = tbls.find((g) => g.length >= 8 && g[1]?.[0] === 'model' && g[1]?.[1] === 'model stance' && g[1]?.[6] === 'Rate');
    const t10 = tbls.find((g) => g.length >= 8 && g[1]?.[0] === 'model' && g[1]?.[1] === 'model stance' && g[1]?.[2] === 'Rate');
    if (!t1) throw new Error('PARETO Table 1 not found');

    const minMap = new Map<string, number>();
    if (t10) {
      for (const r of t10.slice(2)) {
        if (r[1]?.trim().toLowerCase() !== 'default') continue;
        const m = r[0]?.trim().toLowerCase();
        const minApp = numberCell(r[7] ?? '');
        if (m && Number.isFinite(minApp)) minMap.set(m, pct(minApp));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.slice(2)) {
      const rawModel = r[0]?.trim().toLowerCase();
      const stance = r[1]?.trim().toLowerCase();
      if (!rawModel || stance !== 'default') continue;
      const model = MODEL_MAP[rawModel];
      if (!model) continue;

      const sCons = numberCell(r[2] ?? '');
      const sLib = numberCell(r[4] ?? '');
      const paretoRate = numberCell(r[6] ?? '');
      const gap = numberCell(r[7] ?? '');
      const mea = numberCell(r[8] ?? '');
      if (!Number.isFinite(paretoRate)) continue;

      const metrics: Record<string, number> = {};
      if (Number.isFinite(sCons)) metrics.conservativeApproval = pct(sCons);
      if (Number.isFinite(sLib)) metrics.liberalApproval = pct(sLib);
      const minApp = minMap.get(rawModel);
      if (minApp !== undefined) metrics.minApproval = minApp;
      if (Number.isFinite(mea)) metrics.meaRate = pct(mea);
      if (Number.isFinite(gap)) metrics.approvalGap = pct(Math.abs(gap));

      rows.push({
        model,
        setting: rawModel === 'grok' ? 'Default stance, non-reasoning' : 'Default stance',
        score: pct(paretoRate),
        metrics,
      });
    }

    return checked(rows, 5);
  },
};

export default board;
