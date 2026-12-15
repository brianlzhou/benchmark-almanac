// CMPhysBench evaluates graduate-level condensed matter physics calculations using the SEED partial-credit score.
// Table 5 reports normalized overall SEED scores and six domain scores for 18 language models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2508.18124';

const board: Leaderboard = {
  benchmark: 'cmphysbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2508.18124',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2508.18124 with robots.txt allowing HTML access.',
  parts: {
    mag: { name: 'Magnetism', unit: '%', better: 'higher' },
    sc: { name: 'Superconductivity', unit: '%', better: 'higher' },
    scs: { name: 'Strongly Correlated Systems', unit: '%', better: 'higher' },
    semi: { name: 'Semiconductors', unit: '%', better: 'higher' },
    theory: { name: 'Theoretical Foundations', unit: '%', better: 'higher' },
    others: { name: 'Others', unit: '%', better: 'higher' },
  },
  stats: {
    decodingTemperature: { name: 'Decoding temperature', note: 'Table 3 gives this dimensionless generation parameter for local checkpoints. A dash indicates defaults.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'All' && g[0]?.[2] === 'Mag' && g[0]?.[7] === 'Others');
    if (!t) throw new Error('CMPhysBench Table 5 not found');

    const setup = ts.find(g => g[0]?.join('|') === 'Model|Param|Src|URL');
    if (!setup) throw new Error('CMPhysBench Table 3 not found');
    const temperatures = new Map<string, number>();
    for (const [name, param] of setup.slice(1)) {
      if (param === '-') continue;
      const value = /^temperature = (\d+(?:\.\d+)?)$/.exec(param);
      if (!value) throw new Error('Unexpected CMPhysBench parameter for ' + name);
      temperatures.set(name, Number(value[1]));
    }
    const rows: LeaderboardRow[] = [];
    const keys = ['mag', 'sc', 'scs', 'semi', 'theory', 'others'];
    for (const r of t.slice(1)) {
      const model = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => {
        const v = num(r[i + 2]);
        if (v !== undefined) metrics[k] = v;
      });
      const temperature = temperatures.get(model);
      if (temperature !== undefined) metrics.decodingTemperature = temperature;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 18);
  },
};

export default board;
