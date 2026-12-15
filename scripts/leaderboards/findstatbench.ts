import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2607.18260';
const PAPER_URL = 'https://arxiv.org/abs/2607.18260';

export default {
  benchmark: 'findstatbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FindStatBench (arXiv:2607.18260, Table 2).',
  parts: {
    instanceAcc: { name: 'Instance Accuracy', group: 'Granularity', unit: '%', better: 'higher' },
    statInstAcc: { name: 'Statistic Instance Accuracy', group: 'Task Type', unit: '%', better: 'higher' },
    mapInstAcc: { name: 'Map Instance Accuracy', group: 'Task Type', unit: '%', better: 'higher' },
  },
  stats: {
    mapStatRatio: { name: 'Map-to-Statistic Ratio', unit: 'score', better: 'higher' },
  },
  headline:
    'Full-corpus strict task accuracy (%) across all 11 evaluated systems in Table 2 of the FindStatBench paper (arXiv:2607.18260), with overall, statistic, and map instance accuracy in parts and map-to-statistic ratio in stats. Higher is better. Undated Gemini 2.5 Flash is guarded.',
  aliases: {
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'GPT-5.4-mini': 'gpt-5-4-mini',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'gpt-oss-120b': 'gpt-oss-120b',
    'gpt-oss-20b': 'gpt-oss-20b',
    'Qwen3-235B-A22B-Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen3-Coder-480B-A35B-Instruct': 'qwen3-coder-480b-a35b',
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'Llama-3.3-70B-Instruct-Turbo': 'llama-3-3-70b-instruct',
    'Qwen2.5-7B-Instruct-Turbo': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Task\s+Inst\.\s+Stat\.\s+inst\./i,
      /Table 2:\s*Full-corpus accuracy on FindStatBench/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^(?:Model|Closed-source|Open-weight)/i.test(rawName)) continue;
      const [taskAcc, instanceAcc, statInstAcc, mapInstAcc, mapStatRatio] = m.slice(2, 7).map(Number);
      rows.push({
        model: guardSnapshot(rawName),
        score: taskAcc,
        metrics: { instanceAcc, statInstAcc, mapInstAcc, mapStatRatio },
      });
    }
    if (rows.length !== 11) throw new Error(`findstatbench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
