// Q-Eval-100K (Shanghai Jiao Tong University and Meituan, CVPR 2025 Oral, arXiv:2503.02357): text-to-vision
// visual quality and text alignment benchmark with 100K instances (60K images and 40K videos) and 960K human MOS
// annotations. Because visual quality (Table 2) and text alignment (Table 3) evaluate mostly disjoint evaluator
// baselines, this importer parses Table 3 (alignment across both Q-Eval-Image and Q-Eval-Video) and computes the
// plain mean of instance-level SRCC across image and video splits.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2503.02357';
const r3 = (v: number) => Math.round(v * 1000) / 1000;

const board: Leaderboard = {
  benchmark: 'q-eval-100k',
  static: 'paper',
  url: 'https://arxiv.org/abs/2503.02357',
  feed: `${FEED} (Table 3, alignment)`,
  terms: PAPER_TERMS,
  headline: 'The paper evaluates visual quality and text alignment in separate tables with mostly disjoint evaluator baselines, so this board uses Table 3 (alignment) and averages instance-level SRCC across Q-Eval-Image and Q-Eval-Video.',
  parts: {
    imageInstanceSrcc: { name: 'Image instance-level SRCC', group: 'Q-Eval-Image', unit: 'score', better: 'higher' },
    imageInstancePlcc: { name: 'Image instance-level PLCC', group: 'Q-Eval-Image', unit: 'score', better: 'higher' },
    imageModelSrcc: { name: 'Image model-level SRCC', group: 'Q-Eval-Image', unit: 'score', better: 'higher' },
    imageModelPlcc: { name: 'Image model-level PLCC', group: 'Q-Eval-Image', unit: 'score', better: 'higher' },
    videoInstanceSrcc: { name: 'Video instance-level SRCC', group: 'Q-Eval-Video', unit: 'score', better: 'higher' },
    videoInstancePlcc: { name: 'Video instance-level PLCC', group: 'Q-Eval-Video', unit: 'score', better: 'higher' },
    videoModelSrcc: { name: 'Video model-level SRCC', group: 'Q-Eval-Video', unit: 'score', better: 'higher' },
    videoModelPlcc: { name: 'Video model-level PLCC', group: 'Q-Eval-Video', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const tbl = ts.find(
      (t) =>
        t.length >= 10 &&
        t[0]?.[0] === 'Model (Alignment)' &&
        t[0]?.[1] === 'Q-Eval-Image' &&
        t[0]?.[5] === 'Q-Eval-Video',
    );
    if (!tbl) throw new Error('Q-Eval-100K Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(3)) {
      const raw = r[0]?.trim();
      if (!raw || r.length < 9) continue;
      const zeroShot = raw.endsWith('*');
      const model = raw.replace(/\*$/, '').trim();
      const imageInstanceSrcc = numberCell(r[1]);
      const imageInstancePlcc = numberCell(r[2]);
      const imageModelSrcc = numberCell(r[3]);
      const imageModelPlcc = numberCell(r[4]);
      const videoInstanceSrcc = numberCell(r[5]);
      const videoInstancePlcc = numberCell(r[6]);
      const videoModelSrcc = numberCell(r[7]);
      const videoModelPlcc = numberCell(r[8]);

      rows.push({
        model,
        setting: zeroShot ? 'Zero-shot (default weights)' : 'Fine-tuned on Q-Eval-100K',
        score: r3((imageInstanceSrcc + videoInstanceSrcc) / 2),
        metrics: {
          imageInstanceSrcc,
          imageInstancePlcc,
          imageModelSrcc,
          imageModelPlcc,
          videoInstanceSrcc,
          videoInstancePlcc,
          videoModelSrcc,
          videoModelPlcc,
        },
      });
    }
    return checked(rows, 7);
  },
};

export default board;
