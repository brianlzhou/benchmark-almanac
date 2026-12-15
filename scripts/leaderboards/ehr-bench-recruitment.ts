import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const tasks = ['JDG', 'PJFA', 'QP', 'JC', 'TC', 'PJF', 'TR', 'SimT', 'SimJ', 'Dedup', 'J2T', 'T2J'];
const comparisons: Leaderboard['stats'] = {};
for (const task of tasks) {
  comparisons['minusClaude' + task] = { name: task + ' (model minus Claude Opus 5)', unit: 'score', note: 'Paired score difference on common records in Table 21.' };
  comparisons['claudeMinus' + task] = { name: task + ' (Claude Opus 5 minus model)', unit: 'score', note: 'Table 22 reverses the order of subtraction on common records.' };
  if (['TR', 'J2T', 'T2J'].includes(task)) {
    comparisons['minusTfIdf' + task] = { name: task + ' (model minus TF-IDF)', unit: 'score', note: 'Paired gain on all groups in Table 31.' };
  }
}

const board: Leaderboard = {
  benchmark: 'ehr-bench-recruitment',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.16689',
  feed: 'https://arxiv.org/html/2610.16689',
  terms: 'Tables 3, 21, 22 and 31 from the EHR-Bench paper (arXiv:2610.16689, CC BY 4.0).',
  headline: 'Overall capability score averaging all six recruitment capabilities across twelve Chinese HR tasks.',
  stats: {
    ...comparisons,
    gen: { name: 'Generation', unit: '%' },
    ext: { name: 'Extraction', unit: '%' },
    cls: { name: 'Classification', unit: '%' },
    ret: { name: 'Retrieval', unit: '%' },
    sts: { name: 'Semantic Similarity', unit: '%' },
    rank: { name: 'Ranking', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.16689');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Overall and capability scores/i.test(t.caption));
    if (!tbl) throw new Error('EHR-Bench Table 3 not found');
    const paired = new Map<string, Record<string, number>>();
    // Appendix E names the two abbreviated comparators in Table 21.
    const aliases: Record<string, string> = { DeepSeek: 'DeepSeek v4-Pro', MiniMax: 'MiniMax-M3' };
    for (const table of tables) {
      const prefix = table.caption.startsWith('Table 21: Paired differences against Claude-opus-5') ? 'minusClaude'
        : table.caption.startsWith('Table 22: Leading-system paired task differences') ? 'claudeMinus'
        : table.caption.startsWith('Table 31: Paired gains over TF-IDF') ? 'minusTfIdf' : undefined;
      if (!prefix || table.rows[0]?.at(-1) !== '95% interval') continue;
      for (const row of table.rows.slice(1)) {
        const [task, label] = prefix === 'minusTfIdf' ? [row[0], row[1]] : [row[1], row[0]];
        const model = prefix === 'minusClaude' ? aliases[label] ?? label : label;
        const key = prefix + task;
        if (!comparisons[key] || !tbl.rows.some((t) => t[0] === model)) throw new Error('EHR-Bench: unknown comparison');
        const m: Record<string, number> = paired.get(model) ?? {};
        const delta = row.at(-2) ?? '';
        if (key in m || !/^[+-]?\d+\.\d+$/.test(delta)) throw new Error('EHR-Bench: unexpected task difference');
        m[key] = Number(delta);
        const interval = row.at(-1);
        // T2J has a single component. Its dash is not an interval.
        if (interval !== '-') {
          const ci = interval?.match(/^\[([+-]?\d+\.\d+),\s*([+-]?\d+\.\d+)\]$/);
          if (!ci || Number(ci[1]) > Number(ci[2])) throw new Error('EHR-Bench: unexpected task interval');
          m[key + 'Low'] = Number(ci[1]);
          m[key + 'High'] = Number(ci[2]);
        }
        paired.set(model, m);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^system$/i.test(name) || isRefRow(name)) continue;
      const ov = firstNum(r[1]);
      if (ov === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        score: ov,
        metrics: {
          ...paired.get(name),
          ...(firstNum(r[2]) !== undefined ? { gen: firstNum(r[2])! } : {}),
          ...(firstNum(r[3]) !== undefined ? { ext: firstNum(r[3])! } : {}),
          ...(firstNum(r[4]) !== undefined ? { cls: firstNum(r[4])! } : {}),
          ...(firstNum(r[5]) !== undefined ? { ret: firstNum(r[5])! } : {}),
          ...(firstNum(r[6]) !== undefined ? { sts: firstNum(r[6])! } : {}),
          ...(firstNum(r[7]) !== undefined ? { rank: firstNum(r[7])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
