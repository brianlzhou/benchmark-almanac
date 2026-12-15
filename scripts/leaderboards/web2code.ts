import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const board: Leaderboard = {
  benchmark: 'web2code',
  static: 'paper',
  url: 'https://arxiv.org/abs/2406.20098',
  feed: 'https://arxiv.org/html/2406.20098',
  terms: 'Table 3 from the Web2Code paper (arXiv:2406.20098, CC BY 4.0).',
  headline: 'Overall Webpage Code Generation Benchmark (WCGB) score across visual structure, content, text, and UI quality (0 to 10 scale) for stock base LLMs and Web2Code SFT checkpoints.',
  stats: {
    vsa: { name: 'Visual Structure & Alignment', unit: 'score' },
    cad: { name: 'Color & Aesthetic Design', unit: 'score' },
    tcc: { name: 'Textual & Content Consistency', unit: 'score' },
    uii: { name: 'User Interface & Interactivity', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2406.20098');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /WCGB/i.test(t.caption));
    if (!tbl) throw new Error('Web2Code Table 3 not found');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /llm backbone/i.test(raw) || isRefRow(raw)) continue;
      const hasTick = [r[1], r[2], r[3], r[4]].map((c) => /✓|✔/.test(c ?? ''));
      const tickCount = hasTick.filter(Boolean).length;
      if (tickCount !== 0 && tickCount !== 4) continue;
      const ov = firstNum(r[9]);
      if (ov === undefined) continue;
      const cleanName = raw.replace(/^CystalCoder-7B$/i, 'CrystalCoder-7B');
      const modelName = tickCount === 4 ? cleanName + '-Web2Code-SFT' : guardSnapshot(cleanName);
      if (seen.has(modelName)) continue;
      seen.add(modelName);
      rows.push({
        model: modelName,
        score: ov,
        metrics: {
          ...(firstNum(r[5]) !== undefined ? { vsa: firstNum(r[5])! } : {}),
          ...(firstNum(r[6]) !== undefined ? { cad: firstNum(r[6])! } : {}),
          ...(firstNum(r[7]) !== undefined ? { tcc: firstNum(r[7])! } : {}),
          ...(firstNum(r[8]) !== undefined ? { uii: firstNum(r[8])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
