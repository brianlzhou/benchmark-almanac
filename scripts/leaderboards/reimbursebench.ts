// ReimburseBench evaluates corporate expense reimbursement auditing over 151 multimodal workflows.
// Table 3 reports Easy, Medium, Hard, and All overall workflow scores (%) with 95% bootstrap CIs and Flag/ML/Logic
// metrics under Expert-Knowledge (EK) prompting. Table 7 marks text-only models cascaded with Qwen-VL-OCR-2025-11-20.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.821.pdf';

const OCR_CASCADED = new Set(['DeepSeek-V4-Pro', 'Qwen3-8B', 'Fino1-8B', 'Hawkish-8B']);

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^Qwen3-VL-8B$/i.test(s)) return 'Qwen3-VL-8B (variant unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'reimbursebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.821/',
  feed: FEED,
  terms: 'Tables 3 and 7 from the ReimburseBench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty', unit: '%' },
    medium: { name: 'Medium', group: 'Difficulty', unit: '%' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%' },
  },
  stats: {
    flagAcc: { name: 'Admissibility flag accuracy', unit: '%', better: 'higher' },
    flagF1: { name: 'Admissibility flag F1', unit: '%', better: 'higher' },
    maxLegalEm: { name: 'Max legal reimbursement exact match', unit: '%', better: 'higher' },
    logicRecall: { name: 'Logic-point recovery', unit: '%', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Overall workflow score/,
      /Table 3:\s*Main results on R/,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(
          /^(?:(?:Large LMM|Large LLM|Small LMM|Small LLM)\s+)?([A-Za-z][A-Za-z0-9 .-]+?)\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+(\d+\.\d+)%\s+\[(\d+\.\d+),\s*(\d+\.\d+)\]\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/,
        );
      if (!m) continue;
      const model = mapModel(m[1]);
      const cascaded = OCR_CASCADED.has(model);
      rows.push({
        model,
        setting: 'EK',
        ...(cascaded ? { models: [model, 'Qwen-VL-OCR-2025-11-20'] } : {}),
        score: Number(m[5]),
        low: Number(m[6]),
        high: Number(m[7]),
        metrics: {
          easy: Number(m[2]),
          medium: Number(m[3]),
          hard: Number(m[4]),
          flagAcc: Number(m[8]),
          flagF1: Number(m[9]),
          maxLegalEm: Number(m[10]),
          logicRecall: Number(m[11]),
        },
      });
    }
    if (rows.length < 9) throw new Error(`reimbursebench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
