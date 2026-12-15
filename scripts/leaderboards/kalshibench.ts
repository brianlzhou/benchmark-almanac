// KalshiBench evaluates LLM accuracy and epistemic calibration on 300 resolved Kalshi prediction market questions.
// Table 4 reports classification accuracy (%), F1 and calibration metrics for 5 models, joined with Table 3 model variants, Table 5 confidence metrics and Table 9 cost and token totals.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2512.16030';

function parseTokens(s: string | undefined): number | undefined {
  const m = s?.trim().match(/^(\d+(?:\.\d+)?)\s*([KM])$/i);
  if (!m) return num(s);
  const v = Number(m[1]);
  return m[2].toUpperCase() === 'M' ? Math.round(v * 1_000_000) : Math.round(v * 1_000);
}

const board: Leaderboard = {
  benchmark: 'kalshibench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2512.16030',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2512.16030 with robots.txt allowing HTML access.',
  stats: {
    f1: { name: 'F1', unit: 'score', better: 'higher' },
    f1Yes: { name: 'F1 (Yes)', unit: 'score', better: 'higher' },
    brier: { name: 'Brier score', unit: 'brier', better: 'lower' },
    bss: { name: 'Brier skill score', unit: 'score', better: 'higher' },
    ece: { name: 'Expected calibration error', unit: 'score', better: 'lower' },
    mce: { name: 'Maximum calibration error', unit: 'score', better: 'lower' },
    avgConf: { name: 'Average confidence', unit: '%', better: 'lower' },
    confWrong: { name: 'Confidence when wrong', unit: '%', better: 'lower' },
    ocr70: { name: 'Overconfidence rate at 70%', unit: '%', better: 'lower' },
    ocr80: { name: 'Overconfidence rate at 80%', unit: '%', better: 'lower' },
    ocr90: { name: 'Overconfidence rate at 90%', unit: '%', better: 'lower' },
    cost: { name: 'Evaluation cost', unit: 'usd', better: 'lower' },
    totalTokens: { name: 'Total tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t4 = ts.find((g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'Acc' && g[1]?.some((c) => /^Brier\b/i.test(c)));
    if (!t4) throw new Error('KalshiBench Table 4 not found');

    const t3 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Provider' && g[0]?.[2] === 'Knowledge Cutoff');
    const fullNames = new Map<string, string>();
    if (t3) {
      for (const r of t3.slice(1)) {
        const name = (r[0] ?? '').trim();
        if (name.startsWith('Qwen3-235B')) fullNames.set('Qwen3-235B', name);
      }
    }

    const t5 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Avg Conf' && g[0]?.[3] === 'OCR@70');
    const confByModel = new Map<string, Record<string, number>>();
    if (t5) {
      for (const r of t5.slice(1)) {
        const m = (r[0] ?? '').trim();
        const rec: Record<string, number> = {};
        const fields: [string, number][] = [['avgConf', 1], ['confWrong', 2], ['ocr70', 3], ['ocr80', 4], ['ocr90', 5]];
        for (const [k, i] of fields) {
          const v = num(r[i]);
          if (v !== undefined) rec[k] = v;
        }
        if (m) confByModel.set(m, rec);
      }
    }

    const t9 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Cost (USD)' && g[0]?.[2] === 'Tokens');
    const costByModel = new Map<string, Record<string, number>>();
    if (t9) {
      for (const r of t9.slice(1)) {
        const m = (r[0] ?? '').trim();
        const rec: Record<string, number> = {};
        const c = num((r[1] ?? '').replace(/^\$/, ''));
        const tok = parseTokens(r[2]);
        if (c !== undefined) rec.cost = c;
        if (tok !== undefined) rec.totalTokens = tok;
        if (m) costByModel.set(m, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!raw || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const fields: [string, number][] = [['f1', 2], ['f1Yes', 3], ['brier', 4], ['bss', 5], ['ece', 6], ['mce', 7]];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      Object.assign(metrics, confByModel.get(raw) ?? {}, costByModel.get(raw) ?? {});
      const resolved = fullNames.get(raw) ?? raw;
      const model = /^Kimi[- ]K2$/i.test(resolved) ? 'Kimi K2 (snapshot unspecified)' : resolved;
      rows.push({
        model,
        score,
        metrics,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
