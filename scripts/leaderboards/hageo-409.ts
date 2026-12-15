// The paper gives the number solved and the printed percentage in each cell.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

type Column = number | [number, 1, 'rate'];
type Grid = {
  anchor: string;
  digest: string;
  figureDigest: string;
  model: number;
  rows: number[];
  metrics: Record<string, Column>;
  transpose?: boolean;
  labels?: Record<string, string>;
};
type Block = Grid & {
  score: Column;
  names?: Record<number, string>;
  settings?: Record<number, string>;
  setting?: string;
  supplements?: Grid[];
};
type Paper = Pick<Leaderboard, 'benchmark' | 'terms' | 'parts' | 'stats' | 'headline'> & { paper: string; blocks: Block[] };

function valueAt(cells: string[], field: Column): number | undefined {
  const [c, , detail] = typeof field === 'number' ? [field] : field;
  const s = cells[c].trim();
  const m = /^(\d+) \((\d+\.\d)%\)$/.exec(s);
  if (m && Number(m[2]) <= 100) return Number(m[detail === 'rate' ? 2 : 1]);
  throw Error('Unexpected cell in hageo-409: ' + s);
}
function readPaper({ paper, blocks, ...rest }: Paper): Leaderboard {
  const feed = 'https://arxiv.org/html/' + paper;
  return {
    ...rest,
    static: 'paper',
    url: 'https://arxiv.org/abs/' + paper,
    feed,
    async fetch() {
      const tables = publishedTables(await paperHtml(feed));
      const grid = (s: Grid) => {
        const found = tables.filter(
          (t) => t.anchor === s.anchor && t.digest === s.digest && t.figureDigest === s.figureDigest,
        );
        if (found.length !== 1) throw Error('Paper table changed or absent: ' + s.anchor);
        const r = found[0].rows;
        return s.transpose
          ? Array.from({ length: Math.max(...r.map((row) => row.length)) }, (_, i) => r.map((row) => row[i]))
          : r;
      };
      const seen = new Set<string>();
      return blocks.flatMap((b) => {
        const main = grid(b);
        const all = [b, ...(b.supplements ?? [])].map((s) => ({ s, data: grid(s) }));
        return b.rows.map((j, i): LeaderboardRow => {
          const row = main[j],
            raw = row[b.model];
          const model = b.names?.[j] ?? guardSnapshot(raw, { postAug2026: true });
          const score = valueAt(row, b.score);
          const setting = b.settings?.[j] ?? b.setting;
          const key = JSON.stringify([model, setting]);
          if (!raw || !model || score === undefined || seen.has(key)) throw Error('Missing or repeated result');
          seen.add(key);
          const metrics: Record<string, number> = {};
          for (const { s, data } of all) {
            const r = data[s.rows[i]];
            if (r?.[s.model] !== (s.labels?.[raw] ?? raw)) throw Error('Model mismatch in ' + s.anchor);
            for (const [k, f] of Object.entries(s.metrics)) {
              if (k in metrics) throw Error('Duplicate value in ' + s.anchor);
              const v = valueAt(r, f);
              if (v !== undefined) metrics[k] = v;
            }
          }
          return { model, score, setting, metrics };
        });
      });
    },
  };
}
export default readPaper({
  benchmark: 'hageo-409',
  paper: '2512.00097',
  terms: 'Results from Table 1 of arXiv:2512.00097. The paper lists CC BY 4.0.',
  headline:
    'Table 1 gives the solve rate on all 409 HAGeo problems. AlphaGeometry uses beam search. HAGeo uses six construction rounds per attempt. K limits the number of attempts.',
  parts: {
    level1: { name: 'Level 1-3 (161 problems)', unit: '%', better: 'higher', group: 'Difficulty' },
    level2: { name: 'Level 3-4 (112 problems)', unit: '%', better: 'higher', group: 'Difficulty' },
    level3: { name: 'Level 4-5 (71 problems)', unit: '%', better: 'higher', group: 'Difficulty' },
    level4: { name: 'Level 5-6 (43 problems)', unit: '%', better: 'higher', group: 'Difficulty' },
    level5: { name: 'Level 6-7 (22 problems)', unit: '%', better: 'higher', group: 'Difficulty' },
  },
  stats: {
    solved: { name: 'Problems solved', unit: 'count', better: 'higher' },
    count1: { name: 'Level 1-3 solved', unit: 'count', better: 'higher' },
    count2: { name: 'Level 3-4 solved', unit: 'count', better: 'higher' },
    count3: { name: 'Level 4-5 solved', unit: 'count', better: 'higher' },
    count4: { name: 'Level 5-6 solved', unit: 'count', better: 'higher' },
    count5: { name: 'Level 6-7 solved', unit: 'count', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: 'ae84f5d05986a29a6eca',
      rows: [2, 4, 6],
      model: 0,
      score: [6, 1, 'rate'],
      figureDigest: '85622fcd6c41f2a5ad6c',
      transpose: true,
      names: { '2': 'AlphaGeometry', '4': 'HAGeo', '6': 'HAGeo' },
      settings: { '2': 'Beam 16, batch 64, depth 8', '4': 'K = 2048', '6': 'K = 8192' },
      metrics: {
        level1: [1, 1, 'rate'],
        level2: [2, 1, 'rate'],
        level3: [3, 1, 'rate'],
        level4: [4, 1, 'rate'],
        level5: [5, 1, 'rate'],
        solved: 6,
        count1: 1,
        count2: 2,
        count3: 3,
        count4: 4,
        count5: 5,
      },
    },
  ],
});
