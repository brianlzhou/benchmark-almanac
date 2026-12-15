import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact checkpoints reported in Table 18 caption
const MODEL_MAP: Record<string, string> = {
  'GPT-4.1-mini': 'GPT-4.1 mini',
  'GPT-5.5': 'GPT-5.5',
  'Gemini 3.1 Pro': 'Gemini 3.1 Pro',
};

const COND_KEY: Record<string, string> = {
  Summary: 'summary',
  'LC-10': 'lc10',
  'LC-50': 'lc50',
  'LC-100': 'lc100',
  'RAG-10': 'rag10',
  'RAG-50': 'rag50',
  'RAG-100': 'rag100',
};

const board: Leaderboard = {
  benchmark: 'memuse',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.804/',
  feed: 'https://aclanthology.org/2026.emnlp-main.804.pdf',
  terms: 'Table 18 from the MemUse paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Mean Natural Integration accuracy across all seven memory conditions (Summary, LC-10/50/100, and RAG-10/50/100) judged by GPT-5.4-nano on MemUse.',
  parts: {
    summary: { name: 'Summary', group: 'Memory condition' },
    lc10: { name: 'LC-10%', group: 'Memory condition' },
    lc50: { name: 'LC-50%', group: 'Memory condition' },
    lc100: { name: 'LC-100%', group: 'Memory condition' },
    rag10: { name: 'RAG-10%', group: 'Memory condition' },
    rag50: { name: 'RAG-50%', group: 'Memory condition' },
    rag100: { name: 'RAG-100%', group: 'Memory condition' },
  },
  stats: {
    directQa: { name: 'Mean Direct QA Accuracy', unit: '%', better: 'higher' },
    reference: { name: 'Mean Reference Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Cond\.\s+Direct\s+Ref\.\s+NI/, /Table\s+18:\s*Cross-model/, 4000);
    const condOrder: { cond: string; direct: number; ref: number; ni: number }[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/\b(Summary|LC-10|LC-50|LC-100|RAG-10|RAG-50|RAG-100)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (!m) continue;
      condOrder.push({
        cond: m[1],
        direct: Number(m[2]),
        ref: Number(m[3]),
        ni: Number(m[4]),
      });
    }

    if (condOrder.length !== 21) {
      throw new Error(`MemUse Table 18 expected 21 condition rows (3 models x 7), got ${condOrder.length}`);
    }

    const models = ['GPT-4.1-mini', 'GPT-5.5', 'Gemini 3.1 Pro'];
    return models.map((rawName, idx) => {
      const slice = condOrder.slice(idx * 7, (idx + 1) * 7);
      const metrics: Record<string, number> = {
        directQa: round(slice.reduce((s, r) => s + r.direct, 0) / 7, 1),
        reference: round(slice.reduce((s, r) => s + r.ref, 0) / 7, 1),
      };
      for (const r of slice) {
        metrics[COND_KEY[r.cond]] = r.ni;
      }
      const key = cleanCell(rawName);
      return {
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: round(slice.reduce((s, r) => s + r.ni, 0) / 7, 1),
        metrics,
      };
    });
  },
};

export default board;
