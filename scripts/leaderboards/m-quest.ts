import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2603.03315';

const board: Leaderboard = {
  benchmark: 'm-quest',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2603.03315)',
  headline: 'Overall accuracy (%) across all 609 meme semantics and toxicity questions (Table 2)',
  parts: {
    groupTR: { name: 'Grouped per Meme (T+R)', group: 'Evaluation View', unit: '%', better: 'higher' },
    toxicityOnly: { name: 'Toxicity Only', group: 'Dimension', unit: '%', better: 'higher' },
    reasoningOnly: { name: 'Reasoning Only', group: 'Dimension', unit: '%', better: 'higher' },
    macroAvg: { name: 'Macro Average', group: 'Evaluation View', unit: '%', better: 'higher' },
  },
  aliases: {
    'BLIP2-Flan-T5-xl': 'blip2-flan-t5-xl',
    'InstructBLIP-Vicuna-7B': 'instructblip-vicuna-7b',
    'Pixtral-12B': 'pixtral-12b',
    'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 2/i.test(t.caption) && /M-QUEST/i.test(t.caption));
    if (!tbl) throw new Error('M-QUEST Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^VLMs$/i.test(raw)) continue;
      const all = firstNum(r[1]);
      if (all === undefined) continue;

      // Paper does not specify 7B vs 13B for LLaVA-v1.5 or LLaVA-v1.6-Vicuna
      let model = raw;
      if (/^LLaVA-v1\.5$/i.test(raw)) model = 'LLaVA-v1.5 (size unspecified)';
      else if (/^LLaVA-v1\.6-Vicuna$/i.test(raw)) model = 'LLaVA-v1.6-Vicuna (size unspecified)';

      const metrics: Record<string, number> = {};
      const g = firstNum(r[2]);
      const tOnly = firstNum(r[3]);
      const rOnly = firstNum(r[4]);
      const macro = firstNum(r[5]);
      if (g !== undefined) metrics.groupTR = g;
      if (tOnly !== undefined) metrics.toxicityOnly = tOnly;
      if (rOnly !== undefined) metrics.reasoningOnly = rOnly;
      if (macro !== undefined) metrics.macroAvg = macro;

      rows.push({
        model,
        score: all,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
