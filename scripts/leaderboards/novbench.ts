import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'deepseek-r1-70b': 'DeepSeek-R1-Distill-Llama-70B',
  'deepseek-r1-14b': 'DeepSeek-R1-Distill-Qwen-14B',
  'deepseek-r1-8b': 'DeepSeek-R1-Distill-Llama-8B',
};

const board: Leaderboard = {
  benchmark: 'novbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.11543',
  feed: 'https://arxiv.org/html/2604.11543',
  terms: 'Table 2 from the NovBench paper (arXiv:2604.11543, CC BY 4.0).',
  headline: 'Mean normalized four-dimension novelty assessment score (%) averaging Relevance (1 to 5 scaled x20), Coverage, Clarity, and Correctness (DistAcc) across 1,684 NLP paper reviews under Zero-Shot, Few-Shot, and RAG settings.',
  parts: {
    relevance: 'Relevance',
    coverage: 'Coverage',
    clarity: 'Clarity',
    correctness: 'Correctness (DistAcc)',
  },
  stats: {
    relevanceRaw: { name: 'Relevance (raw 1 to 5)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.11543');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /evaluation performance of different models under various prompting strategies/i.test(x.caption));
    if (!t) throw new Error('NovBench Table 2 not found');

    const settings: { name: string; offset: number }[] = [
      { name: 'zero-shot', offset: 1 },
      { name: 'few-shot', offset: 5 },
      { name: 'rag', offset: 9 },
    ];

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const rawName = r[0]?.trim() ?? '';
      if (!rawName || /^(?:General|Specialized)\s+LLMs$/i.test(rawName) || isRefRow(rawName)) continue;
      const mapped = MODEL_MAP[rawName.toLowerCase()] ?? rawName;
      const model = guardSnapshot(mapped);

      for (const st of settings) {
        const relRaw = firstNum(r[st.offset]);
        const cov = firstNum(r[st.offset + 1]);
        const clar = firstNum(r[st.offset + 2]);
        const distAcc = firstNum(r[st.offset + 3]);
        if (relRaw === undefined || cov === undefined || clar === undefined || distAcc === undefined) continue;
        const relevance = relRaw * 20;
        const coverage = cov * 100;
        const clarity = clar * 100;
        const correctness = distAcc * 100;
        const overall = (relevance + coverage + clarity + correctness) / 4;
        rows.push({
          model,
          setting: st.name,
          score: round(overall, 2),
          metrics: {
            relevance: round(relevance, 2),
            coverage: round(coverage, 2),
            clarity: round(clarity, 2),
            correctness: round(correctness, 2),
            relevanceRaw: round(relRaw, 4),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
