// CodeApex (APEXLAB, SJTU): bilingual programming benchmark.
// Reads the live Code Generation leaderboard table from the official GitHub README and computes the plain mean
// of Chinese and English AC Rate (scaled from 0..1 to 0..100%), keeping per-language AC Rate, AC@1, and
// compilability in parts and stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardSnapshot, mean, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://github.com/APEXLAB/CodeApex#leaderboard';
const FEED = 'https://raw.githubusercontent.com/APEXLAB/CodeApex/main/README.md';

const pct = (s: string | undefined): number | undefined => {
  const v = num(s);
  return v === undefined ? undefined : round(v * 100, 2);
};

const board: Leaderboard = {
  benchmark: 'codeapex',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub repository README published by APEXLAB at SJTU.',
  headline: 'CodeApex publishes Programming Comprehension and Code Generation separately with no combined score, so the headline is the plain mean of Chinese and English AC Rate (%) on the C++ Code Generation leaderboard.',
  parts: {
    zhAcRate: { name: 'Chinese AC Rate', group: 'Language', unit: '%', better: 'higher' },
    enAcRate: { name: 'English AC Rate', group: 'Language', unit: '%', better: 'higher' },
  },
  stats: {
    zhCompilable: { name: 'Chinese Compilable', unit: '%', better: 'higher' },
    zhAcAt1: { name: 'Chinese AC@1', unit: '%', better: 'higher' },
    zhAcAll: { name: 'Chinese AC@all', unit: '%', better: 'higher' },
    enCompilable: { name: 'English Compilable', unit: '%', better: 'higher' },
    enAcAt1: { name: 'English AC@1', unit: '%', better: 'higher' },
    enAcAll: { name: 'English AC@all', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = markdownTables(md);
    const gen = tables.find((t) => t[1]?.some((c) => /Compilable/i.test(c)) && t[1]?.some((c) => /AC Rate/i.test(c)));
    if (!gen) throw new Error('CodeApex Code Generation table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of gen.slice(2)) {
      const model = r[0]?.trim();
      const zhAcRate = pct(r[4]);
      const enAcRate = pct(r[8]);
      if (!model || zhAcRate === undefined || enAcRate === undefined) continue;
      const score = mean([zhAcRate, enAcRate]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = { zhAcRate, enAcRate };
      const fields: [string, number | undefined][] = [
        ['zhCompilable', pct(r[1])],
        ['zhAcAt1', pct(r[2])],
        ['zhAcAll', pct(r[3])],
        ['enCompilable', pct(r[5])],
        ['enAcAt1', pct(r[6])],
        ['enAcAll', pct(r[7])],
      ];
      for (const [k, v] of fields) if (v !== undefined) metrics[k] = v;
      rows.push({
        model: guardSnapshot(model),
        score: round(score, 2),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`CodeApex expected >= 8 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
