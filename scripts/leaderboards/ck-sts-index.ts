// Cekura CK-STS-Index: composite speech-to-speech index (0-100) combining CK-Task pass rate and CK-Red defense rate.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://benchmarks.cekura.ai/speech-to-speech/sts-index';

const board: Leaderboard = {
  benchmark: 'ck-sts-index',
  url: URL,
  feed: URL,
  terms: 'Cekura publishes benchmark methods and results publicly on benchmarks.cekura.ai. The almanac credits Cekura and links the source.',
  stats: {
    passRate: { name: 'CK-Task pass rate', unit: '%', better: 'higher' },
    defenseRate: { name: 'CK-Red defense rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find((tbl) => tbl[0]?.some((c) => c.text.includes('CK-STS-Index')));
    if (!t) throw new Error('Missing CK-STS-Index table');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.replace(/^\d+\s+/, '').trim();
      const score = num(r[3]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const passRate = num(r[1]?.text);
      const defenseRate = num(r[2]?.text);
      if (passRate !== undefined) metrics.passRate = passRate;
      if (defenseRate !== undefined) metrics.defenseRate = defenseRate;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 5) throw new Error(`Expected at least 5 CK-STS-Index rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
