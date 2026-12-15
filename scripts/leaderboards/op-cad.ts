import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'op-cad',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/bai26a.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/bai26a/bai26a.pdf',
  terms: 'Table 5 from the Op-CAD paper in ICML 2026 (PMLR v306).',
  headline: 'Step-level Geometric Modeling (SGM) Pass@1 rate (0 to 1 scale).',
  stats: {
    sgmPass2: { name: 'SGM Pass@2', unit: 'score' },
    ssmPass1: { name: 'SSM Pass@1', unit: 'score' },
    ssmPass2: { name: 'SSM Pass@2', unit: 'score' },
    cfIou: { name: 'Chamfer-Fillet IoU', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Large-scale Models/, /Supervised Fine-Tuned Models/, 8000);
    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    return parsed.map((r) => {
      let model = r.label;
      let setting: string | undefined;
      if (/\(NoThinking\)$/i.test(model)) {
        model = model.replace(/\s*\(NoThinking\)$/i, '').trim();
        setting = 'Non-thinking';
      } else if (/\(Thinking\)$/i.test(model)) {
        model = model.replace(/\s*\(Thinking\)$/i, '').trim();
        setting = 'Thinking';
      }
      return {
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: r.nums[0],
        metrics: {
          sgmPass2: r.nums[1],
          ssmPass1: r.nums[5],
          ssmPass2: r.nums[6],
          cfIou: r.nums[10],
        },
      };
    });
  },
};

export default board;
