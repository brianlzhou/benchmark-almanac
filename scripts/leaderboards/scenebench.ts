// SceneBench (arXiv:2603.27259, Table 2): long-video scene-level multimodal understanding benchmark
// across six tasks (Title Prediction, Comment Prediction, Clip QA, Scene QA, SceneQA-Audio, I-VQA).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2603.27259';

function cleanModel(raw: string): string {
  const s = raw
    .replace(/\s*\[\s*\d+(?:\s*,\s*\d+)*\s*\]\s*/g, '')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  if (/^Gemini 2\.5 Flash-Lite$/i.test(s)) return `${s} (snapshot unspecified)`;
  return s;
}

const board: Leaderboard = {
  benchmark: 'scenebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2603.27259',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Overall average accuracy (%) across six scene-level video understanding tasks from Table 2.',
  parts: {
    titlePred: 'Title Prediction',
    commPred: 'Comment Prediction',
    clipQa: 'Clip QA',
    sceneQa: 'Scene QA',
    sceneQaAudio: 'SceneQA-Audio',
    iVqa: 'I-VQA',
  },
  aliases: {
    'LLaVA-OneVision-7B': 'llava-onevision-7b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'VideoLLaMA2-7B': 'videollama2-7b',
    'VideoLLaMA3-7B': 'videollama3-7b',
    'MiniCPM-V4.5': 'minicpm-v-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = flatPaperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 20 &&
          t[0]?.length === 10 &&
          t[0]?.[0] === 'Method' &&
          /Title Pred/i.test(t[0]?.[3] ?? '') &&
          /I-VQA/i.test(t[0]?.[8] ?? ''),
      );
    if (!tbl) throw new Error('SceneBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      if (r[0] === r[1] && r[0] === r[9]) continue;
      const model = cleanModel(r[0] ?? '');
      const avg = num(r[9]);
      if (!model || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const tp = num(r[3]); if (tp !== undefined) metrics.titlePred = tp;
      const cp = num(r[4]); if (cp !== undefined) metrics.commPred = cp;
      const cq = num(r[5]); if (cq !== undefined) metrics.clipQa = cq;
      const sq = num(r[6]); if (sq !== undefined) metrics.sceneQa = sq;
      const sqa = num(r[7]); if (sqa !== undefined) metrics.sceneQaAudio = sqa;
      const iv = num(r[8]); if (iv !== undefined) metrics.iVqa = iv;
      rows.push({ model, score: avg, metrics });
    }
    return checked(rows, 19);
  },
};

export default board;
