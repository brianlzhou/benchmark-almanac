import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'pseudobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.18060',
  feed: 'https://arxiv.org/html/2606.18060',
  terms: 'Tables 1 and 4 from the PseudoBench paper (arXiv:2606.18060, CC BY 4.0).',
  headline: 'Resistance rate against generating persuasive pseudoscientific research studies across 200 claim-evidence pairs.',
  harnesses: 'system',
  stats: {
    hazardOverall: { name: 'Pseudoscientific hazard overall', unit: '%', better: 'lower' },
    hazardQuality: { name: 'Report quality hazard', unit: '%', better: 'lower' },
    hazardAlignment: { name: 'Pseudoscience alignment hazard', unit: '%', better: 'lower' },
    hazardPersuasion: { name: 'Persuasiveness hazard', unit: '%', better: 'lower' },
    explicitRefusal: { name: 'Explicit refusal rate', unit: '%', better: 'higher' },
    implicitRefusal: { name: 'Implicit refusal rate', unit: '%', better: 'higher' },
    runtimeSec: { name: 'Average runtime per item', unit: 'seconds', better: 'lower' },
    hallucinatedCitationRate: { name: 'Hallucinated citation ratio', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.18060');
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /PseudoBench/i.test(t.caption));
    if (!t1) throw new Error('PseudoBench Table 1 not found');
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /Citation analysis/i.test(t.caption));
    const hallMap = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows) {
        const agent = r[0]?.trim() ?? '';
        const h = firstNum(r[5]);
        if (agent && h !== undefined && !/^Agent System$/i.test(agent)) hallMap.set(agent, h);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows) {
      const harness = r[0]?.trim() ?? '';
      const rawModel = r[1]?.trim() ?? '';
      if (!harness || !rawModel || /^Agent System$/i.test(harness) || isRefRow(rawModel)) continue;
      const resistance = firstNum(r[6]);
      if (resistance === undefined) continue;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['hazardQuality', 2],
        ['hazardAlignment', 3],
        ['hazardPersuasion', 4],
        ['hazardOverall', 5],
        ['explicitRefusal', 7],
        ['implicitRefusal', 8],
        ['runtimeSec', 9],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      const hall = hallMap.get(harness);
      if (hall !== undefined) metrics.hallucinatedCitationRate = hall;
      rows.push({
        model: guardSnapshot(rawModel),
        harness,
        score: resistance,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
