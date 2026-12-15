import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';

const ARXIV = '2512.21120';

const MODEL_MAP: Record<string, string> = {
  'Qwen-2.5-7B-It': 'Qwen2.5-7B-Instruct',
  'Qwen-2.5-72B-It': 'Qwen2.5-72B-Instruct',
  'Llama-3.1-8B-It': 'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B-It': 'Llama-3.1-70B-Instruct',
};

function findSpanTable(html: string, re: RegExp): string[][] | undefined {
  const figs = html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi);
  for (const m of figs) {
    const cap = m[1].match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '';
    const capText = cap.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!re.test(capText)) continue;
    const ts = inlinePaperTables(m[1]).filter((t) => t.length >= 4);
    if (ts.length) return ts[0];
  }
  return undefined;
}

export default {
  benchmark: 'clarifymt-bench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ClarifyMT-Bench (arXiv:${ARXIV}) HTML Tables 3 and 5, arXiv.org perpetual non-exclusive license.`,
  headline: 'ClarifyMT-Bench average multi-turn clarification accuracy (%) across six simulated user personas from Table 3, with ClarifyAgent and baseline prompting and agent strategies from Table 5.',
  parts: {
    precise: { name: 'Precise', group: 'User Persona' },
    partialVague: { name: 'Partial-Vague', group: 'User Persona' },
    offFocus: { name: 'Off-Focus', group: 'User Persona' },
    contradictory: { name: 'Contradictory', group: 'User Persona' },
    factuallyWrong: { name: 'Factually-Wrong', group: 'User Persona' },
    refusal: { name: 'Refusal', group: 'User Persona' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t3 = findSpanTable(html, /\bTable 3\./i);
    if (!t3) throw new Error('clarifymt-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t3.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const avg = firstNum(r[7]);
      if (!raw || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const p = firstNum(r[1]); if (p !== undefined) metrics.precise = round(p, 1);
      const pv = firstNum(r[2]); if (pv !== undefined) metrics.partialVague = round(pv, 1);
      const of = firstNum(r[3]); if (of !== undefined) metrics.offFocus = round(of, 1);
      const ct = firstNum(r[4]); if (ct !== undefined) metrics.contradictory = round(ct, 1);
      const fa = firstNum(r[5]); if (fa !== undefined) metrics.factuallyWrong = round(fa, 1);
      const rf = firstNum(r[6]); if (rf !== undefined) metrics.refusal = round(rf, 1);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 1),
        metrics,
      });
    }

    const t5 = findSpanTable(html, /\bTable 5\./i);
    if (t5) {
      let backbone = '';
      for (const r of t5.slice(1)) {
        const raw = (r[0] ?? '').trim();
        const bm = raw.match(/^Backbone:\s*(.+)$/i);
        if (bm) {
          backbone = MODEL_MAP[bm[1].trim()] ?? bm[1].trim();
          continue;
        }
        if (!backbone || !raw || /^Base Model$/i.test(raw)) continue;
        const avg = firstNum(r[7]);
        if (avg === undefined) continue;
        const metrics: Record<string, number> = {};
        const p = firstNum(r[1]); if (p !== undefined) metrics.precise = round(p, 1);
        const pv = firstNum(r[2]); if (pv !== undefined) metrics.partialVague = round(pv, 1);
        const of = firstNum(r[3]); if (of !== undefined) metrics.offFocus = round(of, 1);
        const ct = firstNum(r[4]); if (ct !== undefined) metrics.contradictory = round(ct, 1);
        const fa = firstNum(r[5]); if (fa !== undefined) metrics.factuallyWrong = round(fa, 1);
        const rf = firstNum(r[6]); if (rf !== undefined) metrics.refusal = round(rf, 1);
        const isPromptSetting = /^(?:CoT|Majority Voting)$/i.test(raw);
        rows.push({
          model: guardSnapshot(backbone),
          score: round(avg, 1),
          ...(isPromptSetting ? { setting: raw.toLowerCase() } : { harness: raw }),
          metrics,
        });
      }
    }

    if (rows.length < 10) throw new Error(`clarifymt-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
