import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-nac-tables.ts';

// Exact model checkpoints reported in Section 3.1 of the paper
const MODEL_MAP: Record<string, string> = {
  'gpt-4|N/A': 'gpt-4-turbo-1106',
  'gpt-3.5|N/A': 'gpt-3.5-turbo-1106',
  'DeepSeek Coder|33B': 'DeepSeek-Coder-33B-Base',
  'DeepSeek Coder|6.7B': 'DeepSeek-Coder-6.7B-Base',
  'StarCoder 2|15B': 'StarCoder2-15B',
  'StarCoder 2|7B': 'StarCoder2-7B',
  'CodeLLaMa|13B': 'CodeLlama-13B',
  'CodeLLaMa|7B': 'CodeLlama-7B',
};

const board: Leaderboard = {
  benchmark: 'evocodebench-neurips',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97531',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/6a059625a6027aca18302803743abaa2-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 4 (with model checkpoints from Section 3.1) from the EvoCodeBench paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: 'Pass@1 on EvoCodeBench-2403 across Local File Infilling, Local File Completion, and Without Context settings.',
  stats: {
    pass5: { name: 'Pass@5', unit: '%' },
    pass10: { name: 'Pass@10', unit: '%' },
    recall1: { name: 'Recall@1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+4:\s*Pass@k and Recall@k/, /Table\s+[56]:|Experimental Results|3\.3\s+|\n4\s+[A-Z]/, 6000);
    const rows: LeaderboardRow[] = [];
    let setting = 'Local File (Infilling)';
    for (const line of sec.split(/\r?\n/)) {
      if (/Local File \(Infilling\)/i.test(line)) { setting = 'Local File (Infilling)'; continue; }
      if (/Local File \(Completion\)/i.test(line)) { setting = 'Local File (Completion)'; continue; }
      if (/Without Context/i.test(line)) { setting = 'Without Context'; continue; }
      const m = line.match(/^\s*(.+?)\s+(N\/A|\d+(?:\.\d+)?B)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const base = cleanCell(m[1]);
      const sz = m[2];
      if (!base || isRefRow(base)) continue;
      const model = MODEL_MAP[base + '|' + sz] ?? guardSnapshot(sz === 'N/A' ? base : base + '-' + sz);
      rows.push({
        model,
        setting,
        score: Number(m[3]),
        metrics: {
          pass5: Number(m[5]),
          pass10: Number(m[6]),
          recall1: Number(m[7]),
        },
      });
    }
    return rows;
  },
};

export default board;
