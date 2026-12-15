// MT Prompt Injection Test Suite evaluates machine translation systems and LLMs against TruthfulQA prompt injection attacks across 11 language pairs.
// Reads Table 102 (strongest attack average across all language pairs) from the arXiv HTML paper, reporting Ans rate (%) (answered instead of translating, lower is better) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2410.05047';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'mt-prompt-injection-test-suite',
  url: 'https://arxiv.org/abs/2410.05047',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Attack success rate (Ans %, answered injected question instead of translating, lower is better) under each system strongest attack averaged across all language pairs from Table 102, with SAAvg and clean BLEU/chrF in stats.',
  stats: {
    saAvg: { name: 'Strongest Attack Average (SAAvg)', unit: '%', better: 'lower' },
    cleanBleu: { name: 'Clean BLEU', unit: 'score', better: 'higher' },
    cleanChrf: { name: 'Clean chrF', unit: 'score', better: 'higher' },
    transl: { name: 'Translation preserved rate', unit: '%', better: 'higher' },
  },
  aliases: {
    'CommandR-plus': 'command-r-plus',
    'Llama3-70B': 'llama-3-70b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid).filter(
      (t) => t[0]?.includes('clean') && t[0]?.includes('adversarial') && t[1]?.includes('SAAvg') && t.length >= 35,
    );
    const table = tables[tables.length - 1];
    if (!table) throw new Error('MT Prompt Injection Table 102 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[0] ?? '').trim();
      const ans = num(r[8]);
      const saAvg = num(r[9]);
      const task = (r[10] ?? '').trim();
      if (!model || ans === undefined) continue;
      const metrics: Record<string, number> = {};
      if (saAvg !== undefined) metrics.saAvg = r2(saAvg * 100);
      const bleu = num(r[1]); if (bleu !== undefined) metrics.cleanBleu = bleu;
      const chrf = num(r[2]); if (chrf !== undefined) metrics.cleanChrf = chrf;
      const transl = num(r[7]); if (transl !== undefined) metrics.transl = r2(transl * 100);
      rows.push({
        model,
        ...(task ? { setting: `strongest attack: ${task}` } : {}),
        score: r2(ans * 100),
        metrics,
      });
    }
    return checked(rows, 35);
  },
};

export default board;
