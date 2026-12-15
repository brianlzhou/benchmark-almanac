import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.185.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.11935';

export default {
  benchmark: 'chartedit',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ChartEdit (ACL 2025 Findings, 2025.findings-acl.185, Table 3), licensed under CC BY 4.0.',
  parts: {
    wo_code_level: { name: 'Code-Level (Chart w/o Code)', group: 'Chart w/o Code', unit: 'score', better: 'higher' },
    wo_chart_level: { name: 'Chart-Level (Chart w/o Code)', group: 'Chart w/o Code', unit: 'score', better: 'higher' },
    w_code_level: { name: 'Code-Level (Chart w/ Code)', group: 'Chart w/ Code', unit: 'score', better: 'higher' },
    w_chart_level: { name: 'Chart-Level (Chart w/ Code)', group: 'Chart w/ Code', unit: 'score', better: 'higher' },
  },
  stats: {
    wo_exec_rate: { name: 'Execution Rate (Chart w/o Code)', unit: '%', better: 'higher' },
    w_exec_rate: { name: 'Execution Rate (Chart w/ Code)', unit: '%', better: 'higher' },
  },
  headline:
    'Unweighted mean of the four GPT-4o-judged quality scores (Code-Level and Chart-Level across both Chart w/o Code and Chart w/ Code tasks, 0 to 100 scale) from Table 3 of the ChartEdit paper (ACL 2025 Findings). Higher is better. Undated GPT-4o and Claude-3.5-Sonnet snapshots are guarded.',
  aliases: {
    'Phi3.5-Vision': 'phi-3-5-vision-instruct',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Chart w\/o Code\s+Chart w\/ Code/i, /Table 3:/i, 5000);
    const parsed = parsePdfRows(sec, { minNums: 6, maxNums: 6 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const cleanName = r.label.replace(/\s*\([^)]*\d{4}[a-z]?\)\s*$/i, '').trim();
      const [woExec, woCode, woChart, wExec, wCode, wChart] = r.nums;
      const model = guardSnapshot(cleanName);
      rows.push({
        model,
        score: round((woCode + woChart + wCode + wChart) / 4, 2),
        metrics: {
          wo_code_level: woCode,
          wo_chart_level: woChart,
          w_code_level: wCode,
          w_chart_level: wChart,
          wo_exec_rate: woExec,
          w_exec_rate: wExec,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`chartedit: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
