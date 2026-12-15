import { pdfText, round, sliceBetween } from '../lib/boards/pb2-grad-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.449.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-emnlp.449/';

const DATASETS = [
  { key: 'asqa', short: true },
  { key: 'eli5', short: false },
  { key: 'hotpotqa', short: true },
  { key: 'nq', short: true },
  { key: 'triviaqa', short: true },
  { key: 'wow', short: false },
  { key: 'popqa', short: true },
  { key: 'sciq', short: true },
  { key: 'wikiqa', short: false },
  { key: 'truthfulqa', short: true },
] as const;

const HARNESSES = [
  { name: 'RetroMAE', mIdx: 4, lIdx: 5 },
  { name: 'RetroMAE + DeBERTa-v3 Reranker', mIdx: 6, lIdx: 7 },
  { name: 'BM25', mIdx: 8, lIdx: 9 },
  { name: 'BM25 + DeBERTa-v3 Reranker', mIdx: 10, lIdx: 11 },
  { name: 'SPLADE-v3', mIdx: 12, lIdx: 13 },
  { name: 'SPLADE-v3 + DeBERTa-v3 Reranker', mIdx: 14, lIdx: 15 },
] as const;

const MODELS = ['Llama2-70B', 'Llama2-7B', 'Llama3-8B', 'Mixtral-8x7B', 'SOLAR-10.7B', 'TinyLlama-1.1B'] as const;

export default {
  benchmark: 'bergen',
  static: 'paper',
  harnesses: 'system',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from BERGEN (EMNLP 2024 Findings, Table 4), licensed under CC BY 4.0.',
  parts: {
    asqa: { name: 'ASQA (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    eli5: { name: 'KILT ELI5 (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    hotpotqa: { name: 'KILT HotpotQA (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    nq: { name: 'KILT NQ (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    triviaqa: { name: 'KILT TriviaQA (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    wow: { name: 'KILT WoW (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    popqa: { name: 'PopQA (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    sciq: { name: 'SciQ (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    wikiqa: { name: 'WikiQA (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
    truthfulqa: { name: 'TruthfulQA (LLMeval)', group: 'Dataset', unit: '%', better: 'higher' },
  },
  stats: {
    closedBook: { name: 'Closed Book Baseline (LLMeval)', unit: '%', better: 'higher' },
    matchAvg: { name: 'Short-Answer Match Avg', unit: '%', better: 'higher' },
  },
  headline:
    'Mean zero-shot LLMeval score (%) across all 10 QA datasets (ASQA, KILT ELI5, HotpotQA, NQ, TriviaQA, WoW, PopQA, SciQ, WikiQA, TruthfulQA) for six open-weights LLMs paired with six RAG retrieval harnesses (BM25, RetroMAE, SPLADE-v3 with and without DeBERTa-v3 reranking) in Table 4 of the BERGEN paper (EMNLP 2024 Findings). Oracle retrieval is excluded and Closed Book LLMeval is reported in stats. Table 3 and Section 4.3 specify chat/instruct checkpoints for all six LLMs.',
  aliases: {
    'Llama2-70B': 'llama-2-chat-70b',
    'Llama2-7B': 'llama-2-chat-7b',
    'Llama3-8B': 'llama-3-8b',
    'Mixtral-8x7B': 'mixtral-8x7b-instruct-v0-1',
    'SOLAR-10.7B': 'solar-10-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Closed Book\s+Oracle\s+RetroMAE\s+RetroMAE\+RR/i,
      /Table 4:\s*Zero-shot performance on various datasets/i,
      20000,
    );

    const byModel = new Map<string, number[][]>();
    for (const m of MODELS) byModel.set(m, []);

    const tokRe = /(Llama2-70B|Llama2-7B|Llama3-8B|Mixtral-8x7B|SOLAR-10\.7B|TinyLlama-1\.1B)\s+((?:(?:\d+\.\d+|-)\s+){15}(?:\d+\.\d+|-))/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(tokRe);
      if (!m) continue;
      const modelName = m[1];
      const vals = m[2]
        .trim()
        .split(/\s+/)
        .map((t) => (t === '-' ? Number.NaN : Number(t)));
      if (vals.length !== 16) continue;
      byModel.get(modelName)?.push(vals);
    }

    const rows: LeaderboardRow[] = [];
    for (const modelName of MODELS) {
      const dsRows = byModel.get(modelName) ?? [];
      if (dsRows.length !== DATASETS.length) {
        throw new Error(`bergen: expected ${DATASETS.length} dataset rows for ${modelName}, got ${dsRows.length}`);
      }
      const closedBook = round(
        (dsRows.reduce((acc, v) => acc + v[1], 0) / DATASETS.length) * 100,
        2,
      );
      const emitName = modelName === 'TinyLlama-1.1B' ? 'TinyLlama-1.1B-Chat' : modelName;
      for (const h of HARNESSES) {
        const metrics: Record<string, number> = { closedBook };
        let lSum = 0;
        let mSum = 0;
        let mCount = 0;
        for (let i = 0; i < DATASETS.length; i++) {
          const lPct = round(dsRows[i][h.lIdx] * 100, 2);
          metrics[DATASETS[i].key] = lPct;
          lSum += lPct;
          if (DATASETS[i].short) {
            mSum += dsRows[i][h.mIdx] * 100;
            mCount += 1;
          }
        }
        metrics.matchAvg = round(mSum / mCount, 2);
        rows.push({
          model: emitName,
          harness: h.name,
          score: round(lSum / DATASETS.length, 2),
          metrics,
        });
      }
    }
    if (rows.length !== 36) throw new Error(`bergen: expected 36 model-harness rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
