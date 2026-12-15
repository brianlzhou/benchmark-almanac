import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.698.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2408.10455';

export default {
  benchmark: 'rulearn',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from RULEARN (ACL Anthology 2025.findings-acl.698, Table 3), licensed under CC BY 4.0.',
  harnesses: 'system',
  reference: ['ReAct Agent'],
  parts: {
    functionOperator: { name: 'Function Operator', unit: '%', better: 'higher' },
    escapeRoom: { name: 'Escape Room', unit: '%', better: 'higher' },
    reactor: { name: 'Reactor', unit: '%', better: 'higher' },
  },
  headline:
    'Overall puzzle success rate (%) across all three RULEARN environments in Table 3 of the RULEARN paper (ACL 2025 Findings), treating ReAct Agent as the reference baseline and IDEA Agent as a system harness while excluding the Oracle-rule control and human baseline. Higher is better.',
  aliases: {
    'Gemma-7B': 'gemma-7b',
    'Llama3-8B': 'llama-3-8b',
    'Llama3-70B': 'llama-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 3:\s*Puzzle Success Rate/i, /and induction substantially enhances/i, 3500);
    const rows: LeaderboardRow[] = [];
    // Table 3 lists three 5-model blocks (Oracle-rule, ReAct Baseline, IDEA Ours) followed by Human.
    const modelLines: { model: string; nums: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(Gemma-7B|Llama3-8B|Llama3-70B|GPT-3\.5-Turbo|GPT-4o|Human)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)/,
      );
      if (!m) continue;
      if (m[1] === 'Human') continue;
      modelLines.push({
        model: guardSnapshot(m[1]),
        nums: [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])],
      });
    }
    if (modelLines.length !== 15) {
      throw new Error(`rulearn: expected 15 model rows across 3 blocks, got ${modelLines.length}`);
    }
    // Skip indices 0..4 (Oracle-rule Agent control); keep 5..9 (ReAct Agent) and 10..14 (IDEA Agent).
    for (let i = 5; i < 15; i++) {
      const { model, nums } = modelLines[i];
      const [allTypes, functionOperator, escapeRoom, reactor] = nums;
      rows.push({
        model,
        harness: i < 10 ? 'ReAct Agent' : 'IDEA Agent',
        score: allTypes,
        metrics: { functionOperator, escapeRoom, reactor },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
