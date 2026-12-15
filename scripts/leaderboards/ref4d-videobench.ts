import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Wei_Ref4D-VideoBench_Four-Dimensional_Reference-Based_Evaluation_of_Text-to-Video_Generative_Models_CVPR_2026_paper.pdf';

const MODEL_MAP: Record<string, string> = {
  ViduQ2: 'Vidu Q2',
  JiMeng: 'Jimeng',
  Sora2: 'Sora 2',
  'Kling-v1': 'Kling 1.0',
  'CogVideoX-5B': 'CogVideoX-5B',
  'CogVideoX-Fun-5B': 'CogVideoX-Fun-5B',
  'Wan2.1': 'Wan 2.1',
  VideoCrafter2: 'VideoCrafter2',
};

const board: Leaderboard = {
  benchmark: 'ref4d-videobench',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Wei_Ref4D-VideoBench_Four-Dimensional_Reference-Based_Evaluation_of_Text-to-Video_Generative_Models_CVPR_2026_paper.html',
  feed: FEED,
  terms: 'Table 2 from the Ref4D-VideoBench CVPR 2026 paper (CVF Open Access, CC BY 4.0).',
  headline: 'Mean four-dimensional reference-based text-to-video score averaged across Semantic, Motion, Event, and World Knowledge dimensions from Table 2.',
  parts: {
    semantic: { name: 'Semantic Alignment', unit: 'score' },
    motion: { name: 'Motion Dynamics', unit: 'score' },
    event: { name: 'Event Temporal Understanding', unit: 'score' },
    world: { name: 'World Knowledge', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2\.\s*T2V models’ performance on Ref4D-VideoBench/, /Table 3\.|human judgments; consequently/, 3500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.slice(0, 75).match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s*\[\d+\]\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const sem = Number(m[2]);
      const mot = Number(m[3]);
      const evt = Number(m[4]);
      const wrd = Number(m[5]);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((sem + mot + evt + wrd) / 4, 2),
        metrics: { semantic: sem, motion: mot, event: evt, world: wrd },
      });
    }
    if (rows.length < 8) throw new Error('Ref4D-VideoBench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
