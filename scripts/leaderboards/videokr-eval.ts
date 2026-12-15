import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.05259';

const board: Leaderboard = {
  benchmark: 'videokr-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 3 from the VideoKR paper (arXiv:2606.05259). Each model is kept at its canonical Table 3 frame budget (128 frames for Qwen2.5-VL-7B-Instruct and VideoKR when both 16-frame and 128-frame runs are shown), with input frame count recorded in stats.',
  headline: 'Accuracy (%) on the 2,000-question VideoKR-Eval benchmark from Table 3.',
  stats: {
    frames: { name: 'Input Frames', unit: 'count', note: 'Input video frames sampled per question in Table 3' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /video reasoning/i.test(t.caption));
    if (!t3) throw new Error('videokr-eval: Table 3 not found');

    const byModel = new Map<string, { frames: number; row: LeaderboardRow }>();
    let baseTag = '';
    for (const r of t3.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /Closed-source|Other Models|as Base Model/i.test(raw)) continue;
      const frames = firstNum(r[2]);
      const score = firstNum(r[10]);
      if (score === undefined) continue;

      if (/^Qwen2\.5-VL-7B-Instruct$/i.test(raw)) baseTag = 'Qwen2.5-VL-7B';
      else if (/^Qwen3-VL-8B-Instruct$/i.test(raw)) baseTag = 'Qwen3-VL-8B';

      let model = guardSnapshot(raw);
      if (baseTag && /^(?:Video-R1|VideoRFT|VideoAuto-R1|OneThinker|VideoKR\b)/i.test(raw)) {
        model = `${raw} (${baseTag})`;
      }

      const fCount = frames !== undefined ? Math.round(frames) : 0;
      const row: LeaderboardRow = {
        model,
        score: round(score),
        ...(frames !== undefined ? { metrics: { frames: fCount } } : {}),
      };
      const key = model.toLowerCase();
      const prev = byModel.get(key);
      if (!prev || fCount >= prev.frames) {
        byModel.set(key, { frames: fCount, row });
      }
    }
    return [...byModel.values()].map((x) => x.row);
  },
};

export default board;
