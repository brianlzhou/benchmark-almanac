import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Claude-4\.5$/i.test(s)) return 'Claude 4.5 (tier unspecified)';
  if (/^Claude-3\.7$/i.test(s)) return 'Claude 3.7 (tier unspecified)';
  if (/^Qwen-3$/i.test(s)) return 'Qwen3-235B (variant unspecified)';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'core-2026',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.25399',
  feed: 'https://arxiv.org/html/2604.25399',
  terms: 'Table 1 from the CoRE paper (arXiv:2604.25399, CC BY 4.0).',
  headline: 'Reasoning Consistency Score (RCS %) jointly evaluating implementation invariance and intermediate execution process transparency across prompting and RHDA methods.',
  harnesses: 'system',
  stats: {
    strictInvar: { name: 'Strict Output Consistency (I)', unit: '%', better: 'higher' },
    softInvar: { name: 'Soft Implementation Accuracy (Is)', unit: '%', better: 'higher' },
    strictProc: { name: 'Strict Process Consistency (W)', unit: '%', better: 'higher' },
    softProc: { name: 'Process Fidelity Weight (Ws)', unit: '%', better: 'higher' },
    cons: { name: 'Inconsistency Metric (Cons.)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.25399');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Code Reasoning performance of baselines/i.test(t.caption));
    if (!tbl) throw new Error('CoRE Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let leftModel = '';
    let rightModel = '';
    for (const r of tbl.rows.slice(2)) {
      const c0 = r[0]?.trim() ?? '';
      if (/Series$/i.test(c0)) continue;
      if (!c0) {
        leftModel = (r[1] ?? '').trim();
        rightModel = (r[7] ?? '').trim();
        continue;
      }
      if (!/^(?:IO|CoT|CoC|RHDA-1|RHDA-2)$/i.test(c0)) continue;
      const isRhda = /^RHDA-/i.test(c0);
      for (const [mName, offset] of [[leftModel, 1], [rightModel, 7]] as const) {
        if (!mName) continue;
        const strictInvar = firstNum(r[offset]);
        const softInvar = firstNum(r[offset + 1]);
        const strictProc = firstNum(r[offset + 2]);
        const softProc = firstNum(r[offset + 3]);
        const rcs = firstNum(r[offset + 4]);
        const cons = firstNum(r[offset + 5]);
        if (rcs === undefined) continue;
        rows.push({
          model: normalizeModel(mName),
          ...(isRhda ? { harness: c0 } : { setting: c0 }),
          score: rcs,
          metrics: {
            ...(strictInvar !== undefined ? { strictInvar } : {}),
            ...(softInvar !== undefined ? { softInvar } : {}),
            ...(strictProc !== undefined ? { strictProc } : {}),
            ...(softProc !== undefined ? { softProc } : {}),
            ...(cons !== undefined ? { cons } : {}),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
