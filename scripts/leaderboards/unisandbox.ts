import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.20561';

export default {
  benchmark: 'unisandbox',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from UniSandbox (arXiv:${ARXIV}) HTML Tables 1 and 4, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean (%) of Reasoning Generation average accuracy (Table 1) and Knowledge Transfer overall accuracy (Table 4) on UniSandbox, rescaled from 0 to 1 to percentages, with both dimensions and all eight sub-tasks in parts.',
  parts: {
    reasoningGen: { name: 'Reasoning Generation', group: 'Dimension' },
    knowledgeTransfer: { name: 'Knowledge Transfer', group: 'Dimension' },
    math1: { name: 'Math Level 1', group: 'Task' },
    math2: { name: 'Math Level 2', group: 'Task' },
    math3: { name: 'Math Level 3', group: 'Task' },
    mapping1: { name: 'Symbolic Mapping Level 1', group: 'Task' },
    mapping2: { name: 'Symbolic Mapping Level 2', group: 'Task' },
    mapping3: { name: 'Symbolic Mapping Level 3', group: 'Task' },
    forwardRetrieval: { name: 'Forward Retrieval', group: 'Task' },
    inverseSearch: { name: 'Inverse Search', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Math and Mapping/i.test(x.caption),
    );
    const t4 = tables.find(
      (x) => /Table 4\b/i.test(x.caption) && /Knowledge Transfer/i.test(x.caption),
    );
    if (!t1 || !t4) throw new Error('unisandbox: Table 1 or Table 4 not found');

    // Parse Table 4 (transposed: header row has model names)
    const ktHeader = t4.rows[0] ?? [];
    const ktMap = new Map<string, { fwd?: number; inv?: number; overall?: number }>();
    for (let c = 1; c < ktHeader.length; c++) {
      const mName = (ktHeader[c] ?? '').trim();
      if (!mName) continue;
      const entry: { fwd?: number; inv?: number; overall?: number } = {};
      for (const r of t4.rows.slice(1)) {
        const task = (r[0] ?? '').trim();
        const v = firstNum(r[c]);
        if (v === undefined) continue;
        if (/Forward Retrieval/i.test(task)) entry.fwd = v;
        else if (/Inverse Search/i.test(task)) entry.inv = v;
        else if (/Overall/i.test(task)) entry.overall = v;
      }
      ktMap.set(mName.toLowerCase(), entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const m1 = firstNum(r[1]);
      const m2 = firstNum(r[2]);
      const m3 = firstNum(r[3]);
      const mp1 = firstNum(r[4]);
      const mp2 = firstNum(r[5]);
      const mp3 = firstNum(r[6]);
      const avg = firstNum(r[7]);
      const kt = ktMap.get(raw.toLowerCase());
      if (avg === undefined || kt?.overall === undefined) continue;

      const isCoT = /\+\s*CoT$/i.test(raw);
      const baseName = raw.replace(/\s*\+\s*CoT$/i, '').trim();
      const model = guardSnapshot(baseName);

      const metrics: Record<string, number> = {
        reasoningGen: round(avg * 100, 2),
        knowledgeTransfer: round(kt.overall * 100, 2),
      };
      if (m1 !== undefined) metrics.math1 = round(m1 * 100, 2);
      if (m2 !== undefined) metrics.math2 = round(m2 * 100, 2);
      if (m3 !== undefined) metrics.math3 = round(m3 * 100, 2);
      if (mp1 !== undefined) metrics.mapping1 = round(mp1 * 100, 2);
      if (mp2 !== undefined) metrics.mapping2 = round(mp2 * 100, 2);
      if (mp3 !== undefined) metrics.mapping3 = round(mp3 * 100, 2);
      if (kt.fwd !== undefined) metrics.forwardRetrieval = round(kt.fwd * 100, 2);
      if (kt.inv !== undefined) metrics.inverseSearch = round(kt.inv * 100, 2);

      const row: LeaderboardRow = {
        model,
        score: round(((avg + kt.overall) / 2) * 100, 2),
        metrics,
      };
      if (isCoT) row.setting = 'CoT';
      rows.push(row);
    }

    if (rows.length < 5) throw new Error(`unisandbox: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
