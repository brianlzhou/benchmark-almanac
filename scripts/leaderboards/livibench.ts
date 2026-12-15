import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.15016';

const board: Leaderboard = {
  benchmark: 'livibench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY-NC-SA 4.0 (arXiv:2601.15016)',
  headline: 'Overall task accuracy (%) across 24 interactive livestream video understanding tasks (Table 1)',
  parts: {
    coarse: { name: 'Coarse-Grained Perception', group: 'Category', unit: '%', better: 'higher' },
    fine: { name: 'Fine-Grained Perception', group: 'Category', unit: '%', better: 'higher' },
    know: { name: 'Knowledge Reasoning', group: 'Category', unit: '%', better: 'higher' },
    reason: { name: 'General Reasoning', group: 'Category', unit: '%', better: 'higher' },
    livestream: { name: 'Livestream Interaction', group: 'Category', unit: '%', better: 'higher' },
  },
  aliases: {
    'Seed1.5-VL': 'seed-1-5-vl',
    'Doubao-Seed-1.6': 'doubao-seed-1-6',
    'LLaVA-Video-72B': 'llava-video-72b-qwen2',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'InternVL3-14B': 'internvl3-14b',
    'InternVL3-38B': 'internvl3-38b',
    'InternVL3-78B': 'internvl3-78b',
    'InternVL2-8B': 'internvl2-8b',
    'MiniCPM-v-26': 'minicpm-v-2-6',
    'LLaVA-Video-7B': 'llava-video-7b-qwen2',
    'MiniCPM-o-26': 'minicpm-o-2-6',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-9B': 'internvl3-9b',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 1:/i.test(t.caption) && /LiViBench/i.test(t.caption));
    if (!tbl) throw new Error('LiViBench Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source MLLMs$/i.test(heading)) open = true;
        else if (/^Proprietary MLLMs$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(Model|Proprietary MLLMs|Open-Source MLLMs)$/i.test(raw)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;

      // Paper does not specify 7B vs 32B for LLaVA-NeXT-Video
      const model = /^LLaVA-NeXT-Video$/i.test(raw) ? 'LLaVA-NeXT-Video (size unspecified)' : guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const keys = ['coarse', 'fine', 'know', 'reason', 'livestream'];
      keys.forEach((k, idx) => {
        const v = firstNum(r[idx + 2]);
        if (v !== undefined) metrics[k] = v;
      });

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model,
        score: overall,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
