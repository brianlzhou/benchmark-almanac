import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.07071';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'LLaVA-Video-7B': 'llava-video-7b-qwen2',
  'LLaVA-Video-72B': 'llava-video-72b-qwen2',
  'VideoChat-Flash-7B': 'videochat-flash-qwen2-7b-res448',
  'InternVL3.5-8B': 'internvl3-5-8b',
  'InternVL3.5-14B': 'internvl3-5-14b',
  'InternVL3.5-38B': 'internvl3-5-38b',
  'Mimo-VL-7B-RL': 'mimo-vl-7b-rl',
  'Qwen2.5VL-7B': 'qwen2-5-vl-7b',
  'Qwen2.5VL-32B': 'qwen2-5-vl-32b',
  'Qwen2.5VL-72B': 'qwen2-5-vl-72b',
  'Qwen3VL-8B': 'qwen3-vl-8b-instruct',
  'Qwen3VL-32B': 'qwen3-vl-32b-instruct',
  'Qwen3VL-8B-Thinking': 'qwen3-vl-8b-thinking',
  'Qwen3VL-32B-Thinking': 'qwen3-vl-32b-thinking',
  'GPT-5': 'gpt-5',
};

export default {
  benchmark: 'virtuebench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from VirTueBench (arXiv:2603.07071, Table 1), arXiv perpetual non-exclusive license.',
  parts: {
    frames_64: { name: 'Overall Accuracy (64 frames)', group: 'Frame Budgets', unit: '%', better: 'higher' },
    frames_256: { name: 'Overall Accuracy (256 frames)', group: 'Frame Budgets', unit: '%', better: 'higher' },
  },
  headline:
    'Overall accuracy (%) at the 128-frame sampling budget (the highest budget evaluated across all 25 models) from Table 1 of VirTueBench (arXiv:2603.07071), with 64-frame and 256-frame accuracies in parts. Higher is better. Qwen3VL-8B and Qwen3VL-32B Instruct rows are paired directly against explicit -Thinking rows. Undated GPT-4o and Gemini-2.5-Flash snapshots and RL-tuned InternVL3.5 variants remain unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 1\s*:\s*Quantitative results across different frame sampling levels/i.test(
          t.caption,
        ) && t.rows.some((r) => r[0] === 'GPT-5'),
    );
    if (!tbl) throw new Error('virtuebench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (
        !raw ||
        /^(Models|Overall|Open-source Models|Closed-source Commercial)/i.test(raw) ||
        isRefRow(raw)
      ) {
        continue;
      }
      // Columns: [1]=64f Overall, [2]=64f P/R, [3]=128f Overall, [4]=128f P/R, [5]=256f Overall
      const f64 = firstNum(r[1]);
      const f128 = firstNum(r[3]);
      const f256 = firstNum(r[5]);
      if (f64 === undefined || f128 === undefined) continue;
      const model = KNOWN[raw] ? raw : guardSnapshot(raw);
      const metrics: Record<string, number> = { frames_64: f64 };
      if (f256 !== undefined) metrics.frames_256 = f256;
      rows.push({
        model,
        score: f128,
        metrics,
      });
    }
    if (rows.length !== 25) throw new Error(`virtuebench: expected 25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
