import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.24112';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.2': 'GPT-5.2',
  'Gemma4-31B': 'Gemma 4 31B',
  'Qwen3.6-27B': 'Qwen3.6-27B',
  'Qwen3.5-9B': 'Qwen3.5-9B',
  'Qwen3.5-4B': 'Qwen3.5-4B',
};

const HARNESS_MAP: Record<string, string> = {
  'MMD-Agent': 'MMD-Agent',
  'T-Agent': 'T2-Agent',
  'ReMMD-Agent': 'ReMMD-Agent',
};

export default {
  benchmark: 'remmdbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ReMMDBench (arXiv:${ARXIV}) HTML Tables 4 and 11 through 13, licensed under CC BY-NC-SA 4.0.`,
  headline:
    'L1 veracity classification accuracy (%) across all 500 viral posts from Table 4, with short, medium, and long text subset accuracies from Tables 11 through 13 in parts and L1/L2 precision, recall, Macro-F1, and exact match in stats.',
  harnesses: 'system',
  parts: {
    shortAcc: { name: 'Short-Text Subset (173)', group: 'Text Length' },
    mediumAcc: { name: 'Medium-Text Subset (159)', group: 'Text Length' },
    longAcc: { name: 'Long-Text Subset (168)', group: 'Text Length' },
  },
  stats: {
    l1Precision: { name: 'L1 Veracity Precision', unit: '%', better: 'higher' },
    l1Recall: { name: 'L1 Veracity Recall', unit: '%', better: 'higher' },
    l1MacroF1: { name: 'L1 Veracity Macro-F1', unit: '%', better: 'higher' },
    l2Precision: { name: 'L2 Distortion Precision', unit: '%', better: 'higher' },
    l2Recall: { name: 'L2 Distortion Recall', unit: '%', better: 'higher' },
    l2MacroF1: { name: 'L2 Distortion Macro-F1', unit: '%', better: 'higher' },
    l2ExactMatch: { name: 'L2 Distortion Exact Match', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t4 = tables.find((t) => /Table 4:/i.test(t.caption) && /Full ReMMDBench/i.test(t.caption));
    const t11 = tables.find((t) => /Table 11:/i.test(t.caption) && /Short-text/i.test(t.caption));
    const t12 = tables.find((t) => /Table 12:/i.test(t.caption) && /Medium-text/i.test(t.caption));
    const t13 = tables.find((t) => /Table 13:/i.test(t.caption) && /Long-text/i.test(t.caption));
    if (!t4) throw new Error('remmdbench: Table 4 not found');

    const subMap = new Map<string, Record<string, number>>();
    const loadSub = (tbl: typeof t4 | undefined, key: string) => {
      if (!tbl) return;
      for (const r of tbl.rows.slice(2)) {
        const agent = (r[0] ?? '').trim();
        const back = (r[1] ?? '').trim();
        const acc = firstNum(r[2]);
        if (!agent || !back || acc === undefined) continue;
        const k = `${agent}\u0000${back}`;
        const rec = subMap.get(k) ?? {};
        rec[key] = round(acc, 2);
        subMap.set(k, rec);
      }
    };
    loadSub(t11, 'shortAcc');
    loadSub(t12, 'mediumAcc');
    loadSub(t13, 'longAcc');

    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows.slice(2)) {
      const agent = (r[0] ?? '').trim();
      const back = (r[1] ?? '').trim();
      if (!agent || !back || isRefRow(agent)) continue;

      const l1Acc = firstNum(r[2]);
      if (l1Acc === undefined) continue;
      const l1P = firstNum(r[3]);
      const l1R = firstNum(r[4]);
      const l1F1 = firstNum(r[5]);
      const l2P = firstNum(r[6]);
      const l2R = firstNum(r[7]);
      const l2F1 = firstNum(r[8]);
      const l2Em = firstNum(r[9]);

      const metrics: Record<string, number> = { ...(subMap.get(`${agent}\u0000${back}`) ?? {}) };
      if (l1P !== undefined) metrics.l1Precision = round(l1P, 2);
      if (l1R !== undefined) metrics.l1Recall = round(l1R, 2);
      if (l1F1 !== undefined) metrics.l1MacroF1 = round(l1F1, 2);
      if (l2P !== undefined) metrics.l2Precision = round(l2P, 2);
      if (l2R !== undefined) metrics.l2Recall = round(l2R, 2);
      if (l2F1 !== undefined) metrics.l2MacroF1 = round(l2F1, 2);
      if (l2Em !== undefined) metrics.l2ExactMatch = round(l2Em, 2);

      if (/^proprietary$/i.test(back)) {
        rows.push({
          model: agent,
          score: round(l1Acc, 2),
          metrics,
        });
      } else {
        rows.push({
          model: guardSnapshot(MODEL_MAP[back] ?? back),
          harness: HARNESS_MAP[agent] ?? agent,
          score: round(l1Acc, 2),
          metrics,
        });
      }
    }

    if (rows.length < 17) throw new Error(`remmdbench: expected >=17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
