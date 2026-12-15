import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.00483';

// Exact dated snapshots printed directly in Table 2.
const MODEL_MAP: Record<string, string> = {
  'o3-250416': 'o3-2025-04-16',
  'Gemini-2.5-Pro-250506': 'gemini-2.5-pro-preview-05-06',
  'Gemini-2.5-Flash-250520': 'gemini-2.5-flash-preview-05-20',
  'GPT-o4-mini-250416': 'o4-mini-2025-04-16',
  'Seed-1.6-Thinking-250615': 'Doubao-Seed-1.6-Thinking-250615',
  'Seed-1.6-250615': 'Doubao-Seed-1.6-250615',
  'GPT-4o-241120': 'gpt-4o-2024-11-20',
};

export default {
  benchmark: 'mathsticks',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MathSticks (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 4.`,
  headline:
    'Unweighted mean accuracy (%) across the with-text-prompt and visual-only evaluation modes on MathSticks from Table 2, with separate with-text and visual-only totals plus with-text difficulty and move complexity breakdowns from Tables 2 and 4 in parts.',
  aliases: {
    'gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025',
    'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'Doubao-Seed-1.6-Thinking-250615': 'seed-1-6-thinking',
    'Doubao-Seed-1.6-250615': 'doubao-seed-1-6',
  },
  parts: {
    withText: { name: 'With Text Prompt', group: 'Mode' },
    visualOnly: { name: 'Visual Only', group: 'Mode' },
    l1: { name: 'Level 1 (With Text)', group: 'Difficulty' },
    l2: { name: 'Level 2 (With Text)', group: 'Difficulty' },
    l3: { name: 'Level 3 (With Text)', group: 'Difficulty' },
    l4: { name: 'Level 4 (With Text)', group: 'Difficulty' },
    oneMove: { name: '1-Move (With Text)', group: 'Move Complexity' },
    twoMove: { name: '2-Move (With Text)', group: 'Move Complexity' },
    oneOrTwoMove: { name: '1/2-Move (With Text)', group: 'Move Complexity' },
    singleSol: { name: 'Single Solution (With Text)', group: 'Multiplicity' },
    multiSol: { name: 'Multiple Solutions (With Text)', group: 'Multiplicity' },
    signChanged: { name: 'Sign Changed (With Text)', group: 'Operator Change' },
    noSignChange: { name: 'No Sign Change (With Text)', group: 'Operator Change' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /MathSticks Reasoning Benchmark/i.test(x.caption));
    if (!t2) throw new Error('mathsticks: Table 2 not found');

    const parseExtras = (tbl: typeof t2 | undefined) => {
      const m = new Map<string, Record<string, number>>();
      if (!tbl) return m;
      const keys = ['oneMove', 'twoMove', 'oneOrTwoMove', 'singleSol', 'multiSol', 'signChanged', 'noSignChange'];
      for (const r of tbl.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw) || /Closed Models|Open-Source/i.test(raw)) continue;
        const rec: Record<string, number> = {};
        for (let i = 0; i < keys.length; i++) {
          const v = firstNum(r[1 + i]);
          if (v !== undefined) rec[keys[i]] = round(v, 2);
        }
        if (Object.keys(rec).length) m.set(raw, rec);
      }
      return m;
    };

    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /w\/ text prompt/i.test(x.caption));
    const extraWithText = parseExtras(t4);

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t2.rows.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-Source Models') { open = true; continue; }
      if (groupLabel === 'Closed Models') { open = false; continue; }
      if (groupLabel === 'Human Performance') { open = undefined; continue; }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Closed Models|Open-Source|Human/i.test(raw)) continue;
      const avgText = firstNum(r[5]);
      const avgVis = firstNum(r[10]);
      if (avgText === undefined || avgVis === undefined) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);

      const metrics: Record<string, number> = {
        withText: round(avgText, 2),
        visualOnly: round(avgVis, 2),
        ...(extraWithText.get(raw) ?? {}),
      };
      const lvls = ['l1', 'l2', 'l3', 'l4'];
      for (let i = 0; i < 4; i++) {
        const vt = firstNum(r[1 + i]);
        if (vt !== undefined) metrics[lvls[i]] = round(vt, 2);
      }

      rows.push({ model, ...(open !== undefined ? { open } : {}), score: round((avgText + avgVis) / 2, 2), metrics });
    }
    if (rows.length < 14) throw new Error(`mathsticks: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
