import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact API model versions reported in Appendix D.1 of the paper
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (Nov 2024)',
  'GPT-4.1-mini': 'GPT-4.1 mini',
  'GPT-4.1': 'GPT-4.1',
  'GPT-O3-mini': 'o3-mini',
  'GPT-5-nano': 'GPT-5 nano',
  'GPT-5-mini': 'GPT-5 mini',
  'GPT-5': 'GPT-5',
  'Claude-3.5-Sonnet': 'Claude 3.5 Sonnet (snapshot unspecified)',
  'Claude-3.7-Sonnet': 'Claude 3.7 Sonnet',
  'Claude-4-Sonnet': 'Claude Sonnet 4',
  'Claude-4-Opus': 'Claude Opus 4',
  'Gemini-2.5-Flash': 'Gemini 2.5 Flash (snapshot unspecified)',
  'Gemini-2.5-Pro': 'Gemini 2.5 Pro (snapshot unspecified)',
  'Deepseek-V3': 'DeepSeek-V3 (snapshot unspecified)',
  'Deepseek-R1': 'DeepSeek-R1 (snapshot unspecified)',
  'Kimi-K2-Instruct': 'Kimi K2 (snapshot unspecified)',
  'Qwen3-Max': 'Qwen3-Max',
  'Qwen3-30B-A3B': 'Qwen3-30B-A3B',
  'QwQ-32B': 'QwQ-32B',
};

const board: Leaderboard = {
  benchmark: 'supchain-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.371/',
  feed: 'https://aclanthology.org/2026.findings-acl.371.pdf',
  terms: 'Table 1 from the SupChain-Bench paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'SOP-guided multi-step tool calling information retrieval accuracy on SupChain-Bench.',
  stats: {
    toolNoSop: { name: 'Tool Calling Accuracy (No SOP)', unit: '%', better: 'higher' },
    qaWithContext: { name: 'Supply Chain QA (With Context)', unit: '%', better: 'higher' },
    qaNoContext: { name: 'Supply Chain QA (No Context)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+1:\s*Overall performance of different models/, /4\s+Experiments/, 4000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\([+-]\d+\.\d+\)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*\([+-]\d+\.\d+\)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const qaNoContext = Number(m[2]);
      const qaWithContext = Number(m[3]);
      const toolNoSop = Number(m[4]);
      const toolWithSop = Number(m[5]);
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: toolWithSop,
        metrics: { toolNoSop, qaWithContext, qaNoContext },
      });
    }

    if (rows.length < 19) throw new Error(`SupChain-Bench Table 1 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
