import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.14600';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function parseCi(cell: string): { val?: number; low?: number; high?: number } {
  const m = cell.match(/(\d+(?:\.\d+)?)\s*\[\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*\]/);
  if (!m) return { val: firstNum(cell) };
  return { val: round(Number(m[1])), low: round(Number(m[2])), high: round(Number(m[3])) };
}

const board: Leaderboard = {
  benchmark: 'losona',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Naive-prompt Acc@3 (%) with 95% confidence intervals across 38 multi-party local social norm scenarios from Table 1 of arXiv:2606.14600. Compliance, consistency, and alternative prompting conditions (including the norm-informed oracle condition) are in stats.',
  headline: 'Naive-prompt Acc@3 on unstated local social norms (Table 1)',
  stats: {
    compliance: { name: 'Compliance', unit: '%', better: 'higher', note: 'Mean norm compliance rate under naive prompting (Table 1)' },
    consistency: { name: 'Consistency', unit: '%', better: 'higher', note: 'Cross-sample consistency under naive prompting (Table 1)' },
    elicitorOnly: { name: 'Elicitor-only Acc@3', unit: '%', better: 'higher', note: 'Acc@3 when prompted to look for an unstated norm (Table 1)' },
    styleAdaptation: { name: 'Style adaptation Acc@3', unit: '%', better: 'higher', note: 'Acc@3 when prompted to match group chat style (Table 1)' },
    normInformed: { name: 'Norm-informed Acc@3', unit: '%', better: 'higher', note: 'Upper-bound Acc@3 when told the target norm explicitly (Table 1)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /LoSoNA/i.test(t.caption));
    if (!t1) throw new Error('losona: Table 1 not found');

    const byModel = new Map<string, {
      naive?: { val: number; low?: number; high?: number; comp?: number; cons?: number };
      elicitor?: number;
      style?: number;
      norm?: number;
    }>();

    for (const r of t1.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      const cond = r[1]?.trim() ?? '';
      if (!raw || !cond || isRefRow(raw)) continue;
      const ci = parseCi(r[2] ?? '');
      if (ci.val === undefined) continue;

      const entry = byModel.get(raw) ?? {};
      if (/^Naive$/i.test(cond)) {
        entry.naive = {
          val: ci.val,
          low: ci.low,
          high: ci.high,
          comp: firstNum(r[3]),
          cons: firstNum(r[4]),
        };
      } else if (/Elicitor/i.test(cond)) {
        entry.elicitor = ci.val;
      } else if (/Style/i.test(cond)) {
        entry.style = ci.val;
      } else if (/Norm-informed/i.test(cond)) {
        entry.norm = ci.val;
      }
      byModel.set(raw, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, d] of byModel.entries()) {
      if (!d.naive) continue;
      const metrics: Record<string, number> = {};
      if (d.naive.comp !== undefined) metrics.compliance = round(d.naive.comp);
      if (d.naive.cons !== undefined) metrics.consistency = round(d.naive.cons);
      if (d.elicitor !== undefined) metrics.elicitorOnly = d.elicitor;
      if (d.style !== undefined) metrics.styleAdaptation = d.style;
      if (d.norm !== undefined) metrics.normInformed = d.norm;

      rows.push({
        model: guardSnapshot(raw),
        score: d.naive.val,
        low: d.naive.low,
        high: d.naive.high,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return rows;
  },
};

export default board;
