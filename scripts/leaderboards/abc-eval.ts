import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.23350';

// Section 4.1 explicitly names DeepSeek-chat, DeepSeek-reasoner, Gemini-2.5-pro, Gemini-2.5-flash, GPT-5-mini, GPT-5-nano, GPT-5
const COLS: { col: number; model: string }[] = [
  { col: 1, model: 'DeepSeek-chat (snapshot unspecified)' },
  { col: 2, model: 'DeepSeek-reasoner (snapshot unspecified)' },
  { col: 3, model: guardSnapshot('Gemini-2.5-pro') },
  { col: 4, model: guardSnapshot('Gemini-2.5-flash') },
  { col: 5, model: 'GPT-5-mini' },
  { col: 6, model: 'GPT-5-nano' },
  { col: 7, model: 'GPT-5' },
];

const ROW_KEYS: Record<string, string> = {
  'Bar Count Estimation': 'barCount',
  'Metadata QA': 'metaQa',
  'Basic Syntax Average': 'basicAvg',
  'Next-Bar Prediction': 'nextBar',
  'Segment-level Average': 'segmentAvg',
  'Music Captioning': 'captioning',
  'Metadata Prediction': 'metaPred',
  'Emotion Recognition': 'emotion',
  'Composer Recognition': 'composer',
  'Genre Recognition': 'genre',
  'Sequence-level Average': 'sequenceAvg',
  'Overall Average': 'score',
};

export default {
  benchmark: 'abc-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ABC-Eval (arXiv:${ARXIV}, Table 3), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    basicAvg: { name: 'Basic Syntax Average', group: 'Category Averages', unit: '%', better: 'higher' },
    segmentAvg: { name: 'Segment-Level Average', group: 'Category Averages', unit: '%', better: 'higher' },
    sequenceAvg: { name: 'Sequence-Level Average', group: 'Category Averages', unit: '%', better: 'higher' },
    barCount: { name: 'Bar Count Estimation', group: 'Basic Syntax', unit: '%', better: 'higher' },
    metaQa: { name: 'Metadata QA', group: 'Basic Syntax', unit: '%', better: 'higher' },
    barSeq: { name: 'Bar Sequencing (Kendall tau)', group: 'Segment Level', unit: '%', better: 'higher' },
    nextBar: { name: 'Next-Bar Prediction', group: 'Segment Level', unit: '%', better: 'higher' },
    errorDet: { name: 'Error Detection (Macro-F1)', group: 'Segment Level', unit: '%', better: 'higher' },
    captioning: { name: 'Music Captioning', group: 'Sequence Level', unit: '%', better: 'higher' },
    metaPred: { name: 'Metadata Prediction', group: 'Sequence Level', unit: '%', better: 'higher' },
    emotion: { name: 'Emotion Recognition', group: 'Sequence Level', unit: '%', better: 'higher' },
    composer: { name: 'Composer Recognition', group: 'Sequence Level', unit: '%', better: 'higher' },
    genre: { name: 'Genre Recognition', group: 'Sequence Level', unit: '%', better: 'higher' },
  },
  headline:
    'Overall Average score (%) across all ten symbolic music understanding tasks in Table 3 of ABC-Eval (arXiv:2509.23350), with three category averages and ten task scores in parts. Higher is better. Undated DeepSeek-chat, DeepSeek-reasoner, Gemini 2.5 Pro, and Gemini 2.5 Flash API aliases from Section 4.1 are guarded.',
  aliases: {
    'GPT-5': 'gpt-5',
    'GPT-5-mini': 'gpt-5-mini',
    'GPT-5-nano': 'gpt-5-nano',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3:/i.test(tbl.caption) && tbl.rows.some((r) => r[0] === 'Overall Average'),
    );
    if (!t) throw new Error('abc-eval: Table 3 not found');

    const byCol = COLS.map(() => ({} as Record<string, number>));
    for (const r of t.rows.slice(1)) {
      if (r.length < 8) continue;
      const label = cleanLtxCell(r[0]);
      let key = ROW_KEYS[label];
      if (!key && /^Bar Sequencing/i.test(label)) key = 'barSeq';
      if (!key && /^Error Detection/i.test(label)) key = 'errorDet';
      if (!key) continue;
      COLS.forEach((spec, idx) => {
        const v = firstNum(r[spec.col]);
        if (v !== undefined) byCol[idx][key] = v;
      });
    }

    const rows: LeaderboardRow[] = [];
    COLS.forEach((spec, idx) => {
      const m = byCol[idx];
      if (m.score === undefined) return;
      const { score, ...rest } = m;
      rows.push({ model: spec.model, score, metrics: rest });
    });
    if (rows.length !== 7) throw new Error(`abc-eval: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
