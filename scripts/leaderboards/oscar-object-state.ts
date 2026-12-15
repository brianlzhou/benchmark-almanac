import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-naacl.226.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.17128';

function mapModel(raw: string): string {
  const s = raw.replace(/\s*\([^)]*\d{4}[^)]*\)/g, '').trim();
  if (/^LaViLa$/i.test(s)) return 'LaViLa';
  if (/^BLIP1$/i.test(s)) return 'BLIP';
  if (/^BLIP2$/i.test(s)) return 'BLIP-2 (variant unspecified)';
  if (/^Video-LLaMA$/i.test(s)) return 'Video-LLaMA';
  if (/^LLaVA v1\.5 13B$/i.test(s)) return 'LLaVA-v1.5-13B';
  if (/^LLaVA v1\.5 7B$/i.test(s)) return 'LLaVA-v1.5-7B';
  if (/^OSCaR 13B \(OSCaR data only\)/i.test(s)) return 'OSCaR-13B +OSCaR-SFT';
  if (/^OSCaR 7B \(OSCaR data only\)/i.test(s)) return 'OSCaR-7B +OSCaR-SFT';
  if (/^OSCaR 13B \(Mixed data\)/i.test(s)) return 'OSCaR-13B +Mixed-SFT';
  if (/^OSCaR 7B \(Mixed data\)/i.test(s)) return 'OSCaR-7B +Mixed-SFT';
  return s;
}

export default {
  benchmark: 'oscar-object-state',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from OSCaR (Findings of NAACL 2024, Table 2), licensed under CC BY 4.0.',
  stats: {
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    rouge2: { name: 'ROUGE-2', unit: 'score', better: 'higher' },
  },
  headline:
    'ROUGE-L captioning score (0 to 100 scale) on the OSCaR egocentric object state benchmark from Table 2 of the Findings of NAACL 2024 paper, with BLEU, ROUGE-1, and ROUGE-2 in stats. Higher is better.',
  aliases: {
    BLIP: 'blip',
    'Video-LLaMA': 'video-llama',
    'LLaVA-v1.5-13B': 'llava-v1-5-13b',
    'LLaVA-v1.5-7B': 'llava-v1-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 2:\s*Performance comparison based on BLEU and ROUGE scores/i,
      /Our proposal has surpassed/i,
      2500,
    );
    const parsed = parsePdfRows(sec, { minNums: 4, maxNums: 4 });
    if (parsed.length !== 10) throw new Error(`oscar-object-state: expected 10 rows in Table 2, got ${parsed.length}`);

    return parsed.map((r) => {
      const [bleu, rouge1, rouge2, rougeL] = r.nums;
      return {
        model: mapModel(r.label),
        score: rougeL,
        metrics: { bleu, rouge1, rouge2 },
      };
    });
  },
} satisfies Leaderboard;
