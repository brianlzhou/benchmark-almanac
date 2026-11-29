// ChemLLMBench: What can Large Language Models do in chemistry? (NeurIPS 2023, arXiv:2305.18365).
// Reads Table 7 (molecular property prediction accuracy across BBBP, BACE, HIV, Tox21, and ClinTox) via paperHtml.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { text } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2305.18365';

function firstNum(s: string): number | undefined {
  const m = s.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

function splitModelSetting(raw: string): { model: string; setting?: string } {
  const clean = raw.replace(/\bk\s+k\s*=\s*/g, 'k=').replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (!m) return { model: clean };
  return { model: m[1].trim(), setting: m[2].trim() };
}

const board: Leaderboard = {
  benchmark: 'chemllmbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2305.18365',
  feed: FEED,
  aliases: {
    'Llama2-13B-chat': 'llama-2-13b',
  },
  terms: PAPER_TERMS,
  headline: 'Mean accuracy (%) across five MoleculeNet molecular property prediction datasets in ChemLLMBench (Table 7).',
  parts: {
    bbbp: { name: 'BBBP', group: 'Property prediction', unit: '%' },
    bace: { name: 'BACE', group: 'Property prediction', unit: '%' },
    hiv: { name: 'HIV', group: 'Property prediction', unit: '%' },
    tox21: { name: 'Tox21', group: 'Property prediction', unit: '%' },
    clintox: { name: 'ClinTox', group: 'Property prediction', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const figs = [...html.matchAll(/<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>[\s\S]*?<\/figure>/gi)].map((m) => m[0]);
    const fig = figs.find((f) => /Accuracy .* of LLMs and baseline in molecular property prediction/i.test(f));
    if (!fig) throw new Error('ChemLLMBench Table 7 missing');

    const keys = ['bbbp', 'bace', 'hiv', 'tox21', 'clintox'] as const;
    const rows: LeaderboardRow[] = [];
    for (const tr of fig.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const c = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => text(x[1]));
      if (c.length < 6 || /^BBBP$/i.test(c[1])) continue;
      if (!c[0].trim()) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      keys.forEach((k, idx) => {
        const v = firstNum(c[1 + idx]);
        if (v !== undefined) {
          const pct = Math.round(v * 1000) / 10;
          metrics[k] = pct;
          vals.push(pct);
        }
      });
      if (vals.length !== 5) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
      const { model, setting } = splitModelSetting(c[0]);
      rows.push({ model, score: mean, setting, metrics });
    }
    if (rows.length < 8) throw new Error(`ChemLLMBench expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
