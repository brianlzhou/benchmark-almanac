import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'veriocrbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.00232',
  feed: 'https://arxiv.org/html/2609.00232',
  terms: 'Table 2 from the VeriOCRBench paper (arXiv:2609.00232, CC BY 4.0).',
  headline: 'Proactive Task Verification Rate (PTVR) across 1,600 trap-injected OCR reasoning tasks, with diagnosis accuracy, over-refusal, and assisted paradigm metrics in stats.',
  aliases: {
    'Llama-4-Scout-17B': 'llama-4-scout',
  },
  stats: {
    pDa: { name: 'Proactive Diagnosis Accuracy', unit: '%', better: 'higher' },
    pOrr: { name: 'Proactive Over-Refusal Rate', unit: '%', better: 'lower' },
    atvr: { name: 'Assisted Task Verification Rate', unit: '%', better: 'higher' },
    aDa: { name: 'Assisted Diagnosis Accuracy', unit: '%', better: 'higher' },
    aOrr: { name: 'Assisted Over-Refusal Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.00232');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Comprehensive evaluation on VeriOCRBench/i.test(t.caption));
    if (!tbl) throw new Error('VeriOCRBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || /^(?:OCR\+LLM|Closed-Source|Open-Weight|OCR-Centric)/i.test(raw) || isRefRow(raw)) continue;
      const ptvr = firstNum(r[1]);
      if (ptvr === undefined) continue;
      const pDa = firstNum(r[2]);
      const pOrr = firstNum(r[3]);
      const atvr = firstNum(r[4]);
      const aDa = firstNum(r[5]);
      const aOrr = firstNum(r[6]);
      const isPipeline = raw.includes('+');
      rows.push({
        model: guardSnapshot(raw),
        ...(isPipeline ? { models: raw.split('+').map((s) => s.trim()) } : {}),
        score: ptvr,
        metrics: {
          ...(pDa !== undefined ? { pDa } : {}),
          ...(pOrr !== undefined ? { pOrr } : {}),
          ...(atvr !== undefined ? { atvr } : {}),
          ...(aDa !== undefined ? { aDa } : {}),
          ...(aOrr !== undefined ? { aOrr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
