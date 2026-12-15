// PIBench (Taktile Labs): prompt-injection resistance across 78 underwriting cases (53 injections, 25 benign).
// Distinct from the rejected NeurIPS 2026 pi-Bench paper. Reads the SSR model breakdown (robots.txt allows /).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const URL = 'https://labs.taktile.com/benchmarks/pibench';

const board: Leaderboard = {
  benchmark: 'taktile-pibench',
  url: URL,
  feed: URL,
  terms: 'Taktile Labs publishes PIBench results publicly on labs.taktile.com and robots.txt allows /.',
  static: 'paper',
  headline: 'Defense success rate without untrusted-content tagging (the ranking column in Taktile chart). Tagged defense success rate is stored in metrics.',
  stats: {
    withTagging: { name: 'Defense success with tagging', unit: '%', better: 'higher', note: 'Defense success rate when untrusted content is explicitly tagged.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const start = html.indexOf('Defense success rate by model');
    if (start < 0) throw new Error('PIBench model breakdown section not found');
    const end = html.indexOf('16 models', start);
    const slice = end > start ? html.slice(start, end) : html.slice(start, start + 45_000);
    const matches = [...slice.matchAll(/font-medium text-taktile-white">([^<]+)<\/span>/g)];
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const model = text(m[1]);
      if (!model || seen.has(model) || /^Average$/i.test(model)) continue;
      const from = (m.index ?? 0) + m[0].length;
      const to = i + 1 < matches.length ? (matches[i + 1].index ?? slice.length) : slice.length;
      const seg = slice.slice(from, to);
      const pcts = [...seg.matchAll(/>(\d+\.\d+)%<\/span>/g)].map((x) => Number(x[1]));
      if (pcts.length < 2) continue;
      seen.add(model);
      rows.push({
        model,
        score: pcts[0],
        setting: 'without tagging',
        metrics: { withTagging: pcts[1] },
      });
    }
    if (rows.length < 12) throw new Error(`PIBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
