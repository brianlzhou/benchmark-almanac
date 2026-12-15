import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2604.24300';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'GPT-5.2': 'gpt-5-2',
  'Gemini 3 Flash': 'gemini-3-flash',
  'Gemini 3 Pro': 'gemini-3-pro',
  'Qwen3-VL-8B-Instruct': 'qwen3-vl-8b-instruct',
  'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
  'InternVL3.5-8B': 'internvl3-5-8b',
  'InternVL3.5-38B': 'internvl3-5-38b',
  'LLaVA-Video-7B-Qwen2': 'llava-video-7b-qwen2',
  'LLaVA-Video-72B-Qwen2': 'llava-video-72b-qwen2',
};

export default {
  benchmark: 'revsi',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms: 'Static paper results from ReVSI (arXiv:2604.24300, Table 3), licensed under CC BY 4.0.',
  parts: {
    obj_cnt: { name: 'Object Counting', group: 'Numerical', unit: '%', better: 'higher' },
    abs_dist: { name: 'Absolute Distance', group: 'Numerical', unit: '%', better: 'higher' },
    obj_size: { name: 'Object Size', group: 'Numerical', unit: '%', better: 'higher' },
    room_size: { name: 'Room Size', group: 'Numerical', unit: '%', better: 'higher' },
    rel_dist: { name: 'Relative Distance', group: 'Multiple-Choice', unit: '%', better: 'higher' },
    rel_dir: { name: 'Relative Direction', group: 'Multiple-Choice', unit: '%', better: 'higher' },
    route_plan: { name: 'Route Planning', group: 'Multiple-Choice', unit: '%', better: 'higher' },
  },
  headline:
    'Overall accuracy (%) across all seven spatial reasoning tasks on ReVSI for zero-shot proprietary and open-source VLMs from Table 3 of arXiv:2604.24300. Higher is better.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Evaluations on ReVSI/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5.2'),
    );
    if (!tbl) throw new Error('revsi: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Method|Baseline|Chance|Proprietary Models|Open-Source Models)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      // Columns: Method | Frames | Obj.Cnt | Abs.Dist | Obj.Size | Room.Size | Rel.Dist | Rel.Dir | Route.Plan | Avg.
      // Each score cell is formatted "ReVSI (VSI-Bench)"; firstNum extracts the ReVSI value.
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 8) continue;
      const [objCnt, absDist, objSize, roomSize, relDist, relDir, routePlan, avg] = nums;
      const frames = (r[1] ?? '').trim();
      rows.push({
        model: raw,
        score: avg,
        ...(frames ? { setting: `${frames} frames`.replace(/\s*FPS frames$/i, ' FPS') } : {}),
        metrics: {
          obj_cnt: objCnt,
          abs_dist: absDist,
          obj_size: objSize,
          room_size: roomSize,
          rel_dist: relDist,
          rel_dir: relDir,
          route_plan: routePlan,
        },
      });
    }
    if (rows.length !== 9) {
      throw new Error(`revsi: expected 9 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
