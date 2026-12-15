import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.03543';

const PART_COLS: [string, number][] = [
  ['retrieval', 1],
  ['summarization', 2],
  ['isolation', 3],
  ['inference', 4],
  ['repetition', 5],
  ['declarativeAvg', 6],
  ['learning', 7],
  ['habituation', 8],
  ['nonDeclarativeAvg', 9],
];

export default {
  benchmark: 'evolmem',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EvolMem (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 3.`,
  headline: 'EvolMem overall cognitive memory accuracy (%) averaged over declarative and non-declarative memory abilities across seven base models and four DeepSeek-V3.2 memory agents from Tables 2 and 3.',
  parts: {
    declarativeAvg: 'Declarative Memory',
    nonDeclarativeAvg: 'Non-declarative Memory',
    retrieval: { name: 'Retrieval', group: 'Declarative' },
    summarization: { name: 'Summarization', group: 'Declarative' },
    isolation: { name: 'Isolation', group: 'Declarative' },
    inference: { name: 'Inference', group: 'Declarative' },
    repetition: { name: 'Repetition', group: 'Declarative' },
    learning: { name: 'Learning', group: 'Non-declarative' },
    habituation: { name: 'Habituation', group: 'Non-declarative' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /evaluated LLMs/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /memory agents/i.test(x.caption));
    if (!t2) throw new Error('evolmem: Table 2 not found');

    const parseMetrics = (r: string[]): Record<string, number> => {
      const m: Record<string, number> = {};
      for (const [k, c] of PART_COLS) {
        const v = firstNum(r[c]);
        if (v !== undefined) m[k] = round(v, 2);
      }
      return m;
    };

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Standard Deviation/i.test(raw)) continue;
      const overall = firstNum(r[10]);
      if (overall === undefined) continue;
      rows.push({
        model: guardSnapshot(raw),
        score: round(overall, 2),
        metrics: parseMetrics(r),
      });
    }

    if (t3) {
      for (const r of t3.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw) || /^DeepSeek-V3\.2$/i.test(raw)) continue;
        const overall = firstNum(r[10]);
        if (overall === undefined) continue;
        rows.push({
          model: 'DeepSeek-V3.2',
          harness: raw,
          score: round(overall, 2),
          metrics: parseMetrics(r),
        });
      }
    }

    if (rows.length < 10) throw new Error(`evolmem: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
