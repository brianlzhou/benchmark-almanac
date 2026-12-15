// TituLLMs Bangla Evaluation Suite evaluates Bangla language understanding across five benchmarks: BN MMLU, BoolQ, CSQA, OBQA, and PIQA.
// Table 3 of the benchmark-introducing TituLLMs paper publishes 0-shot and 5-shot accuracy across all five datasets for 17 open-weight and baseline models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2502.11187';

const ALIAS: Record<string, string> = {
  'Llama-3.2-1b': 'Llama 3.2 1B',
  'Llama-3.2-3b': 'Llama 3.2 3B',
  'Gemma-2-2b': 'Gemma 2 2B',
  'Qwen-2.5-0.5b': 'Qwen2.5 0.5B',
  'Qwen-2.5-1.5b': 'Qwen2.5 1.5B',
  'SmolLM2-135m': 'SmolLM2 135M',
  'SmolLM2-360m': 'SmolLM2 360M',
  'SmolLM2-1.7b': 'SmolLM2 1.7B',
  'BLOOM-560m': 'BLOOM 560M',
  'BLOOM-1b1': 'BLOOM 1.1B',
  'BLOOM-1b7': 'BLOOM 1.7B',
  'BLOOM-3b': 'BLOOM 3B',
};

const TASKS = ['bn_mmlu', 'boolq', 'csqa', 'obqa', 'piqa'] as const;

const board: Leaderboard = {
  benchmark: 'titullms-bangla-evaluation-suite',
  static: 'paper',
  url: 'https://arxiv.org/abs/2502.11187',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2502.11187 with robots.txt allowing HTML access.',
  headline: 'Mean accuracy (%) across all 5 Bangla benchmarks (BN MMLU, BoolQ, CSQA, OBQA, PIQA) in Table 3',
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      tbl => tbl[0]?.includes('BN MMLU') && tbl[0]?.includes('BoolQ') && tbl[0]?.includes('PIQA'),
    );
    if (!t) throw new Error('TituLLMs Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rawModel = (r[0] ?? '').trim();
      const shot = (r[1] ?? '').trim();
      if (!rawModel || !shot) continue;
      const vals = r.slice(2, 7).map(num);
      if (vals.some(v => v === undefined)) continue;
      const pcts = (vals as number[]).map(v => Math.round(v * 10000) / 100);
      const score = Math.round((pcts.reduce((a, b) => a + b, 0) / pcts.length) * 100) / 100;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < TASKS.length; i++) metrics[TASKS[i]] = pcts[i];
      rows.push({
        model: ALIAS[rawModel] ?? rawModel,
        setting: `${shot}-shot`,
        score,
        metrics,
      });
    }
    return checked(rows);
  },
};

export default board;
