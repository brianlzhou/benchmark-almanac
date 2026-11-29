import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.07897';

const r2 = (v: number) => Math.round(v * 100) / 100;

function cleanModel(raw: string): { model: string; setting?: string } {
  const s = raw.replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim();
  if (/\+\s*RAG$/i.test(s)) {
    return { model: s.replace(/\s*\+\s*RAG$/i, '').trim(), setting: 'RAG' };
  }
  return { model: s };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

const board: Leaderboard = {
  benchmark: 'longcodebench',
  url: 'https://arxiv.org/abs/2505.07897',
  feed: FEED,
  static: 'paper',
  costPer: 'run',
  terms: 'Evaluation tables published in the LongCodeBench paper on arXiv (2505.07897).',
  headline: 'Mean LongCodeQA accuracy across the 32K, 64K and 128K context brackets supported by every evaluated model (Table 3), with longer brackets up to 1M tokens, LongSWE-Bench resolve rates across 32K to 1M tokens and total hosted inference cost from Table 6.',
  aliases: {
    'Qwen2.5-14B Instruct': 'qwen2-5-14b-instruct-1m',
    'Jamba 1.5-400B Large': 'jamba-1-5-large',
    'Llama 3.1-405B Instruct': 'llama-3-1-405b',
  },
  parts: {
    qa32k: { name: 'LongCodeQA 32K', group: 'LongCodeQA' },
    qa64k: { name: 'LongCodeQA 64K', group: 'LongCodeQA' },
    qa128k: { name: 'LongCodeQA 128K', group: 'LongCodeQA' },
    qa256k: { name: 'LongCodeQA 256K', group: 'LongCodeQA' },
    qa512k: { name: 'LongCodeQA 512K', group: 'LongCodeQA' },
    qa1m: { name: 'LongCodeQA 1M', group: 'LongCodeQA' },
    swe32k: { name: 'LongSWE-Bench 32K', group: 'LongSWE-Bench' },
    swe64k: { name: 'LongSWE-Bench 64K', group: 'LongSWE-Bench' },
    swe128k: { name: 'LongSWE-Bench 128K', group: 'LongSWE-Bench' },
    swe256k: { name: 'LongSWE-Bench 256K', group: 'LongSWE-Bench' },
    swe512k: { name: 'LongSWE-Bench 512K', group: 'LongSWE-Bench' },
    swe1m: { name: 'LongSWE-Bench 1M', group: 'LongSWE-Bench' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = tables(html);

    const tMain = ts.find(
      (t) =>
        t.length >= 10 &&
        t[0]?.some((c) => /LongCodeQA/i.test(c.text)) &&
        t[0]?.some((c) => /LongSWE-Bench/i.test(c.text)),
    );
    const tCost = ts.find(
      (t) =>
        t.length >= 8 &&
        t[0]?.some((c) => /Resources \/ Provider/i.test(c.text)) &&
        t.some((r) => r.some((c) => /USD/i.test(c.text))),
    );

    if (!tMain) throw new Error('LongCodeBench Table 3 not found');

    const costs = new Map<string, number>();
    if (tCost) {
      for (let i = 1; i < tCost.length; i++) {
        const r = tCost[i];
        const usdCells = r.filter((c) => /USD/i.test(c.text));
        if (usdCells.length < 2) continue;
        // Hosted rows may start with "Hosted" (5 cells) or the model name directly (4 cells).
        const cells = /^Hosted$/i.test(r[0].text.trim()) ? r.slice(1) : r;
        if (cells.length < 4) continue;
        const cQa = num(cells[2].text);
        const cSwe = num(cells[3].text);
        if (cQa !== undefined && cSwe !== undefined) {
          costs.set(norm(cells[0].text), cQa + cSwe);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < tMain.length; i++) {
      const r = tMain[i];
      if (r.length < 13) continue;
      const { model, setting } = cleanModel(r[0].text);
      if (!model) continue;

      const qaKeys = ['qa32k', 'qa64k', 'qa128k', 'qa256k', 'qa512k', 'qa1m'] as const;
      const sweKeys = ['swe32k', 'swe64k', 'swe128k', 'swe256k', 'swe512k', 'swe1m'] as const;
      const metrics: Record<string, number> = {};

      qaKeys.forEach((k, idx) => {
        const v = num(r[1 + idx].text);
        if (v !== undefined) metrics[k] = v;
      });
      sweKeys.forEach((k, idx) => {
        const v = num(r[7 + idx].text);
        if (v !== undefined) metrics[k] = v;
      });

      const base = [metrics.qa32k, metrics.qa64k, metrics.qa128k].filter((v): v is number => v !== undefined);
      if (base.length !== 3) continue;

      const row: LeaderboardRow = {
        model,
        score: r2((base[0] + base[1] + base[2]) / 3),
        metrics,
      };
      if (setting) row.setting = setting;
      if (!setting) {
        const cost = costs.get(norm(model));
        if (cost !== undefined) row.cost = cost;
      }
      rows.push(row);
    }
    return rows;
  },
};

export default board;
