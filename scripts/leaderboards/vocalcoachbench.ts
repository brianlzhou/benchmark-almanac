import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'vocalcoachbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.04241',
  feed: 'https://arxiv.org/html/2609.04241',
  terms: 'Tables 3, 4 and 27 from the VocalCoachBench paper (arXiv:2609.04241, CC BY 4.0).',
  headline: 'Open-ended end-to-end vocal coaching rate (E2E) over 515 singing recordings, with diagnosis hit rate and structured evaluation metrics in stats.',
  stats: {
    coachingLimit: { name: 'Coaching feedback output limit', unit: 'tokens' },
    top3Limit: { name: 'Top-3 prediction output limit', unit: 'tokens' },
    segmentLimit: { name: 'Segment classification output limit', unit: 'tokens' },
    pairwiseLimit: { name: 'Pairwise comparison output limit', unit: 'tokens' },
    shortLabelMinLimit: { name: 'Short label output limit (minimum)', unit: 'tokens' },
    shortLabelMaxLimit: { name: 'Short label output limit (maximum)', unit: 'tokens' },
    diagHit: { name: 'Diagnosis Hit Rate', unit: '%', better: 'higher' },
    diagStrictHit: { name: 'Diagnosis Strict Hit Rate', unit: '%', better: 'higher' },
    correctionValid: { name: 'Valid Correction Rate', unit: '%', better: 'higher' },
    tripletDirect: { name: 'Triplet Direct Accuracy', unit: '%', better: 'higher' },
    top3MacroF1: { name: 'Top-3 Issue Macro-F1', unit: '%', better: 'higher' },
    top3F1At3: { name: 'Top-3 Issue F1@3', unit: '%', better: 'higher' },
    segmentMacroF1: { name: 'Segment Macro-F1', unit: '%', better: 'higher' },
    segmentMatch: { name: 'Segment Match Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.04241');
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Structured evaluation/i.test(t.caption));
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Open-ended coaching/i.test(t.caption));
    if (!t4) throw new Error('VocalCoachBench Table 4 not found');
    const structByModel = new Map<string, Record<string, number>>();
    if (t3) {
      for (const r of t3.rows) {
        const model = r[1]?.trim() ?? '';
        if (!model || /^Model$/i.test(model) || isRefRow(model) || /baseline/i.test(r[0] ?? '')) continue;
        const m: Record<string, number> = {};
        const td = firstNum(r[2]);
        const t3m = firstNum(r[7]);
        const t3f = firstNum(r[8]);
        const smf = firstNum(r[12]);
        const sm = firstNum(r[13]);
        if (td !== undefined) m.tripletDirect = td;
        if (t3m !== undefined) m.top3MacroF1 = t3m;
        if (t3f !== undefined) m.top3F1At3 = t3f;
        if (smf !== undefined) m.segmentMacroF1 = smf;
        if (sm !== undefined) m.segmentMatch = sm;
        structByModel.set(model, m);
      }
    }
    const budgets = tables.find(t => /^Table 27:/.test(t.caption) && t.rows[0]?.[2] === 'Max tokens');
    if (!budgets) throw new Error('VocalCoachBench: Table 27 not found');
    const limits = new Map(budgets.rows.slice(1).map(r => [r[0] + '/' + r[1], r[2]]));
    const limit = (task: string) => {
      const cell = limits.get(task);
      if (!cell || !/^\d[\d,]*$/.test(cell)) throw new Error('Missing budget for ' + task);
      return Number(cell.replace(/,/g, ''));
    };
    const range = limits.get('Simple/Short-form label prompts')?.match(/^(\d+)-(\d+)$/);
    if (!range) throw new Error('VocalCoachBench: short label limits changed');
    const rows: LeaderboardRow[] = [];
    for (const r of t4.rows) {
      const proto = r[0]?.trim() ?? '';
      const name = r[1]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const sHit = firstNum(r[3]);
      const hit = firstNum(r[4]);
      const valid = firstNum(r[6]);
      const e2e = firstNum(r[9]);
      if (e2e === undefined) continue;
      const metrics: Record<string, number> = {
        // Section 5.1 specifies that the four closed systems also use Main prompts.
        ...(proto === 'Simple' ? {
          coachingLimit: limit('Simple/Overall coaching review'),
          shortLabelMinLimit: Number(range[1]), shortLabelMaxLimit: Number(range[2]),
        } : proto === 'Main' || proto === 'Closed' ? {
          coachingLimit: limit('Main/Open-ended coaching feedback'),
          top3Limit: limit('Main/Objective Top-3 issue prediction'),
          segmentLimit: limit('Main/Expert-localized segment issue classification'),
        } : {}),
        pairwiseLimit: limit('Direct/Pairwise comparison'),
        ...(hit !== undefined ? { diagHit: hit } : {}),
        ...(sHit !== undefined ? { diagStrictHit: sHit } : {}),
        ...(valid !== undefined ? { correctionValid: valid } : {}),
        ...(structByModel.get(name) ?? {}),
      };
      rows.push({
        model: guardSnapshot(name),
        ...(proto === 'Simple' ? { setting: 'Simple prompt' } : {}),
        score: e2e,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
