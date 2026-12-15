import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-naacl.230.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.17736';

export default {
  benchmark: 'mojobench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MojoBench (NAACL 2025 Findings, Table 4), licensed under CC BY 4.0.',
  headline:
    'Pass@1 functional unit-test pass rate (%) on HumanEval-Mojo in Table 4 of the MojoBench paper (NAACL 2025 Findings). Higher is better. Undated Mistral, GPT-4o, and Claude 3.5 Sonnet checkpoints are guarded.',
  aliases: {
    'Codestral 23B': 'codestral',
    'Code-Qwen 7B': 'codeqwen1-5-7b',
    'DeepSeek-Coder 33B': 'deepseek-coder-33b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Models\s+Type\s+Param\s+Pass@1/i, /Table 4:/i, 3000);
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z0-9._-]+)\s+(Open|Close)\s+(\d+B|–|-)\s+(\d+(?:\.\d+)?)%/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = m[1].trim();
      const param = m[3].trim();
      const pass1 = Number(m[4]);
      let model: string;
      if (/^Mistral$/i.test(rawName)) model = 'Mistral-7B (snapshot unspecified)';
      else if (/^(?:GPT-4o|Claude-3\.5-Sonnet)$/i.test(rawName)) model = guardSnapshot(rawName);
      else if (/\d+B/.test(param)) model = `${rawName} ${param}`;
      else model = guardSnapshot(rawName);
      rows.push({ model, score: pass1 });
    }
    if (rows.length !== 13) throw new Error(`mojobench: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
