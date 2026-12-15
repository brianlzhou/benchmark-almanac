import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.10692';

// LaTeXML concatenates mean (1 decimal) and std dev (1 decimal) without separator, e.g. "70.04.3" or "23.310.5"
function parseMeanBeforeSd(cell: string): number | undefined {
  const s = cell.trim();
  const m = s.match(/^(\d{1,3}\.\d)\s*\d+\.\d$/);
  if (m) return Number(m[1]);
  return firstNum(s);
}

const leaderboard: Leaderboard = {
  benchmark: 'spieval',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall task accuracy (%) across 250 multi-turn mobile personal intelligence tasks (Table 2)',
  terms: `Scores parsed from Table 2 of the SPIEval paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    reasoning: { name: 'Reasoning', note: 'Reasoning category accuracy (%)' },
    disambiguation: { name: 'Disambiguation', note: 'Disambiguation category accuracy (%)' },
    integration: { name: 'Integration', note: 'Integration category accuracy (%)' },
    preferenceInference: { name: 'Preference Inference', note: 'Preference inference category accuracy (%)' },
    multiIntent: { name: 'Multi-Intent', note: 'Multi-intent decomposition category accuracy (%)' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    if (!html.includes('three independent runs for each experimental setting'))
      throw new Error('SPIEval: run count no longer confirmed');
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /GPT-5\.5/i.test(r[0] ?? '')));
    if (!t) throw new Error('spieval: Table 2 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 7) continue;
      const cell0 = (r[0] ?? '').trim();
      if (!cell0 || /^model$/i.test(cell0)) continue;
      const m = cell0.match(/^(.+?)\s*\(([^)]+)\)$/);
      if (!m) continue;
      const model = cleanModel(m[1]);
      const setting = m[2].trim().toLowerCase();
      const overall = parseMeanBeforeSd(r[6] ?? '');
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const reasoning = parseMeanBeforeSd(r[1] ?? '');
      const disamb = parseMeanBeforeSd(r[2] ?? '');
      const integ = parseMeanBeforeSd(r[3] ?? '');
      const pref = parseMeanBeforeSd(r[4] ?? '');
      const multi = parseMeanBeforeSd(r[5] ?? '');
      if (reasoning !== undefined) metrics.reasoning = round2(reasoning);
      if (disamb !== undefined) metrics.disambiguation = round2(disamb);
      if (integ !== undefined) metrics.integration = round2(integ);
      if (pref !== undefined) metrics.preferenceInference = round2(pref);
      if (multi !== undefined) metrics.multiIntent = round2(multi);

      // §4 specifies three independent runs and reports mean + standard deviation.
      // Keep the deviations in percentage points without deriving any endpoints.
      const keys = ['reasoning', 'disambiguation', 'integration', 'preferenceInference', 'multiIntent', 'overall'];
      for (const [index, key] of keys.entries()) {
        const pair = r[index + 1].trim().match(/^(\d{1,3}\.\d)\s*(\d+\.\d)$/);
        if (!pair || Number(pair[1]) !== (key === 'overall' ? overall : metrics[key]))
          throw new Error('SPIEval: unexpected mean and deviation for ' + cell0 + ' / ' + key);
        metrics[key + 'Std'] = Number(pair[2]);
      }

      out.push({
        model,
        setting,
        trials: 3,
        score: round2(overall),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
