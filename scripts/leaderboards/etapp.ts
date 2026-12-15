import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.1064.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.00771';

export default {
  benchmark: 'etapp',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from ETAPP (ACL 2025, Table 1), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    tg_prc: { name: 'Tool Given Procedure', group: 'Tool Given', unit: 'score', better: 'higher' },
    tg_psn: { name: 'Tool Given Personalization', group: 'Tool Given', unit: 'score', better: 'higher' },
    tg_ptv: { name: 'Tool Given Proactivity', group: 'Tool Given', unit: 'score', better: 'higher' },
    tr_prc: { name: 'Tool Retrieval Procedure', group: 'Tool Retrieval', unit: 'score', better: 'higher' },
    tr_psn: { name: 'Tool Retrieval Personalization', group: 'Tool Retrieval', unit: 'score', better: 'higher' },
    tr_ptv: { name: 'Tool Retrieval Proactivity', group: 'Tool Retrieval', unit: 'score', better: 'higher' },
  },
  headline:
    'Average score (0 to 5 scale) across Tool-Given and Tool-Retrieval Procedure, Personalization, and Proactivity in Table 1 of the ETAPP paper (ACL 2025) on the full benchmark under Function Calling (FC) and ReAct. Higher is better. Reasoning models evaluated only on a 100-sample subset (*) are excluded to preserve apples-to-apples comparisons. GPT-4o maps to gpt-4o-2024-11-20 per Appendix B.2, and undated DeepSeek-V3 is guarded.',
  aliases: {
    'GPT-4o (2024-11-20)': 'gpt-4o-nov-2024',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Tool Given\s+Tool Retrieval/i, /Table 1:/i, 4000);
    const rows: LeaderboardRow[] = [];
    let seenSecondGpt4o = false;
    for (const rawLine of sec.split(/\r?\n/)) {
      if (rawLine.includes('*')) continue;
      const cleaned = rawLine.replace(/\s+(?:FC|ReAct)\s+/, '   ');
      const parsed = parsePdfRows(cleaned, { minNums: 7, maxNums: 7 });
      if (parsed.length !== 1) continue;
      const r = parsed[0];
      if (/^GPT-4o$/i.test(r.label) && rows.some((x) => x.model === 'GPT-4o (2024-11-20)')) {
        seenSecondGpt4o = true;
      }
      const harness = seenSecondGpt4o ? 'ReAct' : 'FC';
      const [tgPrc, tgPsn, tgPtv, trPrc, trPsn, trPtv, avg] = r.nums;
      const model = /^GPT-4o$/i.test(r.label) ? 'GPT-4o (2024-11-20)' : guardSnapshot(r.label);
      rows.push({
        model,
        harness,
        score: avg,
        metrics: {
          tg_prc: tgPrc,
          tg_psn: tgPsn,
          tg_ptv: tgPtv,
          tr_prc: trPrc,
          tr_psn: trPsn,
          tr_ptv: trPtv,
        },
      });
    }
    if (rows.length < 7) throw new Error(`etapp: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
