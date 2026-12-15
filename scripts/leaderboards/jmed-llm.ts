// JMED-LLM (NAIST Social Computing Lab): Japanese medical NLP benchmark across eight clinical tasks.
// Reads the official leaderboard Markdown table from sociocom/JMED-LLM README.md. Each cell reports
// "outer(inner)" where inner is accuracy for QA/classification/STS and exact-match F1 for NER (0..1),
// scaled to 0..100% to match the catalog's accuracy/F1 percentage unit. Outer (Cohen's kappa / partial-match F1)
// average is preserved in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://github.com/sociocom/JMED-LLM#leaderboard';
const FEED = 'https://raw.githubusercontent.com/sociocom/JMED-LLM/main/README.md';

function parseCellPair(s: string | undefined): { outer?: number; inner?: number } {
  const m = s?.trim().match(/^(-?\d+(?:\.\d+)?)\s*\(\s*(-?\d+(?:\.\d+)?)\s*\)$/);
  if (!m) return {};
  return { outer: Number(m[1]), inner: Number(m[2]) };
}

const TASKS: [string, number][] = [
  ['jmmluMed', 1],
  ['mrnerDisease', 2],
  ['mrnerMedicine', 3],
  ['nrner', 4],
  ['crade', 5],
  ['rrtnm', 6],
  ['smdis', 7],
  ['jcsts', 8],
];

const board: Leaderboard = {
  benchmark: 'jmed-llm',
  url: PAGE,
  feed: FEED,
  terms: 'Public GitHub repository README published by NAIST Social Computing Lab under CC BY 4.0.',
  aliases: {
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
    'Qwen/Qwen2-7B-Instruc': 'qwen2-7b-instruct',
  },
  parts: {
    jmmluMed: { name: 'JMMLU-Med Accuracy', unit: '%', better: 'higher' },
    mrnerDisease: { name: 'MRNER-disease Exact F1', unit: '%', better: 'higher' },
    mrnerMedicine: { name: 'MRNER-medicine Exact F1', unit: '%', better: 'higher' },
    nrner: { name: 'NRNER Exact F1', unit: '%', better: 'higher' },
    crade: { name: 'CRADE Accuracy', unit: '%', better: 'higher' },
    rrtnm: { name: 'RRTNM Accuracy', unit: '%', better: 'higher' },
    smdis: { name: 'SMDIS Accuracy', unit: '%', better: 'higher' },
    jcsts: { name: 'JCSTS Accuracy', unit: '%', better: 'higher' },
  },
  stats: {
    kappaPartialF1Avg: { name: 'Kappa and Partial F1 Average', unit: 'score', better: 'higher', note: 'Average of Cohen kappa on classification tasks and partial-match F1 on NER tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = markdownTables(md).find((tbl) => tbl[0]?.some((c) => /JMMLU-Med/i.test(c)) && tbl[0]?.some((c) => /^Average$/i.test(c)));
    if (!t) throw new Error('JMED-LLM leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const avg = parseCellPair(r[9]);
      if (!model || avg.inner === undefined) continue;
      const metrics: Record<string, number> = {};
      if (avg.outer !== undefined) metrics.kappaPartialF1Avg = avg.outer;
      for (const [key, idx] of TASKS) {
        const p = parseCellPair(r[idx]);
        if (p.inner !== undefined) metrics[key] = round(p.inner * 100, 2);
      }
      rows.push({
        model: guardSnapshot(model),
        score: round(avg.inner * 100, 2),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`JMED-LLM expected >= 8 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
