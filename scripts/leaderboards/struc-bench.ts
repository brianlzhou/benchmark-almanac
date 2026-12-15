import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.naacl-short.2.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.naacl-short.2/';

function canonicalName(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^w\.?o\.?\s*f\s*inetune$/i.test(s)) return 'LLaMA-7B';
  if (/^Ours-7B$/i.test(s)) return 'LLaMA-7B +FormatCoT';
  if (/^GPT-3\.5$/i.test(s)) return guardSnapshot('GPT-3.5');
  if (/^GPT-4$/i.test(s)) return guardSnapshot('GPT-4');
  return guardSnapshot(s);
}

export default {
  benchmark: 'struc-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Struc-Bench (ACL Anthology 2024.naacl-short.2, Table 2), licensed under CC BY 4.0.',
  parts: {
    rawTextPScore: { name: 'Raw Text P-Score', group: 'Format', unit: 'score', better: 'higher' },
    latexPScore: { name: 'LaTeX P-Score', group: 'Format', unit: 'score', better: 'higher' },
    htmlPScore: { name: 'HTML P-Score', group: 'Format', unit: 'score', better: 'higher' },
    contentPScore: { name: 'Content P-Score', group: 'Dimension', unit: 'score', better: 'higher' },
    formatPScore: { name: 'Format P-Score', group: 'Dimension', unit: 'score', better: 'higher' },
  },
  stats: {
    sacreBleu: { name: 'SacreBLEU', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    bertScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
    bartScore: { name: 'BARTScore', unit: 'score', better: 'higher' },
    bleurt: { name: 'BLEURT', unit: 'score', better: 'higher' },
    contentHScore: { name: 'Content H-Score', unit: 'score', better: 'higher' },
    formatHScore: { name: 'Format H-Score', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean GPT-4 Prompting Score (P-Score, 0 to 10 scale) averaging Content P-Score and Format P-Score across Raw Text, LaTeX, and HTML tables in Table 2 of the Struc-Bench paper (NAACL 2024 Short), with per-format P-Scores in parts and automatic text and H-Score metrics in stats. Higher is better.',
  aliases: {
    'GPT-NeoX-20B': 'gpt-neox-20b',
    'LLaMA-7B': 'llama-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+SacreBLEU\s+ROUGE-L\s+BERTScore/i, /Table 2:\s*Automated evaluation results/i, 5000);
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    if (parsed.length !== 18) throw new Error(`struc-bench: expected 18 format-model rows, got ${parsed.length}`);
    const buckets: Record<string, Record<string, number[]>> = {};
    const fmtNames = ['rawText', 'latex', 'html'] as const;
    for (let i = 0; i < 18; i++) {
      const fmt = fmtNames[Math.floor(i / 6)];
      const model = canonicalName(parsed[i].label);
      if (!buckets[model]) buckets[model] = {};
      buckets[model][fmt] = parsed[i].nums;
    }
    const rows: LeaderboardRow[] = Object.entries(buckets).map(([model, fmts]) => {
      const r = fmts.rawText;
      const l = fmts.latex;
      const h = fmts.html;
      if (!r || !l || !h) throw new Error(`struc-bench: incomplete formats for ${model}`);
      const meanCol = (idx: number) => round((r[idx] + l[idx] + h[idx]) / 3, 2);
      const rawTextPScore = round((r[5] + r[6]) / 2, 2);
      const latexPScore = round((l[5] + l[6]) / 2, 2);
      const htmlPScore = round((h[5] + h[6]) / 2, 2);
      const contentPScore = meanCol(5);
      const formatPScore = meanCol(6);
      return {
        model,
        score: round((rawTextPScore + latexPScore + htmlPScore) / 3, 2),
        metrics: {
          rawTextPScore,
          latexPScore,
          htmlPScore,
          contentPScore,
          formatPScore,
          sacreBleu: meanCol(0),
          rougeL: meanCol(1),
          bertScore: meanCol(2),
          bartScore: meanCol(3),
          bleurt: meanCol(4),
          contentHScore: meanCol(7),
          formatHScore: meanCol(8),
        },
      };
    });
    if (rows.length !== 6) throw new Error(`struc-bench: expected 6 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
