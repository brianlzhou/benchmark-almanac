import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-naacl.59.pdf';

// Table 12 prints "Gemini 1.5 Flask" as a typo for Gemini 1.5 Flash; both API models are undated and guarded.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o Mini': 'GPT-4o-mini',
  'Gemini 1.5 Flask': 'Gemini 1.5 Flash',
};

const board: Leaderboard = {
  benchmark: 'visp',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-naacl.59/',
  feed: FEED,
  terms: 'Table 12 from the ViSP NAACL 2025 Findings paper (2025.findings-naacl.59, ACL Anthology, CC BY 4.0).',
  headline: 'Zero-shot BLEU-4 score on the ViSP Test300 Vietnamese paraphrasing set from Table 12, with ROUGE-2 and BERTScore in stats.',
  stats: {
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+BLEU-4\s+ROUGE-2\s+BERTScore/,
      /Table 12:\s*Evaluation of various LLMs/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      if (line.length <= 68) continue;
      const right = line.slice(68);
      const m = right.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawName = m[1].trim();
      if (isRefRow(rawName) || /^Human\b/i.test(rawName)) continue;
      const mapped = MODEL_MAP[rawName] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: Number(m[2]),
        metrics: {
          rouge2: Number(m[3]),
          bertScore: Number(m[4]),
        },
      });
    }
    if (rows.length !== 7) throw new Error(`visp: expected 7 rows from Table 12, got ${rows.length}`);
    return rows;
  },
};

export default board;
