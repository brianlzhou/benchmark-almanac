// PIE: Learning Performance-Improving Code Edits (ICLR 2024).
// Reads the official leaderboard HTML table from https://pie4perf.com/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://pie4perf.com/';

function splitModelSetting(raw: string): { model: string; setting?: string } {
  if (/Human/i.test(raw)) return { model: raw };
  const m = raw.match(/^(?:Fine-Tuned\s+)?(GPT\s*3\.5|GPT\s*4|CodeLlama\s*13B)\s+(.*)$/i);
  if (!m) return { model: raw };
  const prefix = /^Fine-Tuned/i.test(raw) ? 'Fine-tuned, ' : '';
  const name = m[1].replace(/^GPT3\.5$/i, 'GPT-3.5').replace(/^GPT4$/i, 'GPT-4').replace(/^Gpt3\.5$/i, 'GPT-3.5');
  return { model: name, setting: `${prefix}${m[2].replace(/^w\//i, 'with ').replace(/^With\s+/i, '')}` };
}

const board: Leaderboard = {
  benchmark: 'pie-code-optimization',
  url: FEED,
  feed: FEED,
  terms: 'The PIE authors publish the public leaderboard at https://pie4perf.com/.',
  notModels: /\bHumans?\b/i,
  headline: 'Aggregate runtime speedup (x) across C++ competitive programming optimization tasks.',
  stats: {
    percentOptimized: { name: 'Programs optimized', unit: '%', better: 'higher', note: 'Share of programs sped up by at least 10% while passing tests.' },
    percentCorrect: { name: 'Correct programs', unit: '%', better: 'higher', note: 'Share of generated programs passing all test cases.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const tbl = html.match(/<table[\s\S]*?<\/table>/i)?.[0];
    if (!tbl) throw new Error('PIE leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    for (const tr of tbl.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1]));
      if (cells.length < 4 || /Model\s*\+/i.test(cells[0])) continue;
      const opt = num(cells[1]);
      const speedup = num(cells[2]);
      const corr = num(cells[3]);
      if (speedup === undefined) continue;
      const { model, setting } = splitModelSetting(cells[0].trim());
      const metrics: Record<string, number> = {};
      if (opt !== undefined) metrics.percentOptimized = opt;
      if (corr !== undefined) metrics.percentCorrect = corr;
      rows.push({ model, score: speedup, setting, metrics });
    }
    if (rows.length < 8) throw new Error(`PIE expected at least 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
