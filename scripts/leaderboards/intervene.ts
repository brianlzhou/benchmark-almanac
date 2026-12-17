// INTERVENE publishes separate scores for understanding and image editing.
// Only the authors' Track 1 Exact column supplies the leaderboard.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';

const feed = 'https://arxiv.org/html/2612.23933v1';
const digest = '53f6ebf4cd2fbfb3575401fb7d2c5ff0ad514d7821c0192e42702c94e15cae2e';

function percent(cell: string): number {
  if (!/^\d+\.\d$/.test(cell) || Number(cell) > 100) throw new Error('Invalid INTERVENE percentage: ' + cell);
  return Number(cell);
}

function bounds(cell: string, score: number): [number, number] {
  const match = cell.match(/^(\d+\.\d) \[(\d+\.\d), (\d+\.\d)\]$/);
  if (!match || percent(match[1]) !== score || percent(match[2]) > score || percent(match[3]) < score) {
    throw new Error('INTERVENE Table 18 disagrees with Table 2');
  }
  return [Number(match[2]), Number(match[3])];
}

export function parseIntervene(article: string): LeaderboardRow[] {
  const results = exactPaperGrid(article, 'S4.T2');
  const settings = exactPaperGrid(article, 'A7.T9');
  const intervals = exactPaperGrid(article, 'A11.T18');
  // Table 2 starts with two headers and Random. Table 18 continues with Track 2.
  if (results.length !== 16 || results.some(r => r.length !== 16) ||
      results[0].join('|') !== '|||U1 Recognition|U1 Recognition|U1 Recognition|U1 Recognition|U2 Attribution|U2 Attribution|U2 Attribution|U3 Planning|U3 Planning|U3 Planning|U3 Planning|Track 1|Track 1' ||
      results[1].join('|') !== 'Model|Tokens|Cost ($)|None|Group|Exact|F1|Change|Exact|F1|Prec.|Rec.|Exact|F1|Exact|F1' ||
      results[2][0] !== 'Random' ||
      settings.length !== 14 || settings.some(r => r.length !== 5) ||
      settings[0].join('|') !== 'Model|Access|Reasoning|T / top- p / top- k|Max tokens' ||
      intervals.length !== 24 || intervals.some(r => r.length !== 3) ||
      intervals[0].join('|') !== 'Model|Track 1 Exact|Track 1 F1' ||
      intervals[14].join('|') !== 'Editor|Track 2 Edit|Track 2 Success') {
    throw new Error('INTERVENE table layout changed');
  }
  const rows = results.slice(3).map((cells, index): LeaderboardRow => {
    const model = cells[0].replace(/\s*\[\s*\d+\s*\]$/, '');
    const [name, access, reasoning, sampling, limit] = settings[1 + index];
    const [system, exactCI, f1CI] = intervals[1 + index];
    if (name !== model || system !== model || model === 'Random' || limit !== '32k' ||
        !['high effort', 'high', 'on'].includes(reasoning) ||
        !/^(?:default|\d+\.\d+ \/ \d+\.\d+ \/ (?:\d+|–))$/.test(sampling)) {
      throw new Error('INTERVENE mismatched model or settings for ' + model);
    }
    if (!/^[1-9]\d{0,2}(?:,\d{3})*$/.test(cells[1]) ||
        !(access === 'local' && cells[2] === '–' || access === 'API' && /^\d+\.\d{2}$/.test(cells[2]))) {
      throw new Error('INTERVENE invalid token count or cost for ' + model);
    }
    const [u1None, u1Group, u1Exact, u1F1, u2Change, u2Exact, u2F1, u3Precision, u3Recall,
      u3Exact, u3F1, score, track1F1] = cells.slice(3).map(percent);
    const [low, high] = bounds(exactCI, score);
    const [track1F1Low, track1F1High] = bounds(f1CI, track1F1);
    const route = access === 'local' ? 'local vLLM' : 'API';
    const mode = reasoning === 'high effort' ? reasoning : 'template reasoning ' + reasoning;
    const params = sampling === 'default' ? 'default sampling' : 'T / top-p / top-k ' + sampling;
    return {
      model, score, low, high,
      setting: [route, mode, params, limit + ' output cap'].join(' · '),
      tokens: Number(cells[1].replaceAll(',', '')),
      // Table 2 gives the API bill for the full run. A dash means local execution.
      ...(access === 'API' ? { cost: Number(cells[2]) } : {}),
      metrics: { track1F1, u1Exact, u1F1, u2Exact, u2F1, u3Exact, u3F1, u1None, u1Group,
        u2Change, u3Precision, u3Recall, track1F1Low, track1F1High },
    };
  });
  return checked(rows, 13);
}

const board: Leaderboard = {
  benchmark: 'intervene',
  static: 'paper',
  url: feed + '#S4.T2',
  feed,
  terms: 'Tran, Elgendy and Mall publish the INTERVENE results and settings in Tables 2, 9 and 18 of arXiv:2612.23933v1 (CC BY 4.0).',
  headline: 'Track 1 Exact gives equal weight to recognition, attribution and planning across 3,097 questions. The authors report visualization separately in Track 2.',
  costPer: 'run',
  parts: {
    u1Exact: { name: 'U1 Recognition (Exact)', group: 'Task', unit: '%' },
    u2Exact: { name: 'U2 Attribution (Exact)', group: 'Task', unit: '%' },
    u3Exact: { name: 'U3 Planning (Exact)', group: 'Task', unit: '%' },
    u1F1: { name: 'U1 Recognition (F1)', group: 'Task F1', unit: '%' },
    u2F1: { name: 'U2 Attribution (F1)', group: 'Task F1', unit: '%' },
    u3F1: { name: 'U3 Planning (F1)', group: 'Task F1', unit: '%' },
    u1None: { name: 'U1 None (Exact)', group: 'Recognition', unit: '%', note: 'Questions where the project did not pursue the stated goal.' },
  },
  stats: {
    track1F1: { name: 'Track 1 F1', unit: '%', better: 'higher', note: 'The three tasks receive equal weight.' },
    u1Group: { name: 'U1 Group', unit: '%', better: 'higher', note: 'Share of samples with a None question where all recognition answers match the key.' },
    u2Change: { name: 'U2 Change F1', unit: '%', better: 'higher', note: 'Micro F1 for changed versus unchanged boxes across all attribution questions.' },
    u3Precision: { name: 'U3 Planning precision', unit: '%', better: 'higher', note: 'Mean precision for required boxes over questions with defined precision.' },
    u3Recall: { name: 'U3 Planning recall', unit: '%', better: 'higher', note: 'Mean recall for required boxes over questions with defined recall.' },
    tokens: { name: 'Mean output tokens per question', unit: 'tokens' },
    cost: { name: 'Total API cost', unit: 'usd', better: 'lower', note: 'Cost for the full Track 1 run. The authors give no API cost for local models.' },
  },
  async fetch() {
    return parseIntervene(await checkedArticle(feed, digest));
  },
};
export default board;
