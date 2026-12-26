import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-grad-ax-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2410.03727';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'faitheval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from FaithEval (arXiv:2410.03727, Tables 4 and 5), licensed under CC BY-NC-SA 4.0.',
  parts: {
    unanswerableStrict: { name: 'Unanswerable Context (Strict)', group: 'Task', unit: '%', better: 'higher' },
    unanswerableNonStrict: { name: 'Unanswerable Context (Non-Strict)', group: 'Task', unit: '%', better: 'higher' },
    inconsistentStrict: { name: 'Inconsistent Context (Strict)', group: 'Task', unit: '%', better: 'higher' },
    inconsistentNonStrict: { name: 'Inconsistent Context (Non-Strict)', group: 'Task', unit: '%', better: 'higher' },
  },
  headline:
    'Mean strict contextual faithfulness accuracy (%) across Unanswerable Context (Table 4) and Inconsistent Context (Table 5) averaged over 10 QA datasets in FaithEval (arXiv:2410.03727), scaled from 0 to 1 proportions to percentages with per-task strict and non-strict averages in parts. Higher is better. Undated Command R, Command R+, GPT-3.5-Turbo, GPT-4-Turbo, GPT-4o, GPT-4o-mini, and Claude 3.5 Sonnet snapshots are guarded.',
  aliases: {
    'Llama-3-70B-Instruct': 'llama-3-70b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
    'Mistral-Nemo-Instruct-2407': 'mistral-nemo',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
    'Phi-3-medium-128k-instruct': 'phi-3-medium-128k-instruct',
    'Phi-3-mini-128k-instruct': 'phi-3-mini-128k-instruct',
    'Phi-3.5-mini-instruct': 'phi-3-5-mini',
    'gemma-2-27b-it': 'gemma-2-27b',
    'gemma-2-9b-it': 'gemma-2-9b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t4 = tables.find((t) => /Table 4:\s*Performance comparison on Unanswerable Context/i.test(t.caption));
    const t5 = tables.find((t) => /Table 5:\s*Performance comparison on Inconsistent Context/i.test(t.caption));
    if (!t4 || !t5) throw new Error('faitheval: Tables 4 or 5 not found');

    const byModel = new Map<
      string,
      { name: string; uS?: number; uN?: number; iS?: number; iN?: number }
    >();
    const put = (rawName: string, field: 'u' | 'i', s: number, n: number) => {
      const k = rawName.toLowerCase();
      const cur = byModel.get(k) ?? { name: rawName };
      if (field === 'u') {
        cur.uS = round(s * 100, 1);
        cur.uN = round(n * 100, 1);
      } else {
        cur.iS = round(s * 100, 1);
        cur.iN = round(n * 100, 1);
      }
      byModel.set(k, cur);
    };

    for (const r of t4.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      const s = firstNum(r[r.length - 2]);
      const n = firstNum(r[r.length - 1]);
      if (name && s !== undefined && n !== undefined) put(name, 'u', s, n);
    }
    for (const r of t5.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      const s = firstNum(r[r.length - 2]);
      const n = firstNum(r[r.length - 1]);
      if (name && s !== undefined && n !== undefined) put(name, 'i', s, n);
    }

    const rows: LeaderboardRow[] = [];
    for (const e of byModel.values()) {
      const strictVals = [e.uS, e.iS].filter((v): v is number => v !== undefined);
      if (strictVals.length === 0) continue;
      const metrics: Record<string, number> = {};
      if (e.uS !== undefined) metrics.unanswerableStrict = e.uS;
      if (e.uN !== undefined) metrics.unanswerableNonStrict = e.uN;
      if (e.iS !== undefined) metrics.inconsistentStrict = e.iS;
      if (e.iN !== undefined) metrics.inconsistentNonStrict = e.iN;
      rows.push({
        model: guardSnapshot(e.name),
        score: round(strictVals.reduce((a, b) => a + b, 0) / strictVals.length, 2),
        metrics,
      });
    }
    if (rows.length !== 19) throw new Error(`faitheval: expected 19 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
