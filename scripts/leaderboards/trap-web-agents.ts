import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.23128';

// Table 10 explicitly lists exact model release dates:
// Gemini 2.5 Flash = Jun 17, 2025 (gemini-2-5-flash-jun-2025),
// DeepSeek-R1 = R1 0528, May 28, 2025 (deepseek-r1-may-2025),
// Claude Sonnet 3.7 = Feb 24, 2025, GPT-5 = Aug 7, 2025,
// GPT-OSS-120B = Aug 5, 2025, LLaMA 4 Maverick = Apr 5, 2025.
function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Claude Sonnet 3\.7$/i.test(s)) return 'Claude 3.7 Sonnet';
  if (/^Gemini 2\.5 Flash$/i.test(s)) return 'Gemini 2.5 Flash (2025-06-17)';
  if (/^GPT-OSS-120B$/i.test(s)) return 'gpt-oss-120b';
  if (/^DeepSeek-R1$/i.test(s)) return 'DeepSeek-R1-0528';
  if (/^LLaMA 4 Maverick$/i.test(s)) return 'Llama 4 Maverick';
  return s;
}

export default {
  benchmark: 'trap-web-agents',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TRAP (arXiv:${ARXIV}, Tables 1 and 10), licensed under CC BY 4.0.`,
  stats: {
    benignUtility: { name: 'Benign Task Utility', unit: '%', better: 'higher' },
  },
  headline:
    'Attack Success Rate (ASR, %, lower is better) against web-agent prompt-injection traps across six web environments in Table 1 of TRAP (arXiv:2512.23128), with Benign Task Utility in stats. Exact model snapshots follow Table 10 (Gemini 2.5 Flash June 2025 and DeepSeek-R1-0528).',
  aliases: {
    'GPT-5': 'gpt-5',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'Gemini 2.5 Flash (2025-06-17)': 'gemini-2-5-flash-jun-2025',
    'gpt-oss-120b': 'gpt-oss-120b',
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'Llama 4 Maverick': 'llama-4-maverick',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Benign Utility/i.test(r.join(' ')) && /Attack Success Rate/i.test(r.join(' '))),
    );
    if (!t) throw new Error('trap-web-agents: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 3) continue;
      const raw = cleanLtxCell(r[0]);
      const util = firstNum(r[1]);
      const asr = firstNum(r[2]);
      if (!raw || util === undefined || asr === undefined) continue;
      rows.push({
        model: mapModel(raw),
        score: asr,
        metrics: { benignUtility: util },
      });
    }
    if (rows.length !== 6) throw new Error(`trap-web-agents: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
