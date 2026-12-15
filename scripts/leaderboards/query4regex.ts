import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-eacl.331.pdf';

const MODEL_MAP: Record<string, string> = {
  'Phi-4 (14B)': 'Phi-4',
  'gemma-3 (27B)': 'Gemma 3 27B',
  'Llama-3.3 (70B)': 'Llama 3.3 70B Instruct',
  'Phi-4-reasoning (14B)': 'Phi-4-reasoning',
  'gpt-oss (20B)': 'gpt-oss-20b',
  'gpt-oss (120B)': 'gpt-oss-120b',
};

const board: Leaderboard = {
  benchmark: 'query4regex',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-eacl.331/',
  feed: FEED,
  terms: 'Table 2 from the Query4Regex Findings of EACL 2026 paper (2026.findings-eacl.331, ACL Anthology, CC BY 4.0).',
  headline: 'Mean regex semantic equivalence (%) averaged across natural language (qNL) and formal DSL (qDSL) query scenarios from Table 2, with per-scenario semantic equivalence in parts and syntactic correctness and conditional semantic equivalence in stats.',
  parts: {
    nlSem: { name: 'Natural Language (qNL)', unit: '%' },
    dslSem: { name: 'Formal DSL (qDSL)', unit: '%' },
  },
  stats: {
    nlSyn: { name: 'qNL Syntactic Correctness', unit: '%', better: 'higher' },
    nlSemCond: { name: 'qNL Conditional Semantic Equivalence', unit: '%', better: 'higher' },
    dslSyn: { name: 'qDSL Syntactic Correctness', unit: '%', better: 'higher' },
    dslSemCond: { name: 'qDSL Conditional Semantic Equivalence', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+qN\s*L\s+qDSL/,
      /Table 2:\s*Overall performance on Query4Regex/,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]+\(\d+B\))\s+((?:\d+(?:\.\d+)?)(?:\s+\d+(?:\.\d+)?){11})\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      // Columns: qNL Zero (Syn, Sem, Sem†), qNL Five (Syn, Sem, Sem†), qDSL Zero (Syn, Sem, Sem†), qDSL Five (Syn, Sem, Sem†)
      rows.push({
        model,
        setting: 'zero-shot',
        score: round((nums[1] + nums[7]) / 2, 2),
        metrics: {
          nlSem: nums[1],
          dslSem: nums[7],
          nlSyn: nums[0],
          nlSemCond: nums[2],
          dslSyn: nums[6],
          dslSemCond: nums[8],
        },
      });
      rows.push({
        model,
        setting: 'five-shot',
        score: round((nums[4] + nums[10]) / 2, 2),
        metrics: {
          nlSem: nums[4],
          dslSem: nums[10],
          nlSyn: nums[3],
          nlSemCond: nums[5],
          dslSyn: nums[9],
          dslSemCond: nums[11],
        },
      });
    }
    if (rows.length < 12) throw new Error('Query4Regex Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
