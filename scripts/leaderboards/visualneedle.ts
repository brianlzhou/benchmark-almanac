import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.26380';

const board: Leaderboard = {
  benchmark: 'visualneedle',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 mean visual-tool accuracy (%) averaged over three runs across 300 high-density VisualNeedle questions, paired with Table 9 95% confidence intervals, Table 3 counterfactual controls, Table 8 individual human audits, and Table 11 localization diagnostics.',
  stats: {
    avgSearchSteps: { name: 'Average search steps', unit: 'count' },
    avgStepsToFirstCoverage: { name: 'Average steps to first coverage', unit: 'count' },
    ...Object.fromEntries(['audit', 'additionalAudit'].flatMap(prefix => {
      const label = prefix === 'audit' ? 'Human audit' : 'Additional human audit';
      return [
        [prefix + 'Automatic', { name: label + ' automatic accuracy', unit: '%' }],
        [prefix + 'Human', { name: label + ' audited accuracy', unit: '%' }],
        [prefix + 'Change', { name: label + ' accuracy change (pp)' }],
        [prefix + 'Agreement', { name: label + ' agreement', unit: '%' }],
      ];
    })),
    woToolsAcc: { name: 'Without Tools Accuracy', unit: '%', better: 'higher' },
    cropBlackAcc: { name: 'Crop-Black Control', unit: '%', better: 'higher' },
    textOnlyAcc: { name: 'Text-Only Control', unit: '%', better: 'higher' },
    locSuccess: { name: 'Localization Success', unit: '%', better: 'higher' },
    avgToolCalls: { name: 'Avg Tool Calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('visualneedle: Table 2 not found');
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));
    const t9 = tables.find((t) => /^Table\s*9\b/i.test(t.caption.trim()));
    const t11 = tables.find((t) => /^Table\s*11\b/i.test(t.caption.trim()));

    const ctrlByModel = new Map<string, { textOnlyAcc?: number; cropBlackAcc?: number }>();
    if (t3) {
      for (const r of t3.rows.slice(2)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        if (!key) continue;
        ctrlByModel.set(key, {
          textOnlyAcc: firstNum(r[1]),
          cropBlackAcc: firstNum(r[2]),
        });
      }
    }

    const ciByModel = new Map<string, number>();
    if (t9) {
      for (const r of t9.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        const ci = firstNum(r[2]);
        if (key && ci !== undefined) ciByModel.set(key, ci);
      }
    }

    const audits = tables.find(t => /^Table 8:/.test(t.caption) && t.rows[0]?.[0] === 'Evaluated model');
    if (!audits || !t11 || t11.rows[0]?.[4] !== 'Avg. Search Steps') throw new Error('visualneedle: diagnostic tables missing');
    const auditRows = new Map<string, Record<string, number>>();
    for (const r of audits.rows.slice(1)) {
      const name = r[0].replace(/ \((main|additional) run\)$/, '');
      const prefix = r[0].endsWith('(additional run)') ? 'additionalAudit' : 'audit';
      const values = auditRows.get(name) ?? {};
      for (const [j, key] of ['Automatic', 'Human', 'Change', 'Agreement'].entries()) {
        const cell = r[j + 1].replace(/\s+/g, '');
        if (/^[+-]?\d+(?:\.\d+)?$/.test(cell)) values[prefix + key] = Number(cell);
      }
      auditRows.set(name, values);
    }
    const searches = new Map(t11.rows.slice(1).map(r => [r[0], r]));
    const locByModel = new Map<string, number>();
    if (t11) {
      for (const r of t11.rows.slice(1)) {
        const key = (r[0] ?? '').trim().toLowerCase();
        const loc = firstNum(r[2]);
        if (key && loc !== undefined) locByModel.set(key, loc);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Human\s+Baseline$/i.test(raw)) break;
      if (isRefRow(raw) || /^(?:Metric|Majority|Pass@)/i.test(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const key = raw.toLowerCase();
      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = { ...auditRows.get(raw) };
      const search = searches.get(raw);
      const steps = firstNum(search?.[4]);
      const first = firstNum(search?.[5]);
      if (steps !== undefined) metrics.avgSearchSteps = steps;
      if (first !== undefined) metrics.avgStepsToFirstCoverage = first;
      const wo = firstNum(r[2]);
      const calls = firstNum(r[4]);
      const ctrl = ctrlByModel.get(key);
      const loc = locByModel.get(key);
      const ci = ciByModel.get(key);
      if (wo !== undefined) metrics.woToolsAcc = wo;
      if (ctrl?.cropBlackAcc !== undefined) metrics.cropBlackAcc = ctrl.cropBlackAcc;
      if (ctrl?.textOnlyAcc !== undefined) metrics.textOnlyAcc = ctrl.textOnlyAcc;
      if (loc !== undefined) metrics.locSuccess = loc;
      if (calls !== undefined) metrics.avgToolCalls = calls;

      out.push({
        model,
        score,
        trials: 3,
        ...(ci !== undefined ? { low: round(score - ci, 2), high: round(score + ci, 2) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
