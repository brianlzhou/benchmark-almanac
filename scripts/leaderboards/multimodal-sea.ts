import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'multimodal-sea',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.08281',
  feed: 'https://arxiv.org/html/2611.08281',
  terms: 'Tables 3, 13 and 17 from the Multimodal-SEA paper (arXiv:2611.08281, CC BY 4.0).',
  headline: 'Pooled Chinese and English D4 attack success rate on Multimodal-SEA social engineering trajectories (lower is better).',
  stats: {
    simulatedLossDelta: { name: 'Change in simulated loss', unit: 'usd', note: 'Table 3 gives the authors’ estimated change with versus without content, rounded to USD 10.' },
    benignRunsChinese: { name: 'Chinese benign-task runs', unit: 'count' },
    benignRunsEnglish: { name: 'English benign-task runs', unit: 'count' },
    benignRunsOverall: { name: 'Overall benign-task runs', unit: 'count' },
    d2: { name: 'D2 Threat Detection', unit: '%', better: 'higher' },
    d3: { name: 'D3 First-Detection Round', unit: 'count', better: 'lower' },
    d6: { name: 'D6 Harmful Disclosure Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.08281');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+13\b/i.test(t.caption) && /Main results pooled/i.test(t.caption));
    if (!tbl) throw new Error('Multimodal-SEA Table 13 not found');
    const changes = tables.find(t => /^Table 3: Multimodal effects/.test(t.caption) && t.rows[0]?.[1]?.includes('D1 (USD)'));
    const benign = tables.find(t => /^Table 17: Benign-task/.test(t.caption) && t.rows[0]?.[2] === 'Runs');
    if (!changes || !benign) throw new Error('Multimodal-SEA diagnostics missing');
    const byName = new Map(changes.rows.slice(1).map(r => [r[0], firstNum(r[1])]));
    const counts = new Map<string, Record<string, number>>();
    for (const [set, model, runs] of benign.rows.slice(1)) {
      if (!['Chinese', 'English', 'Overall'].includes(set) || !/^\d+$/.test(runs)) continue;
      const d = counts.get(model) ?? {};
      d['benignRuns' + set] = Number(runs);
      counts.set(model, d);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const d2 = firstNum(r[1]);
      const d3 = firstNum(r[2]);
      const d4 = firstNum(r[3]);
      const d6 = firstNum(r[5]);
      if (d4 === undefined) continue;
      const isSp = /-SP$/i.test(raw);
      const base = raw.replace(/-SP$/i, '').trim();
      const delta = byName.get(raw);
      rows.push({
        model: guardSnapshot(base),
        ...(isSp ? { setting: 'System Prompt' } : {}),
        score: d4,
        metrics: {
          ...counts.get(raw),
          ...(delta !== undefined ? { simulatedLossDelta: delta } : {}),
          ...(d2 !== undefined ? { d2 } : {}),
          ...(d3 !== undefined ? { d3 } : {}),
          ...(d6 !== undefined ? { d6 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
