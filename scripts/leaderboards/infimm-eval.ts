// InfiMM-Eval: open-ended complex visual reasoning benchmark across deductive, abductive, and analogical tasks.
// Reads the static HTML leaderboard table on infimm.github.io/InfiMM-Eval and skips the trailing Vue template row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://infimm.github.io/InfiMM-Eval';

const board: Leaderboard = {
  benchmark: 'infimm-eval',
  url: PAGE,
  feed: `${PAGE} (static HTML leaderboard table)`,
  terms: 'Public GitHub Pages leaderboard published by the InfiMM team. Robots.txt returns 404 and the site states no separate reuse restriction.',
  aliases: {
    'InstructBLIP (FLAN-T5-XXL)': 'instructblip-flan-t5-xxl',
  },
  parts: {
    deductive: { name: 'Deductive', group: 'Reasoning Category', unit: '%', better: 'higher' },
    abductive: { name: 'Abductive', group: 'Reasoning Category', unit: '%', better: 'higher' },
    analogical: { name: 'Analogical', group: 'Reasoning Category', unit: '%', better: 'higher' },
    moderate: { name: 'Moderate', group: 'Reasoning Complexity', unit: '%', better: 'higher' },
    high: { name: 'High', group: 'Reasoning Complexity', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find((rows) => rows[0]?.some((c) => /Reasoning Category/i.test(c.text)));
    if (!t) throw new Error('InfiMM-Eval leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 9) continue;
      const mllm = r[0]?.text.trim();
      const llm = r[1]?.text.trim();
      const overall = num(r[8]?.text);
      if (!mllm || mllm.includes('{{') || overall === undefined) continue;
      // Disambiguate InstructBLIP using its LLM backbone column when present.
      const rawName = /^InstructBLIP$/i.test(mllm) && llm ? `${mllm} (${llm})` : mllm;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['deductive', 3],
        ['abductive', 4],
        ['analogical', 5],
        ['moderate', 6],
        ['high', 7],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: guardSnapshot(rawName),
        score: overall,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`InfiMM-Eval expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
