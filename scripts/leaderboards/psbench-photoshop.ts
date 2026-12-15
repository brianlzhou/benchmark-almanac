// The source reports Overall SR separately for layer-related (LR) and non-layer-related (NLR) tasks. The headline is the unweighted mean of Overall LR and Overall NLR success rate, computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'psbench-photoshop',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/zhang26x.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/zhang26x/zhang26x.pdf',
  terms: 'Table 3 from the PSBench paper in ICML 2026 (PMLR v306).',
  headline: 'Mean overall task success rate across layer-related (LR) and non-layer-related (NLR) Photoshop tasks.',
  stats: {
    overallLr: { name: 'Overall Layer-Related SR', unit: '%' },
    overallNlr: { name: 'Overall Non-Layer-Related SR', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 3\.\s*Success rates \(SR, %\) of evaluated models on PSBench/, /Table 4\./, 8000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    return parsed.map((r) => {
      let model = r.label;
      let setting: string | undefined;
      if (/\(CUA mode\)$/i.test(model)) {
        model = model.replace(/\s*\(CUA mode\)$/i, '').trim();
        setting = 'CUA mode';
      }
      return {
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: round((r.nums[6] + r.nums[7]) / 2, 2),
        metrics: {
          overallLr: r.nums[6],
          overallNlr: r.nums[7],
        },
      };
    });
  },
};

export default board;
