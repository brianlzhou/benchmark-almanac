import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.31557';

const BACKBONE_MAP: Record<string, string> = {
  'qwen3-vl (8b)': 'Qwen3-VL-8B',
  'internvl 3.5 (8b)': 'InternVL3.5-8B',
  'molmo 2 (8b)': 'Molmo2-8B',
};

const board: Leaderboard = {
  benchmark: 'egostream',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 6 semantic macro-average streaming VideoQA accuracy (%) across three 8B MLLM backbones paired with four intra-frame streaming memory-management policies under identical budgets.',
  harnesses: 'system',
  parts: {
    spat: { name: 'Spatial', unit: '%', better: 'higher' },
    temp: { name: 'Temporal', unit: '%', better: 'higher' },
    detl: { name: 'Detail', unit: '%', better: 'higher' },
    evnt: { name: 'Event', unit: '%', better: 'higher' },
    soc: { name: 'Social', unit: '%', better: 'higher' },
    caus: { name: 'Causal', unit: '%', better: 'higher' },
    pros: { name: 'Prospective', unit: '%', better: 'higher' },
  },
  stats: {
    temporalAvg: { name: 'Temporal Regime Avg', unit: '%', better: 'higher' },
    procTimeSec: { name: 'Processing Time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t6 = tables.find((t) => /^Table\s*6\b/i.test(t.caption.trim()));
    if (!t6) throw new Error('egostream: Table 6 not found');

    const out: LeaderboardRow[] = [];
    let currentBackbone = '';
    for (const r of t6.rows.slice(2)) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (c0 && !c1 && !firstNum(r[2])) {
        currentBackbone = BACKBONE_MAP[c0.toLowerCase()] ?? c0;
        continue;
      }
      if (!currentBackbone || !c1) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const keys = ['spat', 'temp', 'detl', 'evnt', 'soc', 'caus', 'pros'] as const;
      keys.forEach((k, i) => {
        const v = firstNum(r[3 + i]);
        if (v !== undefined) metrics[k] = v;
      });
      const temporalAvg = firstNum(r[10]);
      const procTimeSec = firstNum(r[18]);
      if (temporalAvg !== undefined) metrics.temporalAvg = temporalAvg;
      if (procTimeSec !== undefined) metrics.procTimeSec = procTimeSec;

      out.push({
        model: currentBackbone,
        harness: c1,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
