import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.03095';

const MODEL_MAP: Record<string, string> = {
  'Qwen-3-14B': 'Qwen3-14B',
  'Llama-4-Scout-17B-16E': 'Llama 4 Scout',
  'Gemini Flash 2.5': 'Gemini 2.5 Flash (VIVID unspecified)',
};

const leaderboard: Leaderboard = {
  benchmark: 'vivid',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Mean LLM-judge explanation quality score across 1,636 Vietnamese idioms and proverbs, scaled from 0 to 5 to % (Table 3)',
  terms: `Scores parsed from Table 3 of the VIVID paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    love: { name: 'Love', note: 'Love category score scaled from 0 to 5 to %' },
    virtues: { name: 'Virtues', note: 'Virtues category score scaled from 0 to 5 to %' },
    criticism: { name: 'Criticism', note: 'Criticism category score scaled from 0 to 5 to %' },
    workAndNature: { name: 'Work & Nature', note: 'Work and nature category score scaled from 0 to 5 to %' },
    society: { name: 'Society', note: 'Society category score scaled from 0 to 5 to %' },
    lifeLessons: { name: 'Life Lessons', note: 'Life lessons category score scaled from 0 to 5 to %' },
    others: { name: 'Others', note: 'Other themes score scaled from 0 to 5 to %' },
  },
  stats: {
    rawScore: { name: 'Raw Score (0-5)', note: 'Unscaled GPT-4.1 judge mean score on 0 to 5 rubric', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+3\b/i.test(tbl.caption) && tbl.rows.some((r) => /Life Lessons/i.test(r.join(' '))));
    if (!t) throw new Error('vivid: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 11) continue;
      const raw = cleanModel(r[1] ?? '');
      const prompt = (r[2] ?? '').trim().toLowerCase();
      if (!raw || /^model$/i.test(raw) || !/^(zero-shot|few-shot)$/.test(prompt)) continue;
      const avg = firstNum(r[10] ?? '');
      if (avg === undefined) continue;

      const model = MODEL_MAP[raw] ?? guardSnapshot(raw, 'VIVID');
      const metrics: Record<string, number> = { rawScore: round2(avg) };
      const cols: Array<[number, string]> = [
        [3, 'love'],
        [4, 'virtues'],
        [5, 'criticism'],
        [6, 'workAndNature'],
        [7, 'society'],
        [8, 'lifeLessons'],
        [9, 'others'],
      ];
      for (const [idx, key] of cols) {
        const v = firstNum(r[idx] ?? '');
        if (v !== undefined) metrics[key] = round2(v * 20);
      }

      out.push({
        model,
        setting: prompt,
        score: round2(avg * 20),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
