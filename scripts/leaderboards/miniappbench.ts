// MiniAppBench evaluates interactive HTML application generation with a browser-based agentic evaluator.
// The official Hugging Face Space (MiniAppBench/Leaderboard) loads the test-split leaderboard on demand via
// its read-only Gradio /gradio_api/call/refresh endpoint, reporting overall pass rate (avg) and Easy/Mid/Hard splits.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://huggingface.co/spaces/MiniAppBench/Leaderboard';
const FEED = 'https://miniappbench-leaderboard.hf.space/gradio_api/call/refresh';

interface GradioTable {
  headers: string[];
  data: unknown[][];
}

const board: Leaderboard = {
  benchmark: 'miniappbench',
  url: URL,
  feed: FEED,
  terms: 'Public Hugging Face Space published by the MiniAppBench authors; upstream terms apply.',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty' },
    mid: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const req = await fetchJson<{ event_id: string }>(FEED, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ data: [] }),
    });
    if (!req.event_id) throw new Error('MiniAppBench Gradio refresh returned no event_id');
    const sse = await fetchText(`${FEED}/${encodeURIComponent(req.event_id)}`);
    const payload = sse.match(/event: complete\r?\ndata: ([^\n]+)/)?.[1];
    if (!payload) throw new Error('MiniAppBench Gradio refresh did not complete');
    const parsed = JSON.parse(payload) as [GradioTable];
    const table = parsed[0];
    if (!table?.headers || !Array.isArray(table.data)) throw new Error('MiniAppBench table payload missing');
    const col = (name: string) => table.headers.indexOf(name);
    const iModel = col('model_name');
    const iAvg = col('avg');
    const iEasy = col('easy');
    const iMid = col('mid');
    const iHard = col('hard');
    const iDate = col('submitted_at');
    if (iModel < 0 || iAvg < 0) throw new Error('MiniAppBench leaderboard columns changed');

    const rows: LeaderboardRow[] = [];
    for (const r of table.data) {
      const model = String(r[iModel] ?? '').trim();
      const score = Number(r[iAvg]);
      if (!model || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (const [k, idx] of [['easy', iEasy], ['mid', iMid], ['hard', iHard]] as const) {
        if (idx >= 0) {
          const v = Number(r[idx]);
          if (Number.isFinite(v)) metrics[k] = v;
        }
      }
      const rawDate = iDate >= 0 ? String(r[iDate] ?? '').trim() : '';
      const date = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : undefined;
      rows.push({
        model,
        score,
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 15);
  },
};

export default board;
