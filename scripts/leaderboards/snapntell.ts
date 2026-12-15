import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.14.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2403.04735';

export default {
  benchmark: 'snapntell',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SnapNTell (EMNLP 2024 Findings, Table 3), licensed under CC BY 4.0.',
  stats: {
    rouge: { name: 'ROUGE', unit: 'score', better: 'higher' },
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
  },
  headline:
    'BLEURT semantic answer quality score (0 to 1 scale) across all nine evaluated multimodal approaches on SnapNTell in Table 3 of the EMNLP 2024 Findings paper, with ROUGE, BLEU, and METEOR in stats. Higher is better. Baselines whose backbone size or LLM variant is unspecified in the paper are kept distinct from catalog checkpoints.',
  aliases: {
    'MiniGPT-4': 'minigpt-4',
    'CogVLM-17B-Chat': 'cogvlm-17b-chat',
    'mPLUG-Owl2': 'mplug-owl2-llama2-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 3:\s*Performance comparison/i, /Model Setting/i, 2500);
    const leftCol = sec
      .split(/\r?\n/)
      .map((l) => l.slice(0, 82))
      .join('\n');
    const parsed = parsePdfRows(leftCol, { minNums: 4, maxNums: 4 });

    const mapModel = (raw: string): string => {
      const s = raw.replace(/\s*\([^)]*\)/g, '').trim();
      if (/^Instruct-BLIP$/i.test(s)) return 'InstructBLIP (variant unspecified)';
      if (/^BLIP2$/i.test(s)) return 'BLIP-2 (variant unspecified)';
      if (/^Mini-GPT4$/i.test(s)) return 'MiniGPT-4';
      if (/^LLaVA$/i.test(s)) return 'LLaVA (variant unspecified)';
      if (/^Open-Flamingo$/i.test(s)) return 'Open-Flamingo';
      if (/^COGVLM$/i.test(s)) return 'CogVLM-17B-Chat';
      if (/^mPLUG-Owl2$/i.test(s)) return 'mPLUG-Owl2';
      if (/^LLaVA 1\.5$/i.test(s)) return 'LLaVA-1.5 (size unspecified)';
      if (/^SnapNTell$/i.test(s)) return 'SnapNTell';
      return s;
    };

    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [rouge, bleu, meteor, bleurt] = r.nums;
      return {
        model: mapModel(r.label),
        score: bleurt,
        metrics: { rouge, bleu, meteor },
      };
    });
    if (rows.length !== 9) throw new Error(`snapntell: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
