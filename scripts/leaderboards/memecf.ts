import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1329.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemma 3 Vision 12B': 'Gemma 3 12B',
  'LLaVA-1.5-7B': 'LLaVA-1.5-7B',
  'Qwen3-VL-8B': 'Qwen3-VL-8B (variant unspecified)',
  'Phi-4 Multimodal': 'Phi-4-multimodal-instruct',
};

const board: Leaderboard = {
  benchmark: 'memecf',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1329/',
  feed: FEED,
  terms: 'Table 4 from the MemeCF Findings of EMNLP 2026 paper (2026.findings-emnlp.1329, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean F1 (%) across MemeCF-Hate, MemeCF-Harm, and MemeCF-Sarcasm from Table 4, with per-task F1 in parts and mean accuracy and AUROC in stats.',
  parts: {
    hateF1: { name: 'MemeCF-Hate F1', group: 'Task', unit: '%' },
    harmF1: { name: 'MemeCF-Harm F1', group: 'Task', unit: '%' },
    sarcasmF1: { name: 'MemeCF-Sarcasm F1', group: 'Task', unit: '%' },
  },
  stats: {
    meanAcc: { name: 'Mean Accuracy', unit: '%', better: 'higher' },
    meanAuroc: { name: 'Mean AUROC', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 4:\s*Performance comparison across MemeCF tasks/, /Table 5:/, 5000);
    const rows: LeaderboardRow[] = [];

    const cellRe = '(\\d+\\.\\d+)(?:\\s*±\\s*\\d+\\.\\d+)?';
    const rowRe = new RegExp(
      `^\\s*([A-Za-z][A-Za-z0-9._\\- ]+?)(?:†)?(?:\\s*\\([^)]+\\))?\\s+${cellRe}\\s+${cellRe}\\s+${cellRe}\\s+${cellRe}\\s+${cellRe}\\s+${cellRe}\\s+${cellRe}\\s+${cellRe}\\s+${cellRe}\\s*$`,
    );

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const raw = cleanCell(m[1]).replace(/†$/, '').trim();
      const nums = m.slice(2, 11).map(Number);
      const [hAcc, hAuc, hF1, mAcc, mAuc, mF1, sAcc, sAuc, sF1] = nums;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: round((hF1 + mF1 + sF1) / 3, 2),
        metrics: {
          hateF1: round(hF1, 2),
          harmF1: round(mF1, 2),
          sarcasmF1: round(sF1, 2),
          meanAcc: round((hAcc + mAcc + sAcc) / 3, 2),
          meanAuroc: round((hAuc + mAuc + sAuc) / 3, 2),
        },
      });
    }

    if (rows.length < 14) throw new Error(`memecf: expected 14 rows from Table 4, got ${rows.length}`);
    return rows;
  },
};

export default board;
