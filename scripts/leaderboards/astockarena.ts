import type { Leaderboard, LeaderboardRow } from './types.ts';
import { parseAllHtmlTables } from '../lib/boards/pb2-ax9-tables.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'astockarena',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.00515',
  feed: 'https://arxiv.org/html/2611.00515',
  terms: 'Tables 3, 4, B8b, B9, D2 and D2a from the AStockArena paper (arXiv:2611.00515, CC BY 4.0).',
  headline: 'Joint audit pass rate (100 minus joint audit gap rate) at annotated A-share trading points across all eight checks.',
  stats: {
    jointGap: { name: 'Joint Audit Gap Rate', unit: '%', better: 'lower' },
    execGap: { name: 'Execution Audit Gap Rate', unit: '%', better: 'lower' },
    evidenceGap: { name: 'Evidence Audit Gap Rate', unit: '%', better: 'lower' },
    accountGap: { name: 'Account/Time Audit Gap Rate', unit: '%', better: 'lower' },
    reportGap: { name: 'Report gap rate', unit: '%', better: 'lower' },
    allPointReportGap: { name: 'Report gap rate over all decision points', unit: '%', better: 'lower',
      note: 'Tables B8b and B9 include all 246 scheduled windows per model.' },
    snapshotReportGap: { name: 'Report gap rate on ten independent snapshots', unit: '%', better: 'lower',
      note: 'Table D2 tests ten historical snapshots separately from the complete trajectory.' },
    snapshotReportPass: { name: 'Snapshot report checks passed', unit: 'count' },
    snapshotReportFailures: { name: 'Snapshot report checks with confirmed failures', unit: 'count' },
    snapshotReportUndetermined: { name: 'Undetermined snapshot report checks', unit: 'count' },
    snapshotReportNotApplicable: { name: 'Inapplicable snapshot report checks', unit: 'count' },
    rptGap: { name: 'Rpt gap rate', unit: '%', better: 'lower' },
    callGap: { name: 'Call gap rate', unit: '%', better: 'lower' },
    respGap: { name: 'Resp gap rate', unit: '%', better: 'lower' },
    rGap: { name: 'R gap rate', unit: '%', better: 'lower' },
    kGap: { name: 'K gap rate', unit: '%', better: 'lower' },
    dGap: { name: 'D gap rate', unit: '%', better: 'lower' },
    tempGap: { name: 'Temp gap rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.00515');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /joint audit gap/i.test(t.caption));
    if (!tbl) throw new Error('AStockArena Table 3 not found');
    const details = tables.find(t => /^Table 4:\s*Eight-check audit gap/i.test(t.caption));
    const checks = ['Report', 'Rpt', 'Call', 'Resp', 'R', 'K', 'D', 'Temp'];
    if (details?.rows[1]?.slice(1).join('|') !== checks.join('|')) throw new Error('AStockArena Table 4 changed');
    const byModel = new Map(details.rows.slice(2).map(r => [r[0], r]));
    // The appendix puts these tables outside figures. B8b and B9 use all 246 windows for Report.
    const appendix = parseAllHtmlTables(html).map(t => t.rows);
    const all = appendix.find(r => r[0]?.join('|') === 'Model|Report|Rpt|Call|Resp|R|K|D|Temp');
    const scheduled = appendix.find(r => r[0]?.join('|') === 'Model|Report|Rpt|Call|Resp|R|K|RK|D|Temp');
    const probes = appendix.filter(r => r.length === 5 && r[0]?.join('|') === 'Model|Report|Rpt|Call|Resp');
    const rates = probes.find(r => /^\d+(?:\.\d+)?$/.test(r[1][1]));
    const counts = probes.find(r => /^\d+\/\d+\/\d+\/\d+$/.test(r[1][1]));
    if (!all || !scheduled || !rates || !counts) throw new Error('AStockArena appendix headers changed');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const o = firstNum(r[1]);
      const rk = firstNum(r[2]);
      const b = firstNum(r[3]);
      const joint = firstNum(r[4]);
      if (joint === undefined) continue;
      const detail = byModel.get(name);
      const checksByName: Record<string, number> = {};
      const report = all.find(r => r[0] === name)?.[1];
      if (report === undefined || report !== scheduled.find(r => r[0] === name)?.[1]) {
        throw new Error('Inconsistent scheduled-window report rate for ' + name);
      }
      checksByName.allPointReportGap = Number(report);
      const probe = rates.find(r => r[0] === name);
      if (probe) {
        const countsCell = counts.find(r => r[0] === name)?.[1];
        if (!countsCell || !/^\d+\/\d+\/\d+\/\d+$/.test(countsCell)) throw new Error('Missing snapshot counts for ' + name);
        checksByName.snapshotReportGap = Number(probe[1]);
        const states = ['Pass', 'Failures', 'Undetermined', 'NotApplicable'];
        countsCell.split('/').forEach((value, i) => { checksByName['snapshotReport' + states[i]] = Number(value); });
      }
      if (detail) checks.forEach((check, i) => {
        const value = firstNum(detail[i + 1]);
        if (value !== undefined) checksByName[check.toLowerCase() + 'Gap'] = value;
      });
      rows.push({
        model: guardSnapshot(name),
        score: round(100 - joint, 1),
        metrics: {
          jointGap: joint,
          ...checksByName,
          ...(o !== undefined ? { execGap: o } : {}),
          ...(rk !== undefined ? { evidenceGap: rk } : {}),
          ...(b !== undefined ? { accountGap: b } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
