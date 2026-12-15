import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1485.pdf';

// Exact open-weight Hugging Face checkpoints from Footnotes 1 to 4 in Section 4.1.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o',
  'Gemini-1.5-pro': 'Gemini 1.5 Pro',
  'Claude-3.7-sonnet': 'Claude 3.7 Sonnet',
  GLM4plus: 'GLM-4-Plus',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'LLaMA-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Mistral-7B': 'Mistral-7B-Instruct-v0.3',
  'eCeLLM-M': 'eCeLLM-M',
};

const board: Leaderboard = {
  benchmark: 'livelongbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2504.17366',
  feed: FEED,
  terms: 'Table 2 from the LiveLongBench ACL 2026 Findings paper (2026.findings-acl.1485, ACL Anthology, CC BY 4.0).',
  headline: 'Overall soft-matching Score on LiveLongBench from Table 2, with Retrieval, Hybrid, and Reasoning category and task scores in parts and Exact Match (%) scores in stats.',
  parts: {
    retrievalSingle: { name: 'Retrieval Single', group: 'Retrieval', unit: 'score' },
    retrievalPolicy: { name: 'Retrieval Policy', group: 'Retrieval', unit: 'score' },
    retrievalAvg: { name: 'Retrieval Avg', group: 'Category', unit: 'score' },
    hybridMulti: { name: 'Hybrid Multi', group: 'Hybrid', unit: 'score' },
    hybridPrice: { name: 'Hybrid Price', group: 'Hybrid', unit: 'score' },
    hybridAvg: { name: 'Hybrid Avg', group: 'Category', unit: 'score' },
    reasoningClass: { name: 'Reasoning Classification', group: 'Reasoning', unit: 'score' },
    reasoningSum: { name: 'Reasoning Summarization', group: 'Reasoning', unit: 'score' },
    reasoningAvg: { name: 'Reasoning Avg', group: 'Category', unit: 'score' },
  },
  stats: {
    exactMatch: { name: 'Overall Exact Match', unit: '%', better: 'higher' },
    emRetrieval: { name: 'Retrieval Exact Match', unit: '%', better: 'higher' },
    emHybrid: { name: 'Hybrid Exact Match', unit: '%', better: 'higher' },
    emReasoning: { name: 'Reasoning Exact Match', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const full = sliceBetween(
      text,
      /Score\s*\n\s*Claimed\s+Retrieval\s+Hybrid\s+Reasoning/,
      /Table 2:\s*Performance comparison of large language models/i,
      5000,
    );
    const [scorePart, emPart] = full.split(/Exact Match\s*\(%\)/);
    if (!scorePart || !emPart) throw new Error('livelongbench: failed to split Score and Exact Match sections');

    const rowRe =
      /^\s*(?:(?:Closed|Open)\s+)?([A-Za-z][A-Za-z0-9.\-]+)\s+(?:\d+K|-)\s+((?:\d+\.\d+\s+){9}\d+\.\d+)\s*$/;

    const emMap = new Map<string, number[]>();
    for (const line of emPart.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      emMap.set(rawName, m[2].trim().split(/\s+/).map(Number));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of scorePart.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const [rS, rP, rA, hM, hP, hA, reC, reS, reA, overall] = nums;
      const metrics: Record<string, number> = {
        retrievalSingle: rS,
        retrievalPolicy: rP,
        retrievalAvg: rA,
        hybridMulti: hM,
        hybridPrice: hP,
        hybridAvg: hA,
        reasoningClass: reC,
        reasoningSum: reS,
        reasoningAvg: reA,
      };
      const em = emMap.get(rawName);
      if (em && em.length === 10) {
        metrics.exactMatch = em[9];
        metrics.emRetrieval = em[2];
        metrics.emHybrid = em[5];
        metrics.emReasoning = em[8];
      }
      const mapped = MODEL_MAP[rawName] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: overall,
        metrics,
      });
    }
    if (rows.length !== 8) throw new Error(`livelongbench: expected 8 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
