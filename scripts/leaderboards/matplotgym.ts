// matplotgym (arXiv:2612.08586, Tuva AI): 668 sandboxed scientific-figure reproduction tasks from
// 265 published papers across 11 fields, scored 0 to 100 by six weighted deterministic checks (no LLM judge).
// Table 5 reports mean score (+- SE), field-balanced mean, tasks solved (>= 95 on all 3 attempts) and
// USD cost per task at 3 attempts. Table 7 reports mean score by scientific field.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS, numberCell } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2612.08586';

function getFigTable(html: string, id: string): string[][] {
  const parts = html.split(`id="${id}"`);
  if (parts.length !== 2) throw new Error(`matplotgym figure ${id} not found`);
  const ts = paperTables(parts[1].split('</figure>')[0]);
  if (!ts.length) throw new Error(`matplotgym table missing in ${id}`);
  return grid(ts[0]);
}

const FIELDS: [string, string, number][] = [
  ['Physics', 'physics', 203],
  ['ML & systems', 'mlSystems', 203],
  ['Biology', 'biology', 80],
  ['Ecology & evolution', 'ecologyEvolution', 40],
  ['Materials science', 'materialsScience', 37],
  ['Neuroscience', 'neuroscience', 30],
  ['Earth & climate', 'earthClimate', 23],
  ['Astrophysics', 'astrophysics', 21],
  ['Chemistry', 'chemistry', 15],
  ['Clinical informatics', 'clinicalInformatics', 8],
  ['Medical imaging', 'medicalImaging', 8],
];

const SHORT_TO_FULL: Record<string, string> = {
  Astra: 'GPT-6 Astra',
  'Opus 5': 'Claude Opus 5',
  'Sonnet 5': 'Claude Sonnet 5',
  'GPT-5.5': 'GPT-5.5',
  'GPT-5.1': 'GPT-5.1',
  'oss-120b': 'gpt-oss-120b',
  'Qwen3.8': 'Qwen3.8-27B',
  'Gemma 4': 'Gemma 4 31B',
  'Haiku 4.5': 'Claude Haiku 4.5',
};

const board: Leaderboard = {
  benchmark: 'matplotgym',
  url: `${FEED}#S8.T5`,
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  parts: Object.fromEntries(
    FIELDS.map(([label, key, n]) => [key, { name: label, unit: 'score', better: 'higher', group: 'Field', note: `${n} tasks.` }]),
  ),
  stats: {
    stderr: { name: 'Standard error', unit: 'score' },
    balancedMean: { name: 'Field-balanced mean', unit: 'score', better: 'higher' },
    solved: { name: 'Tasks solved (3/3 >= 95)', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const t5 = getFigTable(html, 'S8.T5');
    if (t5.length !== 10 || t5[0][0] !== 'Model' || t5[0][2] !== 'Bal.' || t5[0][3] !== 'Solved' || t5[0][4] !== 'Cost') {
      throw new Error(`matplotgym Table 5 shape changed: rows=${t5.length}, hdr=${t5[0]?.join('|')}`);
    }

    const byModel = new Map<string, LeaderboardRow>();
    const rows: LeaderboardRow[] = [];
    for (const r of t5.slice(1)) {
      const model = r[0].trim();
      const m = r[1].replace(/\s+/g, '').match(/^(\d+(?:\.\d+)?)(?:\\pm|±)(\d+(?:\.\d+)?)$/);
      if (!m) throw new Error(`matplotgym bad mean+-SE for ${model}: ${r[1]}`);
      const row: LeaderboardRow = {
        model,
        trials: 3,
        score: Number(m[1]),
        cost: numberCell(r[4]),
        metrics: {
          stderr: Number(m[2]),
          balancedMean: numberCell(r[2]),
          solved: numberCell(r[3]),
        },
      };
      byModel.set(model, row);
      rows.push(row);
    }

    const t7 = getFigTable(html, 'S8.T7');
    if (t7.length !== 12 || t7[0].length !== 12) throw new Error(`matplotgym Table 7 shape changed: ${t7.length}x${t7[0]?.length}`);
    const cols = t7[0].slice(3).map((c) => {
      const full = SHORT_TO_FULL[c.trim()];
      if (!full || !byModel.has(full)) throw new Error(`matplotgym Table 7 unexpected model column: ${c}`);
      return full;
    });
    for (let i = 0; i < FIELDS.length; i++) {
      const [label, key, n] = FIELDS[i];
      const r = t7[i + 1];
      if (r[0].trim() !== label || Number(r[1].trim()) !== n) {
        throw new Error(`matplotgym Table 7 row mismatch: ${r[0]} (${r[1]}) vs ${label} (${n})`);
      }
      for (let c = 0; c < cols.length; c++) {
        byModel.get(cols[c])!.metrics![key] = numberCell(r[3 + c]);
      }
    }
    return checked(rows, 9);
  },
};

export default board;
