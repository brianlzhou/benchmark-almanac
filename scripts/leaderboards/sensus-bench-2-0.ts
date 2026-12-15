// SENSUS Bench 2.0 (Lorm Labs): math-tutoring evaluation across 343 problem groups (CC BY 4.0 data).
// Reads the headline table (weighted share H with 95% confidence intervals) from the Hugging Face dataset card README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://lorm.ai/benchmarks/sensus-2.0-bench';
const FEED = 'https://huggingface.co/datasets/Lorm-Labs/sensus-bench-2.0/raw/main/README.md';

const board: Leaderboard = {
  benchmark: 'sensus-bench-2-0',
  url: URL,
  feed: FEED,
  terms: 'Lorm Labs publishes SENSUS Bench 2.0 data and evaluation results on Hugging Face under CC BY 4.0.',
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find(
      (t) => t[0]?.some((c) => /^Model$/i.test(c)) && t[0]?.some((c) => /^H$/i.test(c)) && t[0]?.some((c) => /95% Interval/i.test(c)),
    );
    if (!tbl) throw new Error('SENSUS Bench 2.0 results table not found in README.md');
    const head = tbl[0];
    const iModel = head.findIndex((c) => /^Model$/i.test(c));
    const iReason = head.findIndex((c) => /Reasoning/i.test(c));
    const iH = head.findIndex((c) => /^H$/i.test(c));
    const iCi = head.findIndex((c) => /95% Interval/i.test(c));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[iModel]?.trim();
      const score = num(r[iH]);
      if (!model || score === undefined) continue;
      const setting = iReason >= 0 ? r[iReason]?.trim() : undefined;
      const ci = (iCi >= 0 ? r[iCi] : '')?.match(/([0-9.]+)\s+to\s+([0-9.]+)/i);
      const low = ci ? Number(ci[1]) : undefined;
      const high = ci ? Number(ci[2]) : undefined;
      rows.push({
        model,
        score,
        ...(setting && setting !== '-' ? { setting } : {}),
        ...(low !== undefined && high !== undefined && low <= high ? { low, high } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`SENSUS Bench 2.0 returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
