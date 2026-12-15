import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.2044.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'GPT-5-mini': 'GPT-5-mini',
  'GPT-4o': 'GPT-4o',
  'DeepSeek-Chat': 'DeepSeek-Chat (snapshot unspecified)',
  'LLaMA3.3-70B': 'Llama-3.3-70B-Instruct',
  'LLaMA3.1-70B': 'Llama-3.1-70B-Instruct',
  'LLaMA3.1-8B': 'Llama-3.1-8B-Instruct',
  'Qwen3-32B': 'Qwen3-32B',
  'Qwen3-8B': 'Qwen3-8B',
  'CLEM-8B': 'CLEM-8B',
};

const board: Leaderboard = {
  benchmark: 'changjuan',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.2044/',
  feed: FEED,
  terms: 'Table 2 from the ChangJuan Findings of ACL 2026 paper (2026.findings-acl.2044, ACL Anthology, CC BY 4.0).',
  headline: 'Kendall-Tau rank correlation (x100) between model-assigned and human book ratings on ChangJuan from Table 2, with Pearson and Spearman correlations (x100) in stats.',
  stats: {
    pearson: { name: 'Pearson Correlation (x100)', unit: 'score', better: 'higher' },
    spearman: { name: 'Spearman Correlation (x100)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Pearson\s+Spearman\s+Kendall-Tau/,
      /Table 2:\s*Correlation between human and model-assigned ratings/,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Closed-Source|Open-Source|Ours)\s+)?([A-Za-z][A-Za-z0-9.\-]+)\s+(-?\d+\.\d+)\s+[\d.eE+-]+\s+(-?\d+\.\d+)\s+[\d.eE+-]+\s+(-?\d+\.\d+)\s+[\d.eE+-]+\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const pearson = Number(m[2]);
      const spearman = Number(m[3]);
      const kendall = Number(m[4]);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: kendall,
        metrics: {
          pearson,
          spearman,
        },
      });
    }
    if (rows.length < 10) throw new Error('ChangJuan Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
