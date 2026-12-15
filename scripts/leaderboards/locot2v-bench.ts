import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.26412';

const MODEL_MAP: Record<string, string> = {
  'Sora2': 'Sora 2',
};

export default {
  benchmark: 'locot2v-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LoCoT2V-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'Overall long-form text-to-video generation score (0 to 100 scale) on LoCoT2V-Bench from Table 2, with the five major evaluation dimensions in parts.',
  parts: {
    perceptualQuality: { name: 'Perceptual Quality', group: 'Dimension' },
    textVideoAlign: { name: 'Text-Video Alignment', group: 'Dimension' },
    temporalQuality: { name: 'Temporal Quality', group: 'Dimension' },
    herd: { name: 'HERD', group: 'Dimension' },
    dynamicQuality: { name: 'Dynamic Quality', group: 'Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\s*:/i.test(x.caption) && /five major dimensions/i.test(x.caption));
    if (!t) throw new Error('locot2v-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').replace(/\s*\([^)]*\d{4}[^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
      if (!raw || isRefRow(raw) || /^(?:Multi-prompt|Direct Input)/i.test(raw)) continue;
      const avg = firstNum(r[11]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['perceptualQuality', 1],
        ['textVideoAlign', 4],
        ['temporalQuality', 8],
        ['herd', 9],
        ['dynamicQuality', 10],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`locot2v-bench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
