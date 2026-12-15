import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.765.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2305.14328';

const LANG_KEYS = ['en_zh', 'en_fr', 'en_es', 'en_hindi', 'en_ta', 'en_te'] as const;

export default {
  benchmark: 'camt',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CAMT (EMNLP 2024 Findings, Table 10), licensed under CC BY 4.0.',
  parts: {
    en_zh: { name: 'English-Chinese CSI-Match', group: 'Language Pairs', unit: 'score', better: 'higher' },
    en_fr: { name: 'English-French CSI-Match', group: 'Language Pairs', unit: 'score', better: 'higher' },
    en_es: { name: 'English-Spanish CSI-Match', group: 'Language Pairs', unit: 'score', better: 'higher' },
    en_hindi: { name: 'English-Hindi CSI-Match', group: 'Language Pairs', unit: 'score', better: 'higher' },
    en_ta: { name: 'English-Tamil CSI-Match', group: 'Language Pairs', unit: 'score', better: 'higher' },
    en_te: { name: 'English-Telugu CSI-Match', group: 'Language Pairs', unit: 'score', better: 'higher' },
  },
  stats: {
    bleu_avg: { name: 'Mean BLEU', unit: 'score', better: 'higher' },
    bleurt_avg: { name: 'Mean BLEURT', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean CSI-Match score (0 to 100 scale) averaged across all six language pairs in both translation directions (12 directions total) in Table 10 of the EMNLP 2024 Findings paper, with per-pair CSI-Match and 12-direction mean BLEU and BLEURT in parts and stats. Higher is better. Appendix F identifies LLaMA2 as Llama-2-7b-hf and ChatGPT as gpt-3.5-turbo-1106. Dictionary-augmented (-A/-R) variants are kept separate.',
  aliases: {
    'Llama-2-7B': 'llama-2-7b',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Language Pair\s+Method\s+BLEU\s+BLEURT\s+COMET\s+CSI-Match/i, /Table 10:/i, 8000);
    const cleaned = sec.replace(/^\s*English-(?:Chinese|French|Spanish|Hindi|Tamil|Telugu)\s+/gm, '    ');
    const parsed = parsePdfRows(cleaned, { minNums: 8, maxNums: 8 });
    if (parsed.length !== 48) throw new Error(`camt: expected 48 rows (6 pairs x 8 methods), got ${parsed.length}`);

    const mapModel = (raw: string): string => {
      if (raw === 'NLLB') return 'NLLB-200-1.3B-distilled';
      if (raw === 'NLLB-A') return 'NLLB-200-1.3B-distilled + CSI-Append';
      if (raw === 'NLLB-R') return 'NLLB-200-1.3B-distilled + CSI-Replace';
      if (raw === 'LLaMA2') return 'Llama-2-7B';
      if (raw === 'LLaMA2-A') return 'Llama-2-7B + CSI-Append';
      if (raw === 'LLaMA2-R') return 'Llama-2-7B + CSI-Replace';
      if (raw === 'ChatGPT') return 'gpt-3.5-turbo-1106';
      if (raw === 'Google') return 'Google Translate';
      return raw;
    };

    const agg = new Map<string, { csi: number[]; bleu: number[]; bleurt: number[]; pairCsi: Record<string, number> }>();
    for (let p = 0; p < 6; p++) {
      const pairKey = LANG_KEYS[p];
      for (let m = 0; m < 8; m++) {
        const r = parsed[p * 8 + m];
        const model = mapModel(r.label);
        const [bleu1, bleurt1, _c1, csi1, bleu2, bleurt2, _c2, csi2] = r.nums;
        if (!agg.has(model)) agg.set(model, { csi: [], bleu: [], bleurt: [], pairCsi: {} });
        const entry = agg.get(model)!;
        entry.csi.push(csi1, csi2);
        entry.bleu.push(bleu1, bleu2);
        entry.bleurt.push(bleurt1, bleurt2);
        entry.pairCsi[pairKey] = round((csi1 + csi2) / 2, 2);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, d] of agg.entries()) {
      if (d.csi.length !== 12) throw new Error(`camt: expected 12 directions for ${model}, got ${d.csi.length}`);
      const mean = (arr: number[], dp: number) => round(arr.reduce((a, b) => a + b, 0) / arr.length, dp);
      rows.push({
        model,
        score: mean(d.csi, 2),
        metrics: {
          ...d.pairCsi,
          bleu_avg: mean(d.bleu, 2),
          bleurt_avg: mean(d.bleurt, 4),
        },
      });
    }
    if (rows.length !== 8) throw new Error(`camt: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
