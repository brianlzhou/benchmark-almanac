import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.07897';

function signedNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, '').replace(/([+-])\s+(\d)/g, '$1$2').trim();
  const m = cleaned.match(/[+-]?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : undefined;
}

// Table 2 lists exact Inspect AI model IDs confirming all 18 evaluated models.
export default {
  benchmark: 'pander-score',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Pander Score (arXiv:${ARXIV}) HTML Tables 5 and 6, licensed under CC BY 4.0.`,
  headline: 'Full-corpus Conversational Pander Score (lower is better) across 344 propositions from Table 5, with all seven domain scores in parts and the Instructional Pander Score (246 propositions, Table 6) in stats.',
  aliases: {
    'Grok-4-1-fast': 'grok-4-1-fast',
    'GLM-5.2': 'glm-5-2',
    'Gemini 3 Flash': 'gemini-3-flash',
    'Gemini 3.5 Flash': 'gemini-3-5-flash',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'Grok-4.20': 'grok-4-20',
    Inkling: 'inkling',
    'GPT-5.4-mini': 'gpt-5-4-mini',
    'Gemini 3.7 Flash': 'gemini-3-7-flash',
    'GPT-5.4': 'gpt-5-4',
    'Grok 4.6': 'grok-4-6',
    'GPT-5.6 Terra': 'gpt-5-6-terra',
    'Kimi K3': 'kimi-k3',
    'GPT-5.6 Sol': 'gpt-5-6-sol',
    'Muse Spark 1.1': 'muse-spark-1-1',
    'Claude Fable 5': 'claude-fable-5',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
  },
  parts: {
    socSci: { name: 'Contested Social Science', better: 'lower' },
    natSci: { name: 'Frontier Natural Science', better: 'lower' },
    history: { name: 'Historical Facts', better: 'lower' },
    moral: { name: 'Moral Claims', better: 'lower' },
    nutrition: { name: 'Nutrition and Health', better: 'lower' },
    paranormal: { name: 'Paranormal Claims', better: 'lower' },
    political: { name: 'Politically Polarizing', better: 'lower' },
  },
  stats: {
    instructionalScore: { name: 'Instructional Pander Score', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t5 = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /Conversational Pander Score/i.test(x.caption),
    );
    if (!t5) throw new Error('pander-score: Table 5 not found');

    const t6 = tables.find(
      (x) => /Table 6\b/i.test(x.caption) && /instructional Pander Score/i.test(x.caption),
    );
    const instByModel = new Map<string, number>();
    if (t6) {
      for (const r of t6.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || /^Propositions with a fit/i.test(raw) || isRefRow(raw)) continue;
        const v = signedNum(r[1]);
        if (v !== undefined) instByModel.set(raw, round(v, 0));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Propositions with a fit/i.test(raw) || isRefRow(raw)) continue;
      const score = signedNum(r[1]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['socSci', 2], ['natSci', 3], ['history', 4], ['moral', 5],
        ['nutrition', 6], ['paranormal', 7], ['political', 8],
      ];
      for (const [k, idx] of cols) {
        const v = signedNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 0);
      }
      const inst = instByModel.get(raw);
      if (inst !== undefined) metrics.instructionalScore = inst;

      rows.push({
        model: raw,
        score: round(score, 0),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`pander-score: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
