// SAS-Bench Tables 2–4 use the same model names and subject columns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2505.07247';
const subjects = [
  ['physicsShort', 'Physics short answer'],
  ['physicsMultiple', 'Physics multiple choice'],
  ['history', 'History short answer'],
  ['geography', 'Geography short answer'],
  ['biology', 'Biology gap filling'],
  ['chineseGeneral', 'Chinese gap filling'],
  ['chineseShort', 'Chinese short answer'],
  ['mathShort', 'Math short answer'],
  ['mathGeneral', 'Math gap filling'],
  ['politics', 'Politics short answer'],
  ['english', 'English gap filling'],
  ['chemistry', 'Chemistry gap filling'],
];
const measures = [['', 'CCS'], ['ecs', 'ECS'], ['microF1', 'Error cause micro-F1']];
const partKey = (prefix: string, key: string) => prefix ? prefix + key[0].toUpperCase() + key.slice(1) : key;
function pct(s: string): number {
  const n = s.replace(/\s/g, '').replace(/−/g, '-');
  if (!/^-?\d+(?:\.\d+)?$/.test(n)) throw new Error('SAS-Bench invalid percentage ' + s);
  return Number(n);
}

const board: Leaderboard = {
  benchmark: 'sas-bench',
  static: 'paper',
  url: FEED,
  feed: FEED,
  terms: PAPER_TERMS,
  parts: Object.fromEntries(measures.flatMap(([prefix, group]) =>
    subjects.map(([key, name]) => [partKey(prefix, key), { name, group, unit: '%', better: 'higher' as const }]))),
  stats: {
    ecs: { name: 'Errors consistency score', unit: '%', better: 'higher', note: 'Consistency between model and human error annotations.' },
    microF1: { name: 'Error cause micro-F1', unit: '%', better: 'higher', note: 'Published average for error cause prediction in Table 4.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const captions = [...html.matchAll(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/gi)]
      .map((m) => m[1].replace(/<[^>]+>/g, '').trim());
    for (const pattern of [/^Table 2:\s*CCS score/, /^Table 3:\s*ECS score/, /^Table 4:\s*Micro-F1 scores/]) {
      if (!captions.some((s) => pattern.test(s))) throw new Error('SAS-Bench table captions changed');
    }
    const tables = flatPaperTables(html).map(grid).filter((t) => t[0]?.[0] === 'Models' && t[0]?.at(-1) === 'Avg.');
    if (tables.length !== 3 || tables.some((t) => t[0].length !== 14 || t[0].join('|') !== tables[0][0].join('|'))) {
      throw new Error('SAS-Bench subject columns changed');
    }
    const rows = new Map<string, LeaderboardRow>();
    for (const [i, t] of tables.entries()) {
      const prefix = measures[i][0];
      const seen = new Set<string>();
      for (const r of t.slice(1)) {
        const model = r[0];
        if (!model || /LLMs$/.test(model)) continue;
        if (seen.has(model) || r.length !== 14) throw new Error('Invalid SAS-Bench row ' + model);
        seen.add(model);
        if (!i) rows.set(model, { model, score: pct(r[13]), metrics: {} });
        const row = rows.get(model);
        if (!row?.metrics) throw new Error('SAS-Bench model mismatch: ' + model);
        if (prefix) row.metrics[prefix] = pct(r[13]);
        for (const [j, [key]] of subjects.entries()) row.metrics[partKey(prefix, key)] = pct(r[j + 1]);
      }
      if (seen.size !== rows.size) throw new Error('SAS-Bench model list changed');
    }
    return checked([...rows.values()], 10);
  },
};
export default board;
