import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.10460';

const MODEL_MAP: Record<string, string> = {
  'Llama-3.3-70B': 'Llama 3.3 70B Instruct',
  'DeepSeek-R1': 'DeepSeek-R1',
  'Claude-haiku-4.5': 'Claude Haiku 4.5',
  'Claude-sonnet-4.5': 'Claude Sonnet 4.5',
  'GPT-5-mini': 'GPT-5 Mini',
  'GPT-5.2': 'GPT-5.2',
};

export default {
  benchmark: 'lakeqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LakeQA (arXiv:${ARXIV}) HTML Tables 3 and 4, licensed under CC BY 4.0.`,
  headline:
    'End-to-end exact match accuracy (EM, %) on LakeQA-full (1,007 tasks) from Table 3, with LakeQA-mini EM from Table 4 in parts and per-task runtime and document discovery metrics in stats.',
  costPer: 'task',
  parts: {
    miniEm: { name: 'LakeQA-mini EM (135 tasks)', group: 'Split' },
  },
  stats: {
    runtime: { name: 'Mean Runtime per Task', unit: 'seconds', better: 'lower' },
    accPrecision: { name: 'Accessed Set Precision', unit: '%', better: 'higher' },
    accRecall: { name: 'Accessed Set Recall', unit: '%', better: 'higher' },
    accF1: { name: 'Accessed Set F1', unit: '%', better: 'higher' },
    retPrecision: { name: 'Retrieval Set Precision', unit: '%', better: 'higher' },
    retRecall: { name: 'Retrieval Set Recall', unit: '%', better: 'higher' },
    retF1: { name: 'Retrieval Set F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table 3\b/i.test(t.caption) && /LakeQA\s*-full/i.test(t.caption));
    const t4 = tables.find((t) => /Table 4\b/i.test(t.caption) && /LakeQA\s*-mini/i.test(t.caption));
    if (!t3) throw new Error('lakeqa: Table 3 not found');

    const miniByModel = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const em = firstNum(r[1]);
        if (raw && em !== undefined) miniByModel.set(raw, round(em, 2));
      }
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t3.rows.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open Source LLMs') { open = true; continue; }
      if (groupLabel === 'Proprietary LLMs') { open = false; continue; }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Open Source LLMs|Proprietary LLMs/i.test(raw)) continue;

      const em = firstNum(r[1]);
      if (em === undefined) continue;
      const runtime = firstNum(r[2]);
      const cost = firstNum(r[3]);
      const accP = firstNum(r[4]);
      const accR = firstNum(r[5]);
      const accF1 = firstNum(r[6]);
      const retP = firstNum(r[7]);
      const retR = firstNum(r[8]);
      const retF1 = firstNum(r[9]);

      const metrics: Record<string, number> = {};
      const mini = miniByModel.get(raw);
      if (mini !== undefined) metrics.miniEm = mini;
      if (runtime !== undefined) metrics.runtime = round(runtime, 2);
      if (accP !== undefined) metrics.accPrecision = round(accP, 2);
      if (accR !== undefined) metrics.accRecall = round(accR, 2);
      if (accF1 !== undefined) metrics.accF1 = round(accF1, 2);
      if (retP !== undefined) metrics.retPrecision = round(retP, 2);
      if (retR !== undefined) metrics.retRecall = round(retR, 2);
      if (retF1 !== undefined) metrics.retF1 = round(retF1, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(em, 2),
        ...(open !== undefined ? { open } : {}),
        ...(cost !== undefined ? { cost: round(cost, 2) } : {}),
        metrics,
      });
    }

    if (rows.length < 6) throw new Error(`lakeqa: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
