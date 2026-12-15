// FormulaCode: official leaderboard tables on formula-code.github.io/leaderboard.
// Headline score is execution speedup (x, higher is better), matching data/benchmarks.json unit 'speedup'.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://formula-code.github.io/leaderboard';

const board: Leaderboard = {
  benchmark: 'formulacode',
  url: URL,
  feed: URL,
  harnesses: 'system',
  terms: 'Public leaderboard published by the FormulaCode authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  stats: {
    advantage: { name: 'Overall advantage', unit: 'score', better: 'higher' },
    l1_advantage: { name: 'L1 function advantage', unit: 'score', better: 'higher' },
    l2_advantage: { name: 'L2 class advantage', unit: 'score', better: 'higher' },
    l3_advantage: { name: 'L3 module advantage', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const ts = tables(html);
    const globalTbl = ts.find((t) => t[0]?.some((c) => /Speedup/i.test(c.text)));
    if (!globalTbl) throw new Error('FormulaCode: global leaderboard table not found');

    const stratTbl = ts.find((t) => t[0]?.some((c) => /L1/i.test(c.text)));
    const stratByKey = new Map<string, { l1?: number; l2?: number; l3?: number }>();
    if (stratTbl) {
      for (const r of stratTbl.slice(1)) {
        if (r.length < 6) continue;
        const k = `${r[0].text.trim()}||${r[1].text.trim()}`;
        stratByKey.set(k, {
          l1: num(r[3].text),
          l2: num(r[4].text),
          l3: num(r[5].text),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of globalTbl.slice(1)) {
      if (r.length < 5) continue;
      const agent = r[1].text.trim();
      const rawModel = r[2].text.trim();
      const advantage = num(r[3].text);
      const speedup = num(r[4].text);
      if (!rawModel || speedup === undefined) continue;
      const metrics: Record<string, number> = {};
      if (advantage !== undefined) metrics.advantage = advantage;
      const s = stratByKey.get(`${agent}||${rawModel}`);
      if (s?.l1 !== undefined) metrics.l1_advantage = s.l1;
      if (s?.l2 !== undefined) metrics.l2_advantage = s.l2;
      if (s?.l3 !== undefined) metrics.l3_advantage = s.l3;
      rows.push({
        model: guardSnapshot(rawModel),
        ...(agent ? { harness: agent } : {}),
        score: speedup,
        metrics,
      });
    }
    if (!rows.length) throw new Error('FormulaCode: no valid rows');
    return rows;
  },
};

export default board;
