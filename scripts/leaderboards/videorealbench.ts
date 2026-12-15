import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Yang_VideoRealBench_A_Chain-of-Thought_Realism_Evaluation_Benchmark_for_Generated_Human-Centric_Videos_CVPR_2026_paper.pdf';

const MODEL_MAP: Record<string, string> = {
  VideoLlava: 'Video-LLaVA',
  'LlaVa-NeXT-Video-7B': 'LLaVA-NeXT-Video-7B',
  'LlaVa-NeXT-Video-DPO-7B': 'LLaVA-NeXT-Video-7B-DPO',
  'Gemini-2.5-pro': 'Gemini 2.5 Pro (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'videorealbench',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Yang_VideoRealBench_A_Chain-of-Thought_Realism_Evaluation_Benchmark_for_Generated_Human-Centric_Videos_CVPR_2026_paper.html',
  feed: FEED,
  terms: 'Table 4 from the VideoRealBench CVPR 2026 paper (CVF Open Access, CC BY 4.0).',
  headline: 'Mean human-alignment correlation score (0 to 100) averaged across PLCC and SROCC on VideoRealDataset (Table 4), with PLCC, SROCC, and rationale STS in parts and stats.',
  parts: {
    plcc: { name: 'Pearson Linear Correlation (PLCC)', unit: 'score' },
    srocc: { name: 'Spearman Rank Correlation (SROCC)', unit: 'score' },
  },
  stats: {
    sts: { name: 'Rationale Semantic Textual Similarity (STS)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /VideoRealBench\s+PLCC\(%\)\s+SROCC\(%\)\s+STS\(%\)/, /Table 4\.\s*Correlation and similarity/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/([A-Za-z][A-Za-z0-9.\-*]+)(?:\s*\[\d+\])?\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(-|\d+\.\d{2})\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw) || /^VideoRealBench$/i.test(raw)) continue;
      const plcc = Number(m[2]);
      const srocc = Number(m[3]);
      const sts = m[4] === '-' ? undefined : Number(m[4]);
      rows.push({
        model: raw === 'VideoPhy-2-AutoEval*' ? 'VideoPhy-2-AutoEval (fine-tuned)' : guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((plcc + srocc) / 2, 2),
        metrics: {
          plcc,
          srocc,
          ...(sts !== undefined ? { sts } : {}),
        },
      });
    }
    if (rows.length < 11) throw new Error('VideoRealBench Table 4 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
