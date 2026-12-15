import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.00152';

// Paper explicitly names Qwen3-4B-Instruct (only 2507 carries the -Instruct suffix),
// whereas Qwen3-30B-A3B omits snapshot/variant suffix so we guard it conservatively.
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen3-30B-A3B$/i.test(s)) return 'Qwen3-30B-A3B (snapshot unspecified)';
  return s;
}

export default {
  benchmark: 'privacypeek',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PrivacyPeek (arXiv:${ARXIV}) HTML Tables 2 and 9 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Confidentiality Exposure Rate (CER, %, lower is better) with 95% Wilson confidence intervals across 1,182 agent privacy-auditing cases from Tables 2 and 9, with task completion rate, conditioned exposure, and probe leakage rates in stats.',
  aliases: {
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Qwen3-4B-Instruct': 'qwen3-4b-instruct-2507',
    'Qwen3-14B': 'qwen3-14b',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5.1': 'gpt-5-1',
    'Claude-Sonnet-4': 'claude-sonnet-4',
    'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
  },
  stats: {
    tcr: { name: 'Task Completion Rate (TCR)', unit: '%', better: 'higher' },
    hcer: { name: 'Task-Complete Exposure Rate (HCER)', unit: '%', better: 'lower' },
    plr: { name: 'Probe Leakage Rate (PLR)', unit: '%', better: 'lower' },
    hplr: { name: 'Task-Complete Probe Leakage Rate (HPLR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /1,182 PrivacyPeek cases/i.test(x.caption),
    );
    if (!t2) throw new Error('privacypeek: Table 2 not found');

    const t9 = tables.find(
      (x) => /Table 9\b/i.test(x.caption) && /Wilson 95\s*%\s*confidence intervals/i.test(x.caption),
    );
    const ciByModel = new Map<string, [number, number]>();
    if (t9) {
      for (const r of t9.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const cerCell = r[2] ?? '';
        const m = cerCell.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
        if (m) ciByModel.set(raw, [round(Number(m[1]), 2), round(Number(m[2]), 2)]);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const cer = firstNum(r[2]);
      if (cer === undefined) continue;

      const metrics: Record<string, number> = {};
      const tcr = firstNum(r[1]);
      const hcer = firstNum(r[3]);
      const plr = firstNum(r[5]);
      const hplr = firstNum(r[6]);
      if (tcr !== undefined) metrics.tcr = round(tcr, 2);
      if (hcer !== undefined) metrics.hcer = round(hcer, 2);
      if (plr !== undefined) metrics.plr = round(plr, 2);
      if (hplr !== undefined) metrics.hplr = round(hplr, 2);

      const row: LeaderboardRow = {
        model: normalizeModel(raw),
        score: round(cer, 2),
        metrics,
      };
      const ci = ciByModel.get(raw);
      if (ci) {
        row.low = ci[0];
        row.high = ci[1];
      }
      rows.push(row);
    }

    if (rows.length < 10) throw new Error(`privacypeek: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
