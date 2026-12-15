import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTablesRaw, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.09266';

// Section 4.1 explicitly lists exact model identifiers for every evaluated system:
// gpt-5-chat-latest, gemini-2.5-flash-lite-preview-09-2025, claude-opus-4-20250514,
// Magistral-Small-2509, Mistral-Small-3.2-24B-Instruct-2506, InternVL3.5-8B/14B/30B.
const MODEL_MAP: Record<string, string> = {
  'claude-opus-4': 'claude-opus-4-20250514',
  'gpt-5-chat': 'gpt-5-chat-latest',
  'gemini-2.5-flash': 'gemini-2.5-flash-lite-preview-09-2025',
  'Gemma-3-12b-it': 'Gemma-3-12B-IT',
  'Gemma-3-27b': 'Gemma-3-27B-IT',
  'InternVL-3.5-8B': 'InternVL3.5-8B',
  'InternVL3 _ 5-14B': 'InternVL3.5-14B',
  'InternVL3_5-14B': 'InternVL3.5-14B',
  'InternVL3 _ 5-30B': 'InternVL3.5-30B-A3B',
  'InternVL3_5-30B': 'InternVL3.5-30B-A3B',
  'MiniCPM-V-2 _ 6': 'MiniCPM-V-2.6',
  'MiniCPM-V-2_6': 'MiniCPM-V-2.6',
  'Mistral-Small-3.2-24B-Instruct': 'Mistral-Small-3.2-24B-Instruct-2506',
  'Mistral-Small': 'Mistral-Small-3.2-24B-Instruct-2506',
  'Magistral-Small': 'Magistral-Small-2509',
};

export default {
  benchmark: 'cfvbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CFVBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 3 and 4.`,
  headline: 'Answer-generation F1 (%) on CFVBench from Table 3 (base MLLMs) and Table 4 (with the proposed AVR agentic retrieval framework), scaled from 0 to 1 into percentage points, with recall, precision, ROUGE-L, semantic similarity, and 1 to 5 LLM-judge scores in stats.',
  harnesses: 'system',
  stats: {
    recallText: { name: 'Text Evidence Recall', unit: '%', better: 'higher' },
    recallVideo: { name: 'Video Evidence Recall', unit: '%', better: 'higher' },
    recallAll: { name: 'Overall Evidence Recall', unit: '%', better: 'higher' },
    precision: { name: 'Evidence Precision', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: '%', better: 'higher' },
    semanticSim: { name: 'Semantic Cosine Similarity', unit: 'score', better: 'higher' },
    likert: { name: 'Overall Likert Quality', unit: 'score', better: 'higher' },
    factCov: { name: 'Factual Coverage', unit: 'score', better: 'higher' },
    visUse: { name: 'Visual Utilization', unit: 'score', better: 'higher' },
    lingPrec: { name: 'Linguistic Precision', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const t3 = tables.find((x) => /Table 3\./i.test(x.caption) && /CFVBench/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\./i.test(x.caption) && /AVR/i.test(x.caption));
    if (!t3 || !t4) throw new Error('cfvbench: Table 3 or Table 4 not found');

    const rows: LeaderboardRow[] = [];
    const parseTable = (tRows: string[][], harness?: string) => {
      for (const r of tRows.slice(1)) {
        const raw = (r[0] ?? '').replace(/\s*\*+$/, '').trim();
        if (!raw) continue;
        const f1 = firstNum(r[5]);
        if (f1 === undefined) continue;
        const metrics: Record<string, number> = {};
        const pctCols: [string, number][] = [
          ['recallText', 1], ['recallVideo', 2], ['recallAll', 3],
          ['precision', 4], ['rougeL', 6],
        ];
        for (const [k, idx] of pctCols) {
          const v = firstNum(r[idx]);
          if (v !== undefined) metrics[k] = round(v * 100, 2);
        }
        const scoreCols: [string, number][] = [
          ['semanticSim', 7], ['likert', 8], ['factCov', 9], ['visUse', 10], ['lingPrec', 11],
        ];
        for (const [k, idx] of scoreCols) {
          const v = firstNum(r[idx]);
          if (v !== undefined) metrics[k] = round(v, 4);
        }
        const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
        rows.push({
          model,
          ...(harness ? { harness } : {}),
          score: round(f1 * 100, 2),
          metrics,
        });
      }
    };

    parseTable(t3.rows);
    parseTable(t4.rows, 'AVR');
    if (rows.length < 24) throw new Error(`cfvbench: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
