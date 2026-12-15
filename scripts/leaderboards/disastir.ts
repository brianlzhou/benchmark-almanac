import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.97.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.15856';

function parseParamsBillions(raw: string): number | undefined {
  const m = raw.match(/^(\d+(?:\.\d+)?)([BM])$/i);
  if (!m) return undefined;
  const v = Number(m[1]);
  return m[2].toUpperCase() === 'B' ? v : round(v / 1000, 4);
}

export default {
  benchmark: 'disastir',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DisastIR (EMNLP 2025 Findings, 2025.findings-emnlp.97, Tables 3 and 4), licensed under CC BY 4.0.',
  parts: {
    qa: { name: 'QA', group: 'Search Task', unit: 'score', better: 'higher' },
    qadoc: { name: 'QAdoc', group: 'Search Task', unit: 'score', better: 'higher' },
    twitter: { name: 'Twitter (TW)', group: 'Search Task', unit: 'score', better: 'higher' },
    fc: { name: 'Fact-Checking (FC)', group: 'Search Task', unit: 'score', better: 'higher' },
    nli: { name: 'NLI', group: 'Search Task', unit: 'score', better: 'higher' },
    sts: { name: 'STS', group: 'Search Task', unit: 'score', better: 'higher' },
    bio: { name: 'Biological (Bio)', group: 'Event Type', unit: 'score', better: 'higher' },
    chem: { name: 'Chemical (Chem)', group: 'Event Type', unit: 'score', better: 'higher' },
    env: { name: 'Environmental (Env)', group: 'Event Type', unit: 'score', better: 'higher' },
    extra: { name: 'Extraterrestrial (Extra)', group: 'Event Type', unit: 'score', better: 'higher' },
    geo: { name: 'Geophysical (Geo)', group: 'Event Type', unit: 'score', better: 'higher' },
    mh: { name: 'Meteorological and Hydrological (MH)', group: 'Event Type', unit: 'score', better: 'higher' },
    soc: { name: 'Societal (Soc)', group: 'Event Type', unit: 'score', better: 'higher' },
    tech: { name: 'Technological (Tech)', group: 'Event Type', unit: 'score', better: 'higher' },
  },
  stats: {
    ann_avg: { name: 'ANN Search NDCG@10', unit: 'score', better: 'higher' },
    ann_drop: { name: 'Exact-to-ANN Drop', unit: '%', better: 'lower' },
  },
  headline:
    'Overall NDCG@10 (0 to 100 scale) under exact search across all 48 disaster retrieval tasks (Ex. Avg in Table 3 of the DisastIR paper, EMNLP 2025 Findings), with per-task breakdowns from Table 3 and per-event-type means from Table 4. Higher is better.',
  aliases: {
    'Linq-Embed-Mistral': 'linq-embed-mistral',
    'NV-Embed-v2': 'nv-embed-v2',
    'NV-Embed-v1': 'nv-embed-v1',
    'gte-Qwen2-1.5B-instruct': 'gte-qwen2-1-5b-instruct',
    'gte-Qwen2-7B-instruct': 'gte-qwen2-7b-instruct',
    'e5-mistral-7b-instruct': 'e5-mistral-7b-instruct',
    'e5-small-v2': 'e5-small-v2',
    'e5-base-v2': 'e5-base-v2',
    'e5-large-v2': 'e5-large-v2',
    'bge-base-en-v1.5': 'bge-base-en-v1-5',
    'bge-large-en-v1.5': 'bge-large-en-v1-5',
    'snowflake-arctic-embed-l-v2.0': 'snowflake-arctic-embed-l-v2-0',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec3 = sliceBetween(text, /Model\s+Param\s+Size\s+Exact/i, /Table 3:/i, 8000);
    const sec4 = sliceBetween(text, /Model\s+Bio\s+Chem\s+Env\s+Extra\s+Geo\s+MH\s+Soc\s+Tech/i, /Table 4:/i, 6000);

    const eventByModel = new Map<string, number[]>();
    for (const r of parsePdfRows(sec4, { minNums: 8, maxNums: 8 })) {
      eventByModel.set(r.label.toLowerCase(), r.nums);
    }

    const rowRe =
      /^\s*([A-Za-z0-9._-]+)\s+(\d+(?:\.\d+)?[BM])\s+(Small|Medium|Large|XL)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec3.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const model = guardSnapshot(m[1]);
      const params = parseParamsBillions(m[2]);
      const [qa, qadoc, twitter, fc, nli, sts, exAvg, annAvg, annDrop] = m.slice(4).map(Number);
      const metrics: Record<string, number> = {
        qa,
        qadoc,
        twitter,
        fc,
        nli,
        sts,
        ann_avg: annAvg,
        ann_drop: annDrop,
      };
      const ev = eventByModel.get(m[1].toLowerCase());
      if (ev) {
        const [bio, chem, env, extra, geo, mh, soc, tech] = ev;
        Object.assign(metrics, { bio, chem, env, extra, geo, mh, soc, tech });
      }
      rows.push({ model, score: exAvg, ...(params !== undefined ? { params } : {}), metrics });
    }
    if (rows.length !== 30) throw new Error(`disastir: expected 30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
