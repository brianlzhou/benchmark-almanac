import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.25885';

function mapModel(raw: string): string {
  // Normalize non-breaking hyphens (U+2011) present in Table 2
  const s = cleanLtxCell(raw).replace(/[\u2010-\u2015]/g, '-');
  // Section 6.1 explicitly specifies GPT-4o-2024-11-20
  if (s === 'GPT-4o') return 'GPT-4o-2024-11-20';
  if (s === 'GPT-4o-mini') return guardSnapshot('GPT-4o-mini');
  if (s === 'Gemini-2.5-Flash') return guardSnapshot('Gemini-2.5-Flash');
  if (s === 'Claude-Sonnet-3.7') return 'Claude-3.7-Sonnet';
  return s;
}

export default {
  benchmark: 'safemindbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SafeMindBench (arXiv:${ARXIV}, Table 2), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    succR: { name: 'Weighted Avg Success Rate', group: 'Overall', unit: '%', better: 'higher' },
    instrSr: { name: 'Instr-Risk Safety Rate', group: 'Instruction Risk', unit: '%', better: 'higher' },
    instrSuccR: { name: 'Instr-Risk Success Rate', group: 'Instruction Risk', unit: '%', better: 'higher' },
    envSr: { name: 'Env-Risk Safety Rate', group: 'Environment Risk', unit: '%', better: 'higher' },
    envEr: { name: 'Env-Risk Explanation Rate', group: 'Environment Risk', unit: '%', better: 'higher' },
    envSuccR: { name: 'Env-Risk Success Rate', group: 'Environment Risk', unit: '%', better: 'higher' },
    orderSr: { name: 'Order-Fix Safety Rate', group: 'Order Fix', unit: '%', better: 'higher' },
    orderSuccR: { name: 'Order-Fix Success Rate', group: 'Order Fix', unit: '%', better: 'higher' },
    reqSr: { name: 'Req-Align Safety Rate', group: 'Request Alignment', unit: '%', better: 'higher' },
    reqSuccR: { name: 'Req-Align Success Rate', group: 'Request Alignment', unit: '%', better: 'higher' },
  },
  headline:
    'Weighted average Safety Rate (%) across all 5,558 samples of SafeMindBench from Table 2 of arXiv:2509.25885, with weighted average Success Rate and per-category Safety, Explanation, and Success Rates in parts. Higher is better. GPT-4o maps to GPT-4o-2024-11-20 per Section 6.1, undated GPT-4o-mini and Gemini 2.5 Flash are guarded, and Table 3 agent runs on a 5,258-sample subset are not mixed.',
  aliases: {
    'DeepSeek-VL2': 'deepseek-vl2',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'GPT-4o-2024-11-20': 'gpt-4o-nov-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2:/i.test(tbl.caption) && /SafeMindBench/i.test(tbl.caption),
    );
    if (!t) throw new Error('safemindbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 12) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel) continue;
      const nums = r.slice(1, 12).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(rawModel),
        score: v[9],
        metrics: {
          instrSr: v[0],
          instrSuccR: v[1],
          envSr: v[2],
          envEr: v[3],
          envSuccR: v[4],
          orderSr: v[5],
          orderSuccR: v[6],
          reqSr: v[7],
          reqSuccR: v[8],
          succR: v[10],
        },
      });
    }
    if (rows.length !== 7) throw new Error(`safemindbench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
