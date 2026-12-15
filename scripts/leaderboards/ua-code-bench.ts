import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2511.05040';
const PAPER_URL = 'https://arxiv.org/abs/2511.05040';

export default {
  benchmark: 'ua-code-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from UA-Code-Bench (arXiv:2511.05040, Table 1).',
  parts: {
    passAt1: { name: 'Pass@1 (Accepted / 486)', group: 'Correctness', unit: '%', better: 'higher' },
  },
  stats: {
    accepted: { name: 'Accepted Solutions', unit: 'count', better: 'higher' },
    uniqueSolved: { name: 'Uniquely Solved Tasks (TOO)', unit: 'count', better: 'higher' },
    genErrors: { name: 'Generation Errors (GE)', unit: 'count', better: 'lower' },
    execErrors: { name: 'Execution Errors (EE)', unit: 'count', better: 'lower' },
  },
  headline:
    'Average partial-credit score (%) across 486 Ukrainian competitive programming tasks in Table 1 of the UA-Code-Bench paper (arXiv:2511.05040), with full-pass acceptance rate (Pass@1) in parts and accepted count, uniquely solved count, generation errors, and execution errors in stats. Higher is better. Undated Gemini 2.5 Pro is guarded.',
  aliases: {
    'GPT-OSS-20b': 'gpt-oss-20b',
    'GPT-OSS-120b': 'gpt-oss-120b',
    'Gemma-3-27b-it': 'gemma-3-27b',
    'Qwen2.5-Coder-32b-Instruct': 'qwen2-5-coder-32b-instruct',
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'Grok 3': 'grok-3',
    'Grok 4': 'grok-4',
    'Claude Opus 4': 'claude-opus-4',
    'o4-mini': 'o4-mini',
    o3: 'o3',
    'GPT-5': 'gpt-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 1\.\s*Overall code generation result per model/i,
      /The top group,/i,
      3000,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe =
      /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+(N\/A|\d+)\s+(\d+)\s+(\d+[.,]\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      let rawName = cleanCell(m[1]).replace(/^OpenAI\s+/i, '');
      let setting: string | undefined;
      const effM = rawName.match(/^(.+?)\s+(low|medium|high)$/i);
      if (effM) {
        rawName = effM[1].trim();
        setting = effM[2].toLowerCase();
      }
      const params = m[2] === 'N/A' ? undefined : Number(m[2]);
      const accepted = Number(m[3]);
      const score = round(Number(m[4].replace(',', '.')), 2);
      const uniqueSolved = Number(m[5]);
      const genErrors = Number(m[8]);
      const execErrors = Number(m[9]);
      const passAt1 = round((accepted / 486) * 100, 2);
      rows.push({
        model: guardSnapshot(rawName),
        ...(setting ? { setting } : {}),
        ...(params ? { params } : {}),
        score,
        metrics: { passAt1, accepted, uniqueSolved, genErrors, execErrors },
      });
    }
    if (rows.length !== 15) throw new Error(`ua-code-bench: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
