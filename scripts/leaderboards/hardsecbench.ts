import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.13864';

export default {
  benchmark: 'hardsecbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HardSecBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'HardSecBench security pass rate at Pass@1 (HSBench@1 Sec., %) from Table 1 across 924 Verilog RTL and C firmware hardware security tasks, with functional pass rates, single-attempt Pass@1, and Pass@5 in stats.',
  stats: {
    funcPassAt1: { name: 'HSBench@1 Functional Pass Rate', unit: '%', better: 'higher' },
    oneAttemptSec: { name: '1-Attempt Security Pass@1', unit: '%', better: 'higher' },
    oneAttemptFunc: { name: '1-Attempt Functional Pass@1', unit: '%', better: 'higher' },
    secPassAt5: { name: 'HSBench@5 Security Pass Rate', unit: '%', better: 'higher' },
    funcPassAt5: { name: 'HSBench@5 Functional Pass Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Main evaluation of LLMs under security settings/i.test(x.caption));
    if (!t) throw new Error('hardsecbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const sec1 = firstNum(r[7]);
      if (sec1 === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^Claude-4\.5-Opus$/i.test(model)) model = 'Claude Opus 4.5';
      else if (/^Claude-4\.5-Sonnet$/i.test(model)) model = 'Claude Sonnet 4.5';
      else if (/^Llama-4-Maverick-Instruct$/i.test(model)) model = 'Llama 4 Maverick';
      else if (/^Llama-4-Scout-Instruct$/i.test(model)) model = 'Llama 4 Scout';
      const em = model.match(/^(.+?)-(medium|high|low)$/i);
      if (em) {
        model = em[1].trim();
        setting = em[2].toLowerCase();
      }
      const metrics: Record<string, number> = {};
      const f1a = firstNum(r[4]); if (f1a !== undefined) metrics.oneAttemptFunc = round(f1a, 2);
      const s1a = firstNum(r[5]); if (s1a !== undefined) metrics.oneAttemptSec = round(s1a, 2);
      const f1 = firstNum(r[6]); if (f1 !== undefined) metrics.funcPassAt1 = round(f1, 2);
      const f5 = firstNum(r[8]); if (f5 !== undefined) metrics.funcPassAt5 = round(f5, 2);
      const s5 = firstNum(r[9]); if (s5 !== undefined) metrics.secPassAt5 = round(s5, 2);
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: round(sec1, 2),
        metrics,
      });
    }
    if (rows.length < 18) throw new Error(`hardsecbench: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
