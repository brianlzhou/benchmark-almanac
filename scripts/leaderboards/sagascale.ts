import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTablesRaw, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.09723';

export default {
  benchmark: 'sagascale',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SagaScale (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline: 'SagaScale full-benchmark QA accuracy (%) across all 1,124 novel-length questions under Naive RAG, Agentic RAG, and Long Context settings from Table 3, separating non-reasoning and reasoning model modes.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find((x) => /Table 3\b/i.test(x.caption) && /Naïve RAG|Naive RAG/i.test(x.caption));
    if (!t) throw new Error('sagascale: Table 3 not found');

    const parsed: { base: string; mode?: 'non-thinking' | 'thinking'; nr: number; ar: number; lc: number }[] = [];
    const modeCount = new Map<string, number>();
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const nr = firstNum(r[2]), ar = firstNum(r[3]), lc = firstNum(r[4]);
      if (nr === undefined || ar === undefined || lc === undefined) continue;
      const isThinking = /‡/.test(raw);
      const isNonThinking = /†/.test(raw);
      const base = raw.replace(/\s*[†‡§⋆∗*]+/g, '').trim();
      const mode = isThinking ? 'thinking' : isNonThinking ? 'non-thinking' : undefined;
      modeCount.set(base, (modeCount.get(base) ?? 0) + 1);
      parsed.push({ base, mode, nr, ar, lc });
    }

    const rows: LeaderboardRow[] = [];
    for (const p of parsed) {
      const model = guardSnapshot(p.base);
      const dual = (modeCount.get(p.base) ?? 0) > 1;
      const suffix = dual && p.mode ? `, ${p.mode}` : '';
      rows.push({ model, setting: `naive RAG${suffix}`, score: round(p.nr, 1) });
      rows.push({ model, setting: `agentic RAG${suffix}`, score: round(p.ar, 1) });
      rows.push({ model, setting: `long context${suffix}`, score: round(p.lc, 1) });
    }
    if (rows.length !== 48) throw new Error(`sagascale: expected 48 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
