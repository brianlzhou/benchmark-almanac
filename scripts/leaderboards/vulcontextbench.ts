import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'vulcontextbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.32601',
  feed: 'https://arxiv.org/html/2609.32601',
  terms: 'Table 2 from the VulContextBench paper (arXiv:2609.32601, CC BY 4.0).',
  headline: 'Declared block-level retrieval F1 across 111 audited vulnerability-introducing commits, scaled to percentages.',
  stats: {
    fileF1: { name: 'Declared File F1', unit: '%', better: 'higher' },
    lineF1: { name: 'Declared Line F1', unit: '%', better: 'higher' },
    blockPrecision: { name: 'Declared Block Precision', unit: '%', better: 'higher' },
    blockRecall: { name: 'Declared Block Recall', unit: '%', better: 'higher' },
    verdictAcc: { name: 'Verdict Accuracy', unit: '%', better: 'higher' },
    exploredBlockF1: { name: 'Explored Block F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.32601');
    const tables = parseLtxTables(html);
    const t2s = tables.filter((t) => /Table\s+2\b/i.test(t.caption) && /Retrieval at three granularities/i.test(t.caption));
    if (t2s.length < 2) throw new Error('VulContextBench Table 2 panels (a) and (b) not found');
    const exploredTbl = t2s[0];
    const declaredTbl = t2s[1];
    const exploredByModel = new Map<string, number>();
    for (const r of exploredTbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const bf1 = firstNum(r[6]);
      if (bf1 !== undefined) exploredByModel.set(name, round(bf1 * 100, 1));
    }
    const rows: LeaderboardRow[] = [];
    for (const r of declaredTbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const fileF1 = firstNum(r[3]);
      const blockP = firstNum(r[4]);
      const blockR = firstNum(r[5]);
      const blockF1 = firstNum(r[6]);
      const lineF1 = firstNum(r[9]);
      const verdictAcc = firstNum(r[10]);
      if (blockF1 === undefined) continue;
      const exploredBlockF1 = exploredByModel.get(name);
      rows.push({
        model: guardSnapshot(name),
        score: round(blockF1 * 100, 1),
        metrics: {
          ...(fileF1 !== undefined ? { fileF1: round(fileF1 * 100, 1) } : {}),
          ...(lineF1 !== undefined ? { lineF1: round(lineF1 * 100, 1) } : {}),
          ...(blockP !== undefined ? { blockPrecision: round(blockP * 100, 1) } : {}),
          ...(blockR !== undefined ? { blockRecall: round(blockR * 100, 1) } : {}),
          ...(verdictAcc !== undefined ? { verdictAcc: round(verdictAcc * 100, 1) } : {}),
          ...(exploredBlockF1 !== undefined ? { exploredBlockF1 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
