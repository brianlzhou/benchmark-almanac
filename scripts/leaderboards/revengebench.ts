import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseAllTables, round } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'revengebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.26094',
  feed: 'https://arxiv.org/html/2606.26094',
  terms: 'Tables 3 and 4 from the RevEngeBench paper (arXiv:2606.26094, CC BY 4.0).',
  headline: 'Held-out action agreement (100 minus mean best action distance) under active probing across five CodeClash games.',
  parts: {
    battleSnake: { name: 'BattleSnake', group: 'Game' },
    halite: { name: 'Halite', group: 'Game' },
    poker: { name: 'Poker', group: 'Game' },
    roboCode: { name: 'RoboCode', group: 'Game' },
    robotRumble: { name: 'RobotRumble', group: 'Game' },
  },
  stats: {
    meanDistance: { name: 'Mean best action distance', unit: 'score', better: 'lower' },
    noProbeAgreement: { name: 'No-probe action agreement', unit: '%', better: 'higher' },
    descOnlyAgreement: { name: 'Description-only action agreement', unit: '%', better: 'higher' },
    persistentClosed: { name: 'Initial distance closed (persistent)', unit: '%', better: 'higher' },
    resetClosed: { name: 'Initial distance closed (reset)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.26094');
    const tables = parseAllTables(html);
    const t3 = tables.find((t) => t.rows.some((r) => /Pool Mean/i.test(r[0] ?? '')) && t.rows.some((r) => /Probe \(Active\)/i.test(r[1] ?? '')));
    if (!t3) throw new Error('RevEngeBench Table 3 not found');
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Persistent/i.test(t.caption));
    const closedMap = new Map<string, { pers: number; reset: number }>();
    if (t4) {
      for (const r of t4.rows) {
        const name = r[0]?.trim() ?? '';
        const pers = firstNum(r[1]);
        const reset = firstNum(r[2]);
        if (name && pers !== undefined && reset !== undefined && !isRefRow(name)) {
          closedMap.set(name, { pers, reset });
        }
      }
    }
    const byModel = new Map<string, { probe?: number[]; noProbe?: number; descOnly?: number }>();
    for (const r of t3.rows) {
      const name = r[0]?.trim() ?? '';
      const method = r[1]?.trim() ?? '';
      if (!name || /Pool Mean/i.test(name) || isRefRow(name)) continue;
      const mean = firstNum(r[7]);
      if (mean === undefined) continue;
      const entry = byModel.get(name) ?? {};
      if (/^Probe \(Active\)$/i.test(method)) {
        const vals = [2, 3, 4, 5, 6, 7].map((i) => firstNum(r[i]));
        if (vals.every((v) => v !== undefined)) entry.probe = vals as number[];
      } else if (/^No Probe$/i.test(method)) {
        entry.noProbe = round((1 - mean) * 100, 1);
      } else if (/^Desc-Only$/i.test(method)) {
        entry.descOnly = round((1 - mean) * 100, 1);
      }
      byModel.set(name, entry);
    }
    const rows: LeaderboardRow[] = [];
    for (const [name, d] of byModel) {
      if (!d.probe) continue;
      const [bs, ha, pk, rc, rr, mean] = d.probe;
      const closed = closedMap.get(name);
      rows.push({
        model: guardSnapshot(name),
        score: round((1 - mean) * 100, 1),
        metrics: {
          battleSnake: round((1 - bs) * 100, 1),
          halite: round((1 - ha) * 100, 1),
          poker: round((1 - pk) * 100, 1),
          roboCode: round((1 - rc) * 100, 1),
          robotRumble: round((1 - rr) * 100, 1),
          meanDistance: mean,
          ...(d.noProbe !== undefined ? { noProbeAgreement: d.noProbe } : {}),
          ...(d.descOnly !== undefined ? { descOnlyAgreement: d.descOnly } : {}),
          ...(closed ? { persistentClosed: closed.pers, resetClosed: closed.reset } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
