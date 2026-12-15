import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.01942';

const MODEL_MAP: Record<string, string> = {
  'LTX-2.3-22B': 'LTX-2.3',
  'Veo-3.1-Fast': 'Veo 3.1 Fast',
  'Kling-3.0': 'Kling 3.0',
  'Wan-2.2-14B': 'Wan-2.2-14B',
};

// The 7 visual/cultural/semantic columns evaluated across all 7 models (excluding Audio col 5)
const SEVEN_COLS: Array<[number, string]> = [
  [2, 'alignment'],
  [3, 'consistency'],
  [4, 'textRendering'],
  [6, 'subject'],
  [7, 'action'],
  [8, 'realism'],
  [9, 'visualQuality'],
];

const leaderboard: Leaderboard = {
  benchmark: 'culturevidbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Mean Gemini-3.1-Pro MLLM score (%) across the seven visual and cultural dimensions evaluated on all models (Table 1)',
  terms: `Scores parsed from Table 1 of the CultureVidBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    alignment: { name: 'Alignment', note: 'Cultural faithfulness alignment MLLM score (%)' },
    consistency: { name: 'Consistency', note: 'Cultural faithfulness consistency MLLM score (%)' },
    textRendering: { name: 'Text Rendering', note: 'Cultural text rendering MLLM score (%)' },
    subject: { name: 'Subject', note: 'Semantic adherence subject MLLM score (%)' },
    action: { name: 'Action', note: 'Semantic adherence action MLLM score (%)' },
    realism: { name: 'Realism', note: 'Perceptual realism MLLM score (%)' },
    visualQuality: { name: 'Visual Quality', note: 'Perceptual visual quality MLLM score (%)' },
  },
  stats: {
    humanAvg: { name: 'Human Avg', note: 'Human evaluation seven-dimension mean score (%)', unit: '%', better: 'higher' },
    audioAlignment: { name: 'Audio Alignment', note: 'MLLM audio alignment score for audio-capable models (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+1\b/i.test(tbl.caption) && tbl.rows.some((r) => /Cultural Faithfulness/i.test(r.join(' '))));
    if (!t) throw new Error('culturevidbench: Table 1 not found');

    const humanAvgByModel = new Map<string, number>();
    const out: LeaderboardRow[] = [];
    let evaluator = '';

    for (const r of t.rows) {
      if (r.length < 10) continue;
      const evCell = (r[0] ?? '').trim();
      if (/^Human$/i.test(evCell)) evaluator = 'human';
      else if (/MLLM/i.test(evCell)) evaluator = 'mllm';

      const raw = cleanModel(r[1] ?? '');
      if (!raw || /^(models|open-source|proprietary)/i.test(raw)) continue;

      const vals = SEVEN_COLS.map(([idx]) => firstNum(r[idx] ?? ''));
      if (vals.some((v) => v === undefined)) continue;
      const mean7 = round2(((vals as number[]).reduce((a, b) => a + b, 0) / vals.length) * 100);

      if (evaluator === 'human') {
        humanAvgByModel.set(raw.toLowerCase(), mean7);
      } else if (evaluator === 'mllm') {
        const metrics: Record<string, number> = {};
        for (let i = 0; i < SEVEN_COLS.length; i++) {
          metrics[SEVEN_COLS[i][1]] = round2((vals[i] as number) * 100);
        }
        const hAvg = humanAvgByModel.get(raw.toLowerCase());
        if (hAvg !== undefined) metrics.humanAvg = hAvg;
        const audio = firstNum(r[5] ?? '');
        if (audio !== undefined) metrics.audioAlignment = round2(audio * 100);

        out.push({
          model: MODEL_MAP[raw] ?? raw,
          score: mean7,
          metrics,
        });
      }
    }
    return out;
  },
};

export default leaderboard;
