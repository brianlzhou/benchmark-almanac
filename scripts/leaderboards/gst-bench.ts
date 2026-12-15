import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.05747';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3-Pro': 'Gemini 3 Pro Preview',
  'LLaVA-OV-1.5-4B': 'LLaVA-OneVision-1.5-4B',
  'LLaVA-OV-1.5-8B': 'LLaVA-OneVision-1.5-8B',
};

function meanOf(nums: Array<number | undefined>): number | undefined {
  const valid = nums.filter((n): n is number => n !== undefined);
  return valid.length === nums.length ? round2(valid.reduce((a, b) => a + b, 0) / valid.length) : undefined;
}

const leaderboard: Leaderboard = {
  benchmark: 'gst-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall average score (%) across 12 egocentric spatial reasoning sub-metrics for zero-shot VLMs (Table 1)',
  terms: `Scores parsed from Table 1 of the GST-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0). Excludes baselines and the GST-Train fine-tuned checkpoint.`,
  parts: {
    objectLoc: { name: 'Object Localization', note: 'Mean of six object localization sub-metrics (%)' },
    selfLoc: { name: 'Self Localization', note: 'Mean of position and orientation accuracy (%)' },
    sceneStruct: { name: 'Scene Structure', note: 'Mean of four top-down scene and trajectory accuracies (%)' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+1\b/i.test(tbl.caption) && tbl.rows.some((r) => /Object Localization/i.test(r.join(' '))));
    if (!t) throw new Error('gst-bench: Table 1 not found');

    const out: LeaderboardRow[] = [];
    let stop = false;
    for (const r of t.rows) {
      if (r.length < 14) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw) continue;
      if (/^(Baseline|Ours|Random Guessing|Human Level)/i.test(raw)) {
        stop = true;
        continue;
      }
      if (stop) continue;
      if (/^(Method|Proprietary|Open-Source|Embodied)/i.test(raw)) continue;
      if (/fine-?tuned/i.test(raw)) continue;

      const avg = firstNum(r[13] ?? '');
      if (avg === undefined) continue;

      const objMean = meanOf([1, 2, 3, 4, 5, 6].map((i) => firstNum(r[i] ?? '')));
      const selfMean = meanOf([7, 8].map((i) => firstNum(r[i] ?? '')));
      const sceneMean = meanOf([9, 10, 11, 12].map((i) => firstNum(r[i] ?? '')));
      const metrics: Record<string, number> = {};
      if (objMean !== undefined) metrics.objectLoc = objMean;
      if (selfMean !== undefined) metrics.selfLoc = selfMean;
      if (sceneMean !== undefined) metrics.sceneStruct = sceneMean;

      out.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw, 'GST-Bench'),
        score: round2(avg),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
