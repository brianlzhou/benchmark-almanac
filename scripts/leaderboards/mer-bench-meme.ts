import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.940.pdf';

const MODEL_MAP: Record<string, string> = {
  Flux9B: 'FLUX.2 [klein] 9B',
  QwenEdit: 'Qwen-Image-Edit',
  Flux4B: 'FLUX.2 [klein] 4B',
  UniPic: 'UniPic',
  DreamO2: 'DreamOmni2',
  ZTurbo: 'Z-Image-Turbo',
  LongCat: 'LongCat-Image-Edit',
  Step1X: 'Step1X-Edit',
  Bagel7B: 'BAGEL',
  GoT: 'GoT',
  IP2P: 'InstructPix2Pix',
  OmniG2: 'OmniGen2',
  ICEdit: 'ICEdit',
  SD: 'Stable Diffusion',
};

const board: Leaderboard = {
  benchmark: 'mer-bench-meme',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.940/',
  feed: FEED,
  terms: 'Table 2 from the MER-Bench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall Reappraisal Fusion Score (RFS, 0 to 100) across 10 sampled runs on the comparable 2,711-meme subset from Table 2, with visual and textual quality and alignment metrics in stats.',
  stats: {
    vgq: { name: 'Visual Generation Quality (VGQ)', unit: 'score' },
    vea: { name: 'Visual Emotion Alignment (VEA)', unit: 'score' },
    tgq: { name: 'Textual Generation Quality (TGQ)', unit: 'score' },
    tea: { name: 'Textual Emotion Alignment (TEA)', unit: 'score' },
    lc: { name: 'Layout Consistency (LC)', unit: 'score' },
    hgq: { name: 'Holistic Generation Quality (HGQ)', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Model performance across evaluation metrics/, /Notes:\s*Results are reported/, 7000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9]+)\s*\([^)]+\)\s+(.+)$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const means = [...m[2].matchAll(/(\d+\.\d+)±\d+\.\d+/g)].map((x) => Number(x[1]));
      if (means.length !== 12) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: means[11],
        metrics: {
          vgq: means[0],
          vea: means[1],
          tgq: means[2],
          tea: means[3],
          lc: means[4],
          hgq: means[5],
        },
      });
    }
    if (rows.length < 14) throw new Error('MER-Bench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
