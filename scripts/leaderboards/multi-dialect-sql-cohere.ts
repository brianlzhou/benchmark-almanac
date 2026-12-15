import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const ARXIV = '2504.00698';
const PDF_URL = `https://arxiv.org/pdf/${ARXIV}`;

export default {
  benchmark: 'multi-dialect-sql-cohere',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: PDF_URL,
  terms: 'Evaluation scores reported in Table 14 of arXiv:2504.00698 (Cohere, 2025).',
  headline: 'Sample-weighted average execution accuracy (%) across five internal SQL dialects (SQLite, PostgreSQL, MySQL, PL/SQL, T-SQL) from Table 14 of the Command A report.',
  aliases: {
    'Command A': 'cohere-command-a',
    'Command R7B': 'command-r7b-12-2024',
    'Command R Refresh': 'c4ai-command-r-08-2024',
    'Command R+ Refresh': 'command-r-plus',
    'Llama 3.3 70B Instruct': 'llama-3-3-70b-instruct',
    'Qwen 2.5 72B Instruct': 'qwen2-5-72b',
    'Llama 3.1 405B Instruct': 'llama-3-1-405b',
    'DeepSeek V3': 'deepseek-v3',
  },
  parts: {
    sqlite: 'SQLite',
    postgresql: 'PostgreSQL',
    mysql: 'MySQL',
    plsql: 'PL/SQL',
    tsql: 'T-SQL',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const lines = text.split('\n');
    const capIdx = lines.findIndex((l) => /Table 14:\s+SQL Generation Benchmarks/.test(l));
    if (capIdx < 0) throw new Error('multi-dialect-sql-cohere: Table 14 caption not found');

    const rows: LeaderboardRow[] = [];
    for (let i = Math.max(0, capIdx - 16); i < capIdx; i++) {
      const m = lines[i].match(
        /^\s*([A-Za-z][A-Za-z0-9.+ -]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      const model = raw === 'Mistral Large 2' ? 'Mistral Large 2 (snapshot unspecified)' : raw;
      rows.push({
        model,
        score: Number(m[5]),
        metrics: {
          sqlite: Number(m[6]),
          postgresql: Number(m[7]),
          mysql: Number(m[8]),
          plsql: Number(m[9]),
          tsql: Number(m[10]),
        },
      });
    }
    if (rows.length !== 10) throw new Error(`multi-dialect-sql-cohere: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
