import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.97.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.05660';

function normalizeEveModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^GPT4-o$/i.test(s)) return guardSnapshot('GPT-4o');
  return guardSnapshot(s);
}

export default {
  benchmark: 'eve-emotion-vlm',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from EVE (NAACL 2025 Findings, 2025.findings-naacl.97, Tables 1 and 9), licensed under CC BY 4.0.',
  parts: {
    emotion6: { name: 'Emotion6', group: 'Dataset', unit: 'score', better: 'higher' },
    abstract: { name: 'Abstract', group: 'Dataset', unit: 'score', better: 'higher' },
    artphoto: { name: 'ArtPhoto', group: 'Dataset', unit: 'score', better: 'higher' },
    fi_hard: { name: 'FI-Hard', group: 'Dataset', unit: 'score', better: 'higher' },
    emoset_hard: { name: 'EmoSet-Hard', group: 'Dataset', unit: 'score', better: 'higher' },
  },
  stats: {
    mean_accuracy: { name: 'Mean Classification Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean zero-shot F1 score (0 to 1 scale) across all five visual evoked emotion datasets (Emotion6, Abstract, ArtPhoto, FI-Hard, and EmoSet-Hard) in Simple Multimodal Classification from Table 1 of the EVE paper (NAACL 2025 Findings), paired with mean accuracy (%) from Table 9. Higher is better. Undated GPT-4o is guarded.',
  aliases: {
    'LLaVA-NEXT (Vicuna 7B)': 'llava-v1-6-vicuna-7b',
    'LLaVA-NEXT (Mistral 7B)': 'llava-v1-6-mistral-7b',
    'LLaVA-NEXT (Vicuna 13B)': 'llava-v1-6-vicuna-13b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(text, /Model\s+Emotion6\s+Abstract\s+ArtPhoto\s+FI-Hard\s+EmoSet-Hard/i, /Table 1:/i, 2500);
    const sec9 = sliceBetween(text, /Model\s+Emotion6\s+Abstract\s+ArtPhoto\s+FI\s+EmoSet \(Hard\)/i, /Table 9:/i, 2500);

    const accByModel = new Map<string, number>();
    for (const r of parsePdfRows(sec9, { minNums: 5, maxNums: 5 })) {
      const m = normalizeEveModel(r.label);
      accByModel.set(m, round(r.nums.reduce((a, b) => a + b, 0) / 5, 2));
    }

    const rows: LeaderboardRow[] = [];
    for (const r of parsePdfRows(sec1, { minNums: 5, maxNums: 5 })) {
      const model = normalizeEveModel(r.label);
      const [emotion6, abstract, artphoto, fiHard, emosetHard] = r.nums;
      const metrics: Record<string, number> = {
        emotion6,
        abstract,
        artphoto,
        fi_hard: fiHard,
        emoset_hard: emosetHard,
      };
      const meanAcc = accByModel.get(model);
      if (meanAcc !== undefined) metrics.mean_accuracy = meanAcc;
      rows.push({
        model,
        score: round((emotion6 + abstract + artphoto + fiHard + emosetHard) / 5, 4),
        metrics,
      });
    }
    if (rows.length !== 7) throw new Error(`eve-emotion-vlm: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
