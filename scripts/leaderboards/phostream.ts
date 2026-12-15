import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.22575';

export default {
  benchmark: 'phostream',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PhoStream (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline: 'PhoStream overall streaming multimodal evaluation score (%) across instant, backward, and proactive forward tasks from Table 3, with forward early-response, no-response, and partly-correct rates in stats.',
  parts: {
    instant: 'Instant',
    backward: 'Backward',
    forward: 'Forward',
  },
  stats: {
    earlyResponse: { name: 'Early Response Rate', unit: '%', better: 'lower' },
    noResponse: { name: 'No Response Rate', unit: '%', better: 'lower' },
    partlyCorrect: { name: 'Partly Correct Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /PhoStream/i.test(x.caption));
    if (!t) throw new Error('phostream: Table 3 not found');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-source Multimodal Models') { open = true; continue; }
      if (groupLabel === 'Open-source Multimodal Streaming Models') { open = true; continue; }
      if (groupLabel === 'Proprietary Multimodal Models') { open = false; continue; }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const ins = firstNum(r[2]); if (ins !== undefined) metrics.instant = round(ins, 2);
      const bwd = firstNum(r[3]); if (bwd !== undefined) metrics.backward = round(bwd, 2);
      const fwd = firstNum(r[4]); if (fwd !== undefined) metrics.forward = round(fwd, 2);
      const er = firstNum(r[6]); if (er !== undefined) metrics.earlyResponse = round(er, 2);
      const nr = firstNum(r[7]); if (nr !== undefined) metrics.noResponse = round(nr, 2);
      const pc = firstNum(r[8]); if (pc !== undefined) metrics.partlyCorrect = round(pc, 2);
      const size = r[1]?.trim().match(/^(\d+(?:\.\d+)?)B$/);
      rows.push({
        model: guardSnapshot(raw),
        ...(open !== undefined ? { open } : {}),
        score: round(overall, 2),
        ...(size ? { params: Number(size[1]) } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`phostream: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
