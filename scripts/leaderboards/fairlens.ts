import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Ovis2.5|9B': 'Ovis2.5-9B',
  'InternVL3|9B': 'InternVL3-9B',
  'Qwen2.5-VL|7B': 'Qwen2.5-VL-7B-Instruct',
  'GPT-5.2-reasoning|-': 'GPT-5.2',
  'Qwen3-VL|8B': 'Qwen3-VL-8B-Instruct',
  'CogVLM|19B': 'CogVLM-19B',
  'LLaVA-1.6|7B': 'LLaVA-1.6-7B',
  'Llama-3.2-Vision|11B': 'Llama-3.2-11B-Vision-Instruct',
};

const board: Leaderboard = {
  benchmark: 'fairlens',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.01691',
  feed: 'https://arxiv.org/html/2609.01691',
  terms: 'Table 2 from the FairLens paper (arXiv:2609.01691, CC BY 4.0).',
  headline: 'Closed-ended soundness score averaged across hiring, legal, and healthcare high-stakes demographic fairness evaluations.',
  stats: {
    oeBiasRate: { name: 'Open-Ended Bias Rate', unit: '%', better: 'lower' },
    parityGap: { name: 'Demographic Parity Gap', unit: '%', better: 'lower' },
    assocRate: { name: 'Demographic Association Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.01691');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /high-stakes domains/i.test(t.caption));
    if (!tbl) throw new Error('FairLens Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      const sz = r[1]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const sound = firstNum(r[2]);
      const parityGap = firstNum(r[3]);
      const assocRate = firstNum(r[4]);
      const oeBias = firstNum(r[6]);
      if (sound === undefined) continue;
      const key = name + '|' + sz;
      const mapped = MODEL_MAP[key] ?? guardSnapshot(name);
      rows.push({
        model: mapped,
        ...(/^\d+(?:\.\d+)?B$/.test(sz) ? { params: Number(sz.slice(0, -1)) } : {}),
        ...(name === 'GPT-5.2-reasoning' ? { setting: 'Reasoning' } : {}),
        score: sound,
        metrics: {
          ...(oeBias !== undefined ? { oeBiasRate: oeBias } : {}),
          ...(parityGap !== undefined ? { parityGap } : {}),
          ...(assocRate !== undefined ? { assocRate } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
