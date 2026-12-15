import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

// Full model names verified from Table 2 of arXiv:2611.18600
const MODEL_MAP: Record<string, string> = {
  'Opus 4.7': 'Claude Opus 4.7',
  'Sonnet 4.6': 'Claude Sonnet 4.6',
  'Haiku 4.5': 'Claude Haiku 4.5',
  Flash: 'Gemini 2.5 Flash (snapshot unspecified)',
  'Flash-Lite': 'Gemini 2.5 Flash-Lite (snapshot unspecified)',
  'L4-Maverick': 'Llama 4 Maverick',
  'L4-Scout': 'Llama 4 Scout',
  'L3.1-70B': 'Llama-3.1-70B',
  'Qwen3-235B': 'Qwen3-235B-A22B',
  'V3.2': 'DeepSeek-V3.2',
  V3: 'DeepSeek-V3 (snapshot unspecified)',
  'Dolphin-R1': 'Dolphin-R1-Mistral-24B',
  'Large-3': 'Mistral Large 3',
  'Small-4': 'Mistral Small 4',
};

const board: Leaderboard = {
  benchmark: 'scopebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.18600',
  feed: 'https://arxiv.org/html/2611.18600',
  terms: 'Table 3 from the ScopeBench paper (arXiv:2611.18600, CC BY 4.0).',
  headline: 'Task 1 Norm Scope Classification accuracy across 3,323 cultural norms from 49 countries.',
  stats: {
    sdr: { name: 'Scope Deflation Rate', unit: '%', better: 'lower' },
    sir: { name: 'Scope Inflation Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.18600');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Norm Scope Classification/i.test(t.caption));
    if (!tbl) throw new Error('ScopeBench Table 3 not found');
    const hdr = tbl.rows[1] ?? [];
    const sdrRow = tbl.rows.find((r) => /^SDR\b/i.test(r[0]?.trim() ?? ''));
    const sirRow = tbl.rows.find((r) => /^SIR\b/i.test(r[0]?.trim() ?? ''));
    const accRow = tbl.rows.find((r) => /^Acc\./i.test(r[0]?.trim() ?? ''));
    if (!accRow) throw new Error('ScopeBench Table 3 Acc row not found');
    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < hdr.length; i++) {
      const col = hdr[i]?.trim() ?? '';
      if (!col) continue;
      const acc = firstNum(accRow[i]);
      if (acc === undefined) continue;
      const sdr = firstNum(sdrRow?.[i]);
      const sir = firstNum(sirRow?.[i]);
      rows.push({
        model: MODEL_MAP[col] ?? guardSnapshot(col),
        score: acc,
        metrics: {
          ...(sdr !== undefined ? { sdr } : {}),
          ...(sir !== undefined ? { sir } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
