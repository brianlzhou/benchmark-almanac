import { createHash } from 'node:crypto';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

// InfiGUI-G1 Table 3. The authors pool queries. The original UI-Vision board has a different final average.
const keys = ['education', 'browsers', 'development', 'productivity', 'creativity', 'entertainment', 'basic', 'functional', 'spatial'];
const feed = 'https://arxiv.org/html/2508.05731';

function values(row: string[]) {
  if (row.length !== 12 || !row.slice(1).every(x => /^\d+[.]\d+$/.test(x) && Number(x) <= 100))
    throw Error('Invalid InfiGUI-G1 result');
  const v = row.slice(1).map(Number);
  // UI-Vision Table 3 lists 1,772 Basic, 1,772 Functional and 1,935 Spatial queries.
  const accuracy = ((v[6] + v[7]) * 1772 + v[8] * 1935) / 5479;
  if (Math.abs(v[9] - accuracy) > 0.100001) throw Error('Incompatible InfiGUI-G1 average');
  return v;
}
export function readInfi(html: string): LeaderboardRow[] {
  const found = html.match(/<figure\b[^>]*\bid="S3\.T3"[^>]*>[\s\S]*?<\/figure>/g);
  if (found?.length !== 1 || createHash('sha256').update(found[0]).digest('hex') !== 'edd617d70798533543315281106f6566028b2f37fd418aedcda3bcfce5386335')
    throw Error('InfiGUI-G1 Table 3 changed');
  const tables = paperTables(found[0]);
  if (tables.length !== 1) throw Error('Invalid InfiGUI-G1 table');
  const rows = grid(tables[0]);
  if (rows.length !== 23) throw Error('Unexpected InfiGUI-G1 comparison rows');
  return [19, 21].map(i => {
    const model = rows[i][0];
    if (model !== (i === 19 ? 'InfiGUI-G1-3B' : 'InfiGUI-G1-7B') || !rows[i + 1][0].includes('2.1'))
      throw Error('Unexpected InfiGUI-G1 model or exploration setting');
    const main = values(rows[i]), alt = values(rows[i + 1]);
    if (main.slice(0, 10).some((x, j) => x > alt[j])) throw Error('Invalid exploration rate');
    const metrics: Record<string, number> = { scoreSd: main[10], exploration: alt[9], explorationSd: alt[10], meanCandidates: 2.1 };
    keys.forEach((key, j) => {
      metrics[key] = main[j];
      metrics['explore' + key[0].toUpperCase() + key.slice(1)] = alt[j];
    });
    return { model, score: main[9], trials: 5, open: true, license: 'apache-2.0', link: feed + '#S3.T3', metrics };
  });
}
const board: Leaderboard = {
  benchmark: 'ui-vision-element-grounding-infigui-g1',
  static: 'paper',
  url: 'https://arxiv.org/abs/2508.05731',
  feed,
  terms: 'Liu and colleagues published the two model results in Table 3 of InfiGUI-G1.',
  parts: {
    education: {
      name: 'Education',
      group: 'Software category'
    },
    browsers: {
      name: 'Browsers',
      group: 'Software category'
    },
    development: {
      name: 'Development',
      group: 'Software category'
    },
    productivity: {
      name: 'Productivity',
      group: 'Software category'
    },
    creativity: {
      name: 'Creativity',
      group: 'Software category'
    },
    entertainment: {
      name: 'Entertainment',
      group: 'Software category'
    },
    basic: {
      name: 'Basic',
      group: 'Instruction'
    },
    functional: {
      name: 'Functional',
      group: 'Instruction'
    },
    spatial: {
      name: 'Spatial',
      group: 'Instruction'
    }
  },
  stats: {
    scoreSd: {
      name: 'Top-1 standard deviation',
      unit: '%'
    },
    exploration: {
      name: 'Exploration success',
      unit: '%',
      better: 'higher'
    },
    explorationSd: {
      name: 'Exploration standard deviation',
      unit: '%'
    },
    meanCandidates: {
      name: 'Mean number of candidates',
      unit: 'count'
    },
    exploreEducation: {
      name: 'Education exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreBrowsers: {
      name: 'Browsers exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreDevelopment: {
      name: 'Development exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreProductivity: {
      name: 'Productivity exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreCreativity: {
      name: 'Creativity exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreEntertainment: {
      name: 'Entertainment exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreBasic: {
      name: 'Basic exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreFunctional: {
      name: 'Functional exploration success',
      unit: '%',
      better: 'higher'
    },
    exploreSpatial: {
      name: 'Spatial exploration success',
      unit: '%',
      better: 'higher'
    }
  },
  async fetch() {
    return readInfi(await paperHtml(feed));
  },
};
export default board;
