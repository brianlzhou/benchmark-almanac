import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2607.00664';

// Exact model identifiers stated verbatim in Section 4.1.
const MODEL_MAP: Record<string, string> = {
  'Ministral-8B': 'Ministral 8B',
  'Llama-3.1-Swallow-8B': 'Llama-3.1-Swallow-8B-Instruct-v0.5',
  'Llama-3-ELYZA-JP-8B': 'Llama-3-ELYZA-JP-8B',
  'llm-jp-3-7.2b': 'llm-jp-3-7.2b-instruct3',
  'llm-jp-3-13b': 'llm-jp-3-13b-instruct3',
  'claude': 'Claude Sonnet 4.5',
  'mistral': 'Mistral Medium 3.1',
  'gemini': 'Gemini 2.5 Flash',
  'gpt-4o': 'GPT-4o',
  'gpt-5': 'GPT-5',
};

export default {
  benchmark: 'yomi-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from YOMI-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline:
    'Unweighted mean accuracy (%, scaled from 0 to 1) across all seven Japanese kanji reading and rhyme evaluation tasks in Table 2, with per-task accuracies in parts.',
  parts: {
    readingQaSingle: { name: 'Kanji Reading QA (Single)', group: 'Kanji Reading QA' },
    readingQaMulti: { name: 'Kanji Reading QA (Multiple)', group: 'Kanji Reading QA' },
    readingPredSingle: { name: 'Kanji Reading Prediction (Single)', group: 'Kanji Reading Prediction' },
    readingPredMulti: { name: 'Kanji Reading Prediction (Multiple)', group: 'Kanji Reading Prediction' },
    rhymeSelKanji: { name: 'Rhyme Selection (Kanji)', group: 'Rhyme Selection' },
    rhymeSelHiragana: { name: 'Rhyme Selection (Hiragana)', group: 'Rhyme Selection' },
    rhymeGenHiragana: { name: 'Rhyme Generation (Hiragana)', group: 'Rhyme Generation' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2:/i.test(x.caption) && /YOMI-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('yomi-bench: Table 2 not found');

    const keys = [
      'readingQaSingle',
      'readingQaMulti',
      'readingPredSingle',
      'readingPredMulti',
      'rhymeSelKanji',
      'rhymeSelHiragana',
      'rhymeGenHiragana',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) {
          const pct = round(v * 100, 2);
          vals.push(pct);
          metrics[keys[i]] = pct;
        }
      }
      if (vals.length !== keys.length) continue;

      const score = round(vals.reduce((s, v) => s + v, 0) / vals.length, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score,
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`yomi-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
