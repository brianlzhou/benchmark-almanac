import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTablesRaw, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.09611';

export default {
  benchmark: 'parabench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MMaDA-Parallel / ParaBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'Overall ParaBench score for thinking-aware multimodal generation models from Table 2, with all six text, image, and cross-modal alignment dimensions in parts.',
  parts: {
    textQual: { name: 'Text Quality', group: 'Dimension' },
    textAlign: { name: 'Text Alignment', group: 'Dimension' },
    imageCons: { name: 'Image Consistency', group: 'Dimension' },
    imageAlign: { name: 'Image Alignment', group: 'Dimension' },
    imageQual: { name: 'Image Quality', group: 'Dimension' },
    outputAlign: { name: 'Output Alignment', group: 'Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Main results on ParaBench/i.test(x.caption),
    );
    if (!t) throw new Error('parabench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(1)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source models \(Thinking-aware\)$/i.test(heading)) open = true;
        else if (/^Closed-source models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Open-source|Closed-source/i.test(raw)) continue;
      // Skip task-fine-tuned baselines marked with * / (tuned).
      if (/\*|\(tuned\)/i.test(raw)) continue;
      const overall = firstNum(r[7]);
      if (overall === undefined) continue;

      let model = raw;
      let setting: string | undefined;
      if (/^Bagel\s*\(w\/\s*think\)$/i.test(raw)) {
        model = 'BAGEL';
        setting = 'thinking';
      } else if (/^MMaDA-Parallel\s+w\/o\s+Para-RL$/i.test(raw)) {
        model = 'MMaDA-Parallel';
        setting = 'without Para-RL';
      } else if (/^MMaDA-Parallel\s+w\/\s+Para-RL$/i.test(raw)) {
        model = 'MMaDA-Parallel';
        setting = 'with Para-RL';
      }

      const metrics: Record<string, number> = {};
      const keys = ['textQual', 'textAlign', 'imageCons', 'imageAlign', 'imageQual', 'outputAlign'];
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: round(overall, 2),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`parabench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
