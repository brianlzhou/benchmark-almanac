import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'evolink-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.34400',
  feed: 'https://arxiv.org/html/2611.34400',
  terms: 'Tables 2, 3, and 4 from the EvoLink-Bench paper (arXiv:2611.34400, CC BY 4.0).',
  harnesses: 'system',
  headline: 'Mean L1 and L2 evolving-agent reward across five agent frameworks on EvoLink-Bench.',
  stats: {
    l2AllTurnsDelta: { name: 'L2 evolving minus frozen reward, all 144 turns', unit: 'score' },
    l2ProbeDelta: { name: 'L2 evolving minus frozen reward, 30 probes', unit: 'score' },
    l2ProbeFrozen: { name: 'L2 frozen reward, 30 probes', unit: 'score' },
    l2ProbeEvolving: { name: 'L2 evolving reward, 30 probes', unit: 'score' },
    l1Evolving: { name: 'L1 Evolving Score', unit: '%' },
    l2Evolving: { name: 'L2 Evolving Score', unit: '%' },
    l1Reset: { name: 'L1 Reset Baseline', unit: '%' },
    l2Reset: { name: 'L2 Reset Baseline', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.34400');
    const tables = parseLtxTables(html);
    const specs: Array<{ re: RegExp; model: string }> = [
      { re: /Table\s+2\b.*DeepSeek V4 Flash/i, model: 'DeepSeek V4 Flash' },
      { re: /Table\s+3\b.*GLM-5\.3/i, model: 'GLM-5.3' },
      { re: /Table\s+4\b.*GPT-6\.1 Terra/i, model: 'GPT-6.1 Terra' },
    ];
    const probe = tables.find((t) => /^Table 14\b.*L2 probe sensitivity/i.test(t.caption) &&
      t.rows[1]?.join('|') === 'Backbone|Framework|Frozen|Evolving|All turns|Probes');
    const byPair = new Map<string, Record<string, number>>();
    for (const r of probe?.rows.slice(2) ?? []) {
      const numbers = r.slice(2).map((v) => v.trim().replace(/^([+-])\s+/, '$1'));
      if (numbers.length !== 4 || numbers.some((v) => !/^[+-]?\d+(?:\.\d+)?$/.test(v))) continue;
      const [l2ProbeFrozen, l2ProbeEvolving, l2AllTurnsDelta, l2ProbeDelta] = numbers.map(Number);
      byPair.set(JSON.stringify([r[0], r[1]]), { l2ProbeFrozen, l2ProbeEvolving, l2AllTurnsDelta, l2ProbeDelta });
    }
    const rows: LeaderboardRow[] = [];
    for (const spec of specs) {
      const tbl = tables.find((t) => spec.re.test(t.caption));
      if (!tbl) continue;
      for (const r of tbl.rows) {
        const fw = r[0]?.trim() ?? '';
        if (!fw || /^framework$/i.test(fw) || isRefRow(fw)) continue;
        const l1r = firstNum(r[1]);
        const l1e = firstNum(r[3]);
        const l2r = firstNum(r[4]);
        const l2e = firstNum(r[6]);
        if (l1e === undefined || l2e === undefined) continue;
        rows.push({
          model: guardSnapshot(spec.model),
          harness: fw,
          score: round((l1e + l2e) / 2, 2),
          metrics: {
            ...byPair.get(JSON.stringify([spec.model, fw])),
            l1Evolving: l1e,
            l2Evolving: l2e,
            ...(l1r !== undefined ? { l1Reset: l1r } : {}),
            ...(l2r !== undefined ? { l2Reset: l2r } : {}),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
