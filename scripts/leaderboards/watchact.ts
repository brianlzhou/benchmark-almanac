import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.26443';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'watchact',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from WatchAct (arXiv:2606.26443, Table 3), licensed under CC BY 4.0.',
  parts: {
    event_grounding: { name: 'Event Grounding Avg', group: 'Capabilities', unit: '%', better: 'higher' },
    procedural: { name: 'Procedural Reasoning Avg', group: 'Capabilities', unit: '%', better: 'higher' },
    implicit_intent: { name: 'Implicit Intent Inference Avg', group: 'Capabilities', unit: '%', better: 'higher' },
    episodic: { name: 'Episodic Reasoning Avg', group: 'Capabilities', unit: '%', better: 'higher' },
  },
  headline:
    'Overall symbolic-execution Plan Success Rate (Plan SR, %) on WatchAct video-to-plan reasoning across 14 manipulation tasks from Table 3 of arXiv:2606.26443, with the four capability group averages in parts. Higher is better. Human Performance baseline is excluded.',
  aliases: {
    'Qwen3-VL-235B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'InternVL3.5-241B': 'internvl3-5-241b-a28b',
    'Qwen3-VL-235B-Thinking': 'qwen3-vl-235b-a22b',
    'GPT-5.4': 'gpt-5-4',
    'Gemini-Robotics-ER-1.6': 'gemini-robotics-er-1-6',
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Main Results on Video-to-plan Reasoning/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5.4'),
    );
    if (!tbl) throw new Error('watchact: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (
        !model ||
        /^(Methods|Human|Open-source|Proprietary|Grounding|Act)/i.test(model) ||
        isRefRow(model)
      ) {
        continue;
      }
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 19) continue;
      rows.push({
        model,
        score: nums[18],
        metrics: {
          event_grounding: nums[5],
          procedural: nums[9],
          implicit_intent: nums[12],
          episodic: nums[17],
        },
      });
    }
    if (rows.length !== 6) throw new Error(`watchact: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
