// AI SOC Benchmark (Simbian, June 2025): 100 full-kill-chain SOC scenarios (predecessor to Cyber Defense Benchmark).
// Reads the public HTML table on simbian.ai (robots.txt allows /, disallows /api/).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://simbian.ai/best-ai-for-cybersecurity';

const board: Leaderboard = {
  benchmark: 'simbian-ai-soc-benchmark',
  url: URL,
  feed: URL,
  terms: 'Simbian publishes the AI SOC Benchmark table publicly on simbian.ai. robots.txt allows / and disallows /api/.',
  static: 'paper',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = tables(html).find(
      (t) => t[0]?.some((c) => /^Model$/i.test(c.text)) && t[0]?.some((c) => /Benchmark score/i.test(c.text)),
    );
    if (!tbl) throw new Error('Simbian AI SOC Benchmark table not found');
    const head = tbl[0].map((c) => c.text);
    const iModel = head.findIndex((h) => /^Model$/i.test(h));
    const iProvider = head.findIndex((h) => /^Provider$/i.test(h));
    const iScore = head.findIndex((h) => /Benchmark score/i.test(h));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      let model = r[iModel]?.text.trim() ?? '';
      const provider = iProvider >= 0 ? r[iProvider]?.text.trim() ?? '' : '';
      const score = num(r[iScore]?.text);
      if (!model || score === undefined) continue;
      if (/^Anthropic$/i.test(provider) && !/^Claude\b/i.test(model)) model = `Claude ${model}`;
      rows.push({ model, score, date: '2025-06-01' });
    }
    if (rows.length < 5) throw new Error(`Simbian AI SOC Benchmark returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
