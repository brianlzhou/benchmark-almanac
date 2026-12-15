import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.09606';

// Table C18 lists exact HF checkpoints for open-weight models; Table C19 shows bare undated
// API aliases ("gpt-4o", "gemini-2.5-pro", "gemini-2.5-flash") for those three closed models,
// so guardSnapshot() isolates them. SpaceVista-7B (Ours) is the authors' fine-tuned model.
const MODEL_MAP: Record<string, string> = {
  'Internvl3.5-38B': 'InternVL3.5-38B',
  'Internvl3.5-14B': 'InternVL3.5-14B',
  'Internvl3-78B': 'InternVL3-78B',
  'Internvl3-38B': 'InternVL3-38B',
  'GLM-4.1V-Thinking': 'GLM-4.1V-9B-Thinking',
  'Qwen2.5VL-72B': 'Qwen2.5-VL-72B',
  'Qwen2.5VL-32B': 'Qwen2.5-VL-32B',
  'LLAVA-Onevision-72B': 'LLaVA-OneVision-72B',
  'LLAVA-Onevision-7B': 'LLaVA-OneVision-7B',
};

export default {
  benchmark: 'spacevista-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpaceVista-Bench (arXiv:${ARXIV}, CC BY 4.0) HTML Table 5.`,
  headline:
    'Overall all-scale spatial reasoning accuracy (%) across Tiny, Tabletop, Indoor, and Outdoor video scenes in Table 5, with per-scale accuracies in parts.',
  aliases: {
    'GLM-4.5V': 'glm-4-5v',
    'GLM-4.1V-9B-Thinking': 'glm-4-1v-9b-thinking',
    'LLaVA-OneVision-72B': 'llava-onevision-72b',
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
  },
  parts: {
    tiny: { name: 'Tiny', group: 'Scene Scale' },
    tabletop: { name: 'Tabletop', group: 'Scene Scale' },
    indoor: { name: 'Indoor', group: 'Scene Scale' },
    outdoor: { name: 'Outdoor', group: 'Scene Scale' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*5\b/i.test(x.caption) && /SpaceVista-Bench leaderboard/i.test(x.caption),
    );
    if (!t) throw new Error('spacevista-bench: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(Closed-sourced|Open-Source)/i.test(raw)) continue;

      const tiny = firstNum(r[1]);
      const tabletop = firstNum(r[2]);
      const indoor = firstNum(r[3]);
      const outdoor = firstNum(r[4]);
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      if (tiny !== undefined) metrics.tiny = tiny;
      if (tabletop !== undefined) metrics.tabletop = tabletop;
      if (indoor !== undefined) metrics.indoor = indoor;
      if (outdoor !== undefined) metrics.outdoor = outdoor;

      const cleanName = /^SpaceVista/i.test(raw) ? 'SpaceVista-7B' : (MODEL_MAP[raw] ?? raw);
      rows.push({
        model: guardSnapshot(cleanName),
        score: overall,
        metrics,
      });
    }

    if (rows.length < 20) throw new Error(`spacevista-bench: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
