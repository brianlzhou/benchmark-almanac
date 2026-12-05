import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { numeric } from '../lib/boards/west-flagships.ts';
const feed = 'https://raw.githubusercontent.com/WildEval/ZeroEval/main/result_dirs/summary.json';
export default {
  benchmark: 'zeroeval', url: 'https://huggingface.co/spaces/allenai/ZeroEval', feed,
  terms: 'Public results published by WildEval under its repository license.',
  parts: { mmluRedux: 'MMLU-Redux', zebraLogic: 'ZebraLogic', crux: 'CRUX', mathL5: 'MATH Level 5' },
  async fetch() {
    const data = await fetchJson<Record<string, unknown>[]>(feed);
    if (!data.length) throw new Error('ZeroEval results missing');
    return data.map(r => ({ model: String(r.Model), score: numeric(r.Average), metrics: {
      mmluRedux: numeric(r['MMLU<br/>-Redux']), zebraLogic: numeric(r.ZebraLogic),
      crux: numeric(r.CRUX), mathL5: numeric(r['MATH<br/>-L5']),
    } }));
  },
} satisfies Leaderboard;
