import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Lu_FAVE_A_Structured_Benchmark_for_Fine-Grained_Audio-Visual_Temporal_Evaluation_in_CVPR_2026_paper.pdf';

const MODEL_MAP: Record<string, string> = {
  'Gemini1.5 Pro': 'Gemini 1.5 Pro (snapshot unspecified)',
  'Gemini1.5 Flash': 'Gemini 1.5 Flash (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'fave-audiovisual',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Lu_FAVE_A_Structured_Benchmark_for_Fine-Grained_Audio-Visual_Temporal_Evaluation_in_CVPR_2026_paper.html',
  feed: FEED,
  terms: 'Table 2 from the FAVE CVPR 2026 paper (CVF Open Access, CC BY 4.0).',
  headline: 'Average FAVE-low fine-grained audio-visual temporal ordering accuracy (%) across Order, Proximity, and Position tasks from Table 2, with FAVE-align and FAVE-high scores in stats.',
  parts: {
    order: { name: 'FAVE-low Order', unit: '%' },
    proximity: { name: 'FAVE-low Proximity', unit: '%' },
    position: { name: 'FAVE-low Position', unit: '%' },
  },
  stats: {
    faveAlignAvg: { name: 'FAVE-align Average (1 to 5)', unit: 'score' },
    faveHighOverall: { name: 'FAVE-high Overall (1 to 5)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /FAVE-align\s+FAVE-low\s+FAVE-high/, /Table 2\.\s*Main results on the FAVE benchmark/, 5000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(?:Sequential|Interleaved|\/)\s+((?:\d+\.\d{2}\s+){9}\d+\.\d{2})\s*$/);
      if (!m) continue;
      const raw = m[1].replace(/\s+/g, ' ').trim();
      if (isRefRow(raw)) continue;
      const n = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: n[6],
        metrics: {
          order: n[3],
          proximity: n[4],
          position: n[5],
          faveAlignAvg: n[2],
          faveHighOverall: n[9],
        },
      });
    }
    if (rows.length < 11) throw new Error('FAVE Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
