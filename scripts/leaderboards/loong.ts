// Loong evaluates long-context multi-document question answering across four reasoning categories.
// Reads the live overall results HTML table from the official MozerWang/Loong GitHub README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/MozerWang/Loong/main/README.md';

const num = (s: string) => {
  const cleaned = s.replace(/,/g, '.').replace(/[^0-9.\-]/g, '').trim();
  return cleaned ? Number(cleaned) : Number.NaN;
};

const board: Leaderboard = {
  benchmark: 'loong',
  url: 'https://github.com/MozerWang/Loong',
  feed,
  terms: 'The authors publish the full results table in the public MozerWang/Loong GitHub repository.',
  aliases: {
    'Gemini-1.5-pro': 'gemini-1-5-pro-may-2024',
    'GPT-4o': 'gpt-4o-may-2024',
    'GPT-4o-mini': 'gpt-4o-mini',
    'Claude3.5-Sonnet': 'claude-3-5-sonnet',
    'Claude3-Haiku': 'claude-3-haiku',
    'GLM4-9B-Chat': 'glm-4-9b-chat',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Phi-3-small': 'phi-3-small-7-4b',
    'Phi-3-mini': 'phi-3-mini-128k-instruct',
  },
  parts: {
    spotlight: { name: 'Spotlight Locating', group: 'Task' },
    comparison: { name: 'Comparison', group: 'Task' },
    clustering: { name: 'Clustering', group: 'Task' },
    reasoning: { name: 'Chain of Reasoning', group: 'Task' },
  },
  stats: {
    perfectRate: { name: 'Perfect rate', unit: '%', better: 'higher', note: 'Share of multi-document questions achieving a full 100 score.' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const tables = paperTables(md).map(grid);
    const overall = tables.find((t) =>
      t[0]?.some((c) => /Spotlight Locating/i.test(c)) &&
      t[0]?.some((c) => /Overall/i.test(c)) &&
      !t.some((r) => /Set1/i.test(r[0] ?? '')),
    );
    if (!overall) throw new Error('Missing Loong overall results table in README');

    const rows: LeaderboardRow[] = [];
    for (const cells of overall.slice(1)) {
      const model = (cells[0] ?? '').replace(/\s+/g, ' ').trim();
      if (!model || /^Models?$/i.test(model) || /^Avg/i.test(model)) continue;
      if (cells.length < 12) continue;
      const score = num(cells[10] ?? '');
      if (!Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      const spotlight = num(cells[2] ?? '');
      const comparison = num(cells[4] ?? '');
      const clustering = num(cells[6] ?? '');
      const reasoning = num(cells[8] ?? '');
      const pr = num(cells[11] ?? '');
      if (Number.isFinite(spotlight)) metrics.spotlight = spotlight;
      if (Number.isFinite(comparison)) metrics.comparison = comparison;
      if (Number.isFinite(clustering)) metrics.clustering = clustering;
      if (Number.isFinite(reasoning)) metrics.reasoning = reasoning;
      if (Number.isFinite(pr)) metrics.perfectRate = Math.round(pr * 1000) / 10;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 11);
  },
};

export default board;
