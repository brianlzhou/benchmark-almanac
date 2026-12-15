import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'etv-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2612.08144',
  feed: 'https://arxiv.org/html/2612.08144',
  terms: 'Tables 12.7 and 13.1 from the ETV-Bench paper (arXiv:2612.08144, CC BY 4.0).',
  headline: 'Macro-average encoding-error detection F1 across all 12 synthetic chart subtypes in ETV-Bench.',
  stats: {
    pooledNlsDelta: { name: 'Pooled ΔNLS', unit: 'score', note: 'Missed minus detected S2 items, with a 95% base-case-clustered bootstrap interval from Table 12.7.' },
    stratifiedNlsDelta: { name: 'Stratified ΔNLS', unit: 'score', note: 'Table 12.7 weights valid strata by sample size and reports a 95% bootstrap interval.' },
    nlsDetected: { name: 'Detected S2 items', unit: 'count' },
    nlsMissed: { name: 'Missed S2 items', unit: 'count' },
    nlsStrata: { name: 'Valid ΔNLS strata (of 36)', unit: 'count' },
    precision: { name: 'Macro-Average Precision', unit: '%' },
    recall: { name: 'Macro-Average Recall', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2612.08144');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+13\.1\b/i.test(t.caption) && /Encoding-error detection/i.test(t.caption));
    if (!tbl) throw new Error('ETV-Bench Table 13.1 not found');
    const prec = new Map<string, number>();
    const rec = new Map<string, number>();
    const f1 = new Map<string, number>();
    let sec = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (/precision/i.test(name)) { sec = 'p'; continue; }
      if (/recall/i.test(name)) { sec = 'r'; continue; }
      if (/f1/i.test(name)) { sec = 'f1'; continue; }
      if (!name || !sec || isRefRow(name)) continue;
      const vals = r.slice(1, 13).map((c) => firstNum(c)).filter((v): v is number => v !== undefined);
      if (vals.length < 10) continue;
      const mean = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      if (sec === 'p') prec.set(name, mean);
      else if (sec === 'r') rec.set(name, mean);
      else if (sec === 'f1') f1.set(name, mean);
    }
    const nls = tables.find(t => /^Table 12\.7: Base-case-clustered bootstrap/.test(t.caption));
    if (nls?.rows[0]?.slice(2).join('|') !== 'Pooled Δ NLS [95% CI]|Valid Strata (/36)|Stratified Δ NLS [95% CI]')
      throw new Error('ETV-Bench Table 12.7 missing');
    function delta(cell: string, key: string) {
      const m = cell.replace(/\s/g, '').match(/^([+-]?\d+\.\d+)\[([+-]?\d+\.\d+),([+-]?\d+\.\d+)\]$/);
      if (!m || !(+m[2] <= +m[1] && +m[1] <= +m[3])) throw new Error('Invalid ΔNLS interval');
      return { [key]: +m[1], [key + 'Low']: +m[2], [key + 'High']: +m[3] };
    }
    const rows: LeaderboardRow[] = [];
    for (const [name, score] of f1.entries()) {
      const entry = nls.rows.find(r => r[0] === name);
      const counts = entry?.[1]?.match(/^(\d+) \/ (\d+)$/);
      if (!entry || !counts || !/^\d+$/.test(entry[3])) throw new Error('Missing ΔNLS sample sizes');
      rows.push({
        model: guardSnapshot(name),
        score,
        metrics: {
          ...delta(entry[2], 'pooledNlsDelta'), ...delta(entry[4], 'stratifiedNlsDelta'),
          nlsDetected: +counts[1], nlsMissed: +counts[2], nlsStrata: +entry[3],
          ...(prec.has(name) ? { precision: prec.get(name)! } : {}),
          ...(rec.has(name) ? { recall: rec.get(name)! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
