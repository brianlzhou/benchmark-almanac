import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.30979';

export default {
  benchmark: 'ccrv-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CCRV-Bench (arXiv:${ARXIV}) HTML Tables 2 and 11.`,
  headline: 'CCRV-Bench effective Deep Causal Reasoning accuracy (eDCR %) under physical constraints across 14 VLMs from Table 2, with baseline DCR and constraint DCR in stats.',
  stats: {
    capacityEstimate: { name: 'Estimated open-model-equivalent capacity', unit: 'billions', note: 'Table 11 labels these estimates separately from disclosed parameter counts.' },
    dcrBaseline: { name: 'Baseline DCR', unit: '%', better: 'higher' },
    dcrConstraint: { name: 'Constraint DCR', unit: '%', better: 'higher' },
    csr: { name: 'Constraint satisfaction rate (CSR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const sizes = tables.find(x => /^Table 11: Overview/.test(x.caption) && x.rows[0]?.[1] === 'Parameters (B)');
    if (!sizes) throw new Error('CCRV-Bench model sizes missing');
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /eDCR/i.test((x.rows[1] ?? []).join(' ')));
    if (!t) throw new Error('ccrv-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const edcr = firstNum(r[10]);
      if (edcr === undefined) continue;
      const metrics: Record<string, number> = {};
      const base = firstNum(r[4]); if (base !== undefined) metrics.dcrBaseline = round(base, 1);
      const cons = firstNum(r[8]); if (cons !== undefined) metrics.dcrConstraint = round(cons, 1);
      const csr = firstNum(r[9]); if (csr !== undefined) metrics.csr = round(csr, 1);
      const size = sizes.rows.filter(row => row[0] === name);
      if (size.length !== 1) throw new Error('Expected one CCRV size row for ' + name);
      const value = size[0][1];
      const estimate = /^∼ (\d+(?:\.\d+)?)$/.exec(value);
      if (estimate) metrics.capacityEstimate = Number(estimate[1]);
      rows.push({
        ...(/^\d+(?:\.\d+)?$/.test(value) ? { params: Number(value) } : {}),
        model: guardSnapshot(name),
        score: round(edcr, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`ccrv-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
