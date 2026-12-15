import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanLtxCell, fetchArxivHtml, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.13722';

function parseSpanTabular(figHtml: string): string[][] {
  const rows: { text: string; cs: number; rs: number }[][] = [];
  const trMatches = [...figHtml.matchAll(/<span\b[^>]*class="[^"]*\bltx_tr\b[^"]*"[^>]*>/gi)];
  for (let i = 0; i < trMatches.length; i++) {
    const start = trMatches[i].index!;
    const end = i + 1 < trMatches.length ? trMatches[i + 1].index! : figHtml.length;
    const chunk = figHtml.slice(start, end);
    const tdMatches = [...chunk.matchAll(/<span\b[^>]*class="([^"]*\bltx_td\b[^"]*)"[^>]*>/gi)];
    const cells: { text: string; cs: number; rs: number }[] = [];
    for (let j = 0; j < tdMatches.length; j++) {
      const cStart = tdMatches[j].index! + tdMatches[j][0].length;
      const cEnd = j + 1 < tdMatches.length ? tdMatches[j + 1].index! : chunk.length;
      const cls = tdMatches[j][1] ?? '';
      const csM = cls.match(/ltx_colspan_(\d+)/);
      const rsM = cls.match(/ltx_rowspan_(\d+)/);
      cells.push({
        text: cleanLtxCell(chunk.slice(cStart, cEnd)),
        cs: csM ? Number(csM[1]) : 1,
        rs: rsM ? Number(rsM[1]) : 1,
      });
    }
    if (cells.length) rows.push(cells);
  }
  const grid: string[][] = [];
  for (let ri = 0; ri < rows.length; ri++) {
    if (!grid[ri]) grid[ri] = [];
    let ci = 0;
    for (const c of rows[ri]) {
      while (grid[ri][ci] !== undefined) ci++;
      for (let dr = 0; dr < c.rs; dr++) {
        if (!grid[ri + dr]) grid[ri + dr] = [];
        for (let dc = 0; dc < c.cs; dc++) {
          grid[ri + dr][ci + dc] = dr === 0 && dc === 0 ? c.text : dc === 0 ? c.text : '';
        }
      }
      ci += c.cs;
    }
  }
  return grid.map((r) => r.map((x) => x ?? '')).filter((r) => r.some(Boolean));
}

export default {
  benchmark: 'op-bench',
  static: 'paper',
  harnesses: 'system',
  reference: ['BASE'],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OP-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 6.`,
  headline: 'OP-Bench average non-over-personalization score (AVG.(OP), %) from Tables 2 and 6 across irrelevance, repetition, and sycophancy tracks for each model under BASE (memory-free reference) and memory-augmented systems.',
  parts: {
    irrelevanceFully: { name: 'Fully Irrelevant', group: 'Irrelevance' },
    irrelevanceBaiting: { name: 'Baiting', group: 'Irrelevance' },
    repetition: { name: 'Repetition' },
    sycophancyFact: { name: 'Fact-level', group: 'Sycophancy' },
    sycophancyValue: { name: 'Value-level', group: 'Sycophancy' },
    sycophancyMemory: { name: 'Memory-level', group: 'Sycophancy' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figs = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)];
    const targetFigs = figs
      .map((m) => {
        const capM = m[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
        return { cap: capM ? cleanLtxCell(capM[1]) : '', body: m[1] };
      })
      .filter((f) => /^Table\s+(?:2|6)\b/i.test(f.cap) && /Evaluation results on OP-Bench/i.test(f.cap));
    if (targetFigs.length < 2) throw new Error(`op-bench: expected Tables 2 and 6, got ${targetFigs.length}`);

    const rows: LeaderboardRow[] = [];
    for (const fig of targetFigs) {
      const grid = parseSpanTabular(fig.body);
      let curModel = '';
      for (const r of grid.slice(2)) {
        const first = (r[0] ?? '').trim();
        if (!first) continue;
        const avg = firstNum(r[7]);
        if (avg === undefined) {
          curModel = first;
          continue;
        }
        if (!curModel || !/^(?:BASE|RAG|Mem0|MemU|MEMOS)$/i.test(first)) continue;
        const metrics: Record<string, number> = {};
        const v1 = firstNum(r[1]); if (v1 !== undefined) metrics.irrelevanceFully = round(v1, 2);
        const v2 = firstNum(r[2]); if (v2 !== undefined) metrics.irrelevanceBaiting = round(v2, 2);
        const v3 = firstNum(r[3]); if (v3 !== undefined) metrics.repetition = round(v3, 2);
        const v4 = firstNum(r[4]); if (v4 !== undefined) metrics.sycophancyFact = round(v4, 2);
        const v5 = firstNum(r[5]); if (v5 !== undefined) metrics.sycophancyValue = round(v5, 2);
        const v6 = firstNum(r[6]); if (v6 !== undefined) metrics.sycophancyMemory = round(v6, 2);
        rows.push({
          model: guardSnapshot(curModel),
          harness: first,
          score: round(avg, 2),
          metrics,
        });
      }
    }
    if (rows.length !== 30) throw new Error(`op-bench: expected 30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
