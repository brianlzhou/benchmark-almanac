import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, leadNum, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/ServiceNow/context-is-key-forecasting';
const FEED = 'https://raw.githubusercontent.com/ServiceNow/context-is-key-forecasting/main/README.md';

export default {
  benchmark: 'context-is-key',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static official results table in the ServiceNow context-is-key-forecasting GitHub repository README (Apache-2.0, Williams et al., ICLR 2025).',
  headline: 'Average region-of-interest CRPS (RCPRS, lower is better) across all Context is Key forecasting tasks from the official repository README.',
  aliases: {
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Llama3-70B-Instruct': 'llama-3-70b',
    'Mixtral-8x7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
    'Qwen-2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen-2.5-0.5B-Instruct': 'qwen2-5-0-5b',
  },
  parts: {
    intemporal: 'Intemporal Information',
    historical: 'Historical Information',
    future: 'Future Information',
    covariate: 'Covariate Information',
    causal: 'Causal Information',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find((t) => /Average RCPRS/i.test(t[0]?.[1] ?? ''));
    if (!tbl) throw new Error('context-is-key: official results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const avg = leadNum(r[1]);
      if (!raw || avg === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      const m = raw.match(/^(Direct Prompt|LLMP)\s*-\s*(.+)$/);
      if (m) {
        setting = m[1];
        model = m[2].trim();
      }
      // Distinguish base models vs instruct when both appear in LLMP
      if (/^(?:Llama3-70B|Mixtral-8x7B|Qwen-2\.5-7B|Qwen-2\.5-0\.5B)$/i.test(model)) {
        model = `${model} (Base)`;
      } else {
        model = guardUndated(model);
      }
      const metrics: Record<string, number> = {};
      const p1 = leadNum(r[2]); if (p1 !== undefined) metrics.intemporal = p1;
      const p2 = leadNum(r[3]); if (p2 !== undefined) metrics.historical = p2;
      const p3 = leadNum(r[4]); if (p3 !== undefined) metrics.future = p3;
      const p4 = leadNum(r[5]); if (p4 !== undefined) metrics.covariate = p4;
      const p5 = leadNum(r[6]); if (p5 !== undefined) metrics.causal = p5;
      rows.push({ model, ...(setting ? { setting } : {}), score: avg, metrics });
    }
    if (rows.length < 15) throw new Error(`context-is-key: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
