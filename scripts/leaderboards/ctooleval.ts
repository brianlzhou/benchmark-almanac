import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-acl.928.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-acl.928/';

export default {
  benchmark: 'ctooleval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CToolEval (ACL 2024 Findings, Tables 3 and 4), licensed under CC BY 4.0.',
  parts: {
    tool_matching_all: { name: 'Tool Matching Rate (All)', group: 'Tool Invocation', unit: '%', better: 'higher' },
    single_fa: { name: 'Single-Tool Fixed-Answer', group: 'Single-Tool', unit: '%', better: 'higher' },
    single_oe: { name: 'Single-Tool Open-Ended', group: 'Single-Tool', unit: '%', better: 'higher' },
    single_op: { name: 'Single-Tool Operational', group: 'Single-Tool', unit: '%', better: 'higher' },
    single_rt: { name: 'Single-Tool Real-Time', group: 'Single-Tool', unit: '%', better: 'higher' },
    multi_fa: { name: 'Multi-Tool Fixed-Answer', group: 'Multi-Tool', unit: '%', better: 'higher' },
    multi_oe: { name: 'Multi-Tool Open-Ended', group: 'Multi-Tool', unit: '%', better: 'higher' },
    multi_op: { name: 'Multi-Tool Operational', group: 'Multi-Tool', unit: '%', better: 'higher' },
    multi_rt: { name: 'Multi-Tool Real-Time', group: 'Multi-Tool', unit: '%', better: 'higher' },
  },
  headline:
    'Overall end-to-end task completion score (%) across all single-tool and multi-tool scenarios in Table 4 of the CToolEval paper (ACL 2024 Findings), with overall Tool Matching Rate (%) from Table 3 and per-category task completion scores in parts. Higher is better. Undated GPT-3.5-turbo is guarded.',
  aliases: {
    'InternLM-chat-20B': 'internlm-chat-20b',
    'Baichuan2-13B-Chat': 'baichuan2-13b-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t3Idx = text.indexOf('Table 3: Evaluation results of the tool invocation');
    const sec3 = text.slice(Math.max(0, t3Idx - 2200), t3Idx);
    const tmrMap = new Map<string, number>();
    for (const r of parsePdfRows(sec3, { minNums: 9, maxNums: 9 })) {
      tmrMap.set(r.label.toLowerCase(), r.nums[8]);
    }

    const sec4 = sliceBetween(
      text.slice(t3Idx),
      /Model\s+Single-tool\s+Multi-tool\s+All/i,
      /Table 4:/i,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    for (const r of parsePdfRows(sec4, { minNums: 9, maxNums: 9 })) {
      const [sFa, sOe, sOp, sRt, mFa, mOe, mOp, mRt, all] = r.nums;
      const tmr = tmrMap.get(r.label.toLowerCase());
      const metrics: Record<string, number> = {
        single_fa: sFa,
        single_oe: sOe,
        single_op: sOp,
        single_rt: sRt,
        multi_fa: mFa,
        multi_oe: mOe,
        multi_op: mOp,
        multi_rt: mRt,
      };
      if (tmr !== undefined) metrics.tool_matching_all = tmr;
      rows.push({
        model: guardSnapshot(r.label),
        score: all,
        metrics,
      });
    }
    if (rows.length !== 11) throw new Error(`ctooleval: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
