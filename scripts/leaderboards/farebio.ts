import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2024.findings-emnlp.578.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-4': 'GPT-4 (snapshot unspecified)',
  'Claude-3': 'Claude 3 Opus',
  'Gemini-1.5': 'Gemini 1.5 Pro (snapshot unspecified)',
  'Llama-3': 'Llama-3-70B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'farebio',
  static: 'paper',
  url: 'https://aclanthology.org/2024.findings-emnlp.578/',
  feed: FEED,
  terms: 'Table 2 from the FaReBio Findings of EMNLP 2024 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Sentence-level faithfulness percentage agreement (%) with human medical experts (Table 2), using label-and-sentences prompting for LLMs alongside automatic evaluators, with Cohen Kappa in stats.',
  stats: {
    cohenKappa: { name: 'Cohen Kappa Agreement', unit: 'score' },
    recall: { name: 'Non-faithful Sentence Recall', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Cohen Kappa\s*↑\s*P\. Agreement/, /Table 2:\s*Performance of automatic faithfulness/, 3000);
    const parsed = parsePdfRows(sec, { minNums: 4, maxNums: 4 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (/^All labeled/i.test(r.label) || /\(only label\)/i.test(r.label)) continue;
      const clean = r.label.replace(/\s*\(label&sentences\)\s*/i, '').trim();
      const [kappa, agree, recall] = r.nums;
      if (!Number.isFinite(agree)) continue;
      rows.push({
        model: MODEL_MAP[clean] ?? guardSnapshot(clean),
        score: round(agree * 100, 1),
        metrics: {
          ...(Number.isFinite(kappa) ? { cohenKappa: kappa } : {}),
          ...(Number.isFinite(recall) ? { recall: round(recall * 100, 1) } : {}),
        },
      });
    }
    if (rows.length < 9) throw new Error('FaReBio Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
