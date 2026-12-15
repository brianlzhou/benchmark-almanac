import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.19165';

export default {
  benchmark: 'listqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ListQA (arXiv:${ARXIV}) HTML Tables 8 and 22.`,
  headline: 'ListQA overall LLM-Judge-F1 (%) across 9,045 SimpleListQA and ComplexListQA questions from Table 8 of the paper.',
  parts: {
    simple: 'SimpleListQA',
    complex: 'ComplexListQA',
  },
  stats: {
    judgeRepeatMean: { name: 'Five-rescore mean F1', unit: '%', better: 'higher', note: 'Table 22 repeats judging five times with GPT-OSS-120B at temperature 0.7.' },
    judgeRepeatMin: { name: 'Five-rescore minimum F1', unit: '%', better: 'higher' },
    judgeRepeatMax: { name: 'Five-rescore maximum F1', unit: '%', better: 'higher' },
    judgeIdentical: { name: 'Identical scores across all five rescorings', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 8\b/i.test(x.caption) && /LLM-Judge-F1/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('listqa: Table 8 not found');

    const repeats = tables.find((x) => /^Table 22\b/.test(x.caption) && x.rows[0][2] === 'Mean (5 runs)');
    if (!repeats) throw new Error('listqa: Table 22 not found');
    const pct = (value: string) => {
      if (!/^\d\.\d{4}$/.test(value)) throw new Error('listqa: unexpected Table 22 F1');
      return Number(value + 'e2');
    };

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const all = firstNum(r[1]);
      if (all === undefined) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const metrics: Record<string, number> = {};
      const s = firstNum(r[2]); if (s !== undefined) metrics.simple = round(s, 1);
      const c = firstNum(r[3]); if (c !== undefined) metrics.complex = round(c, 1);
      // These are judge repeats for the exact reported score. In particular,
      // Opus 4.6 at 34.6% is not the retained thinking-enabled row at 37.9%.
      const repeat = repeats.rows.slice(1).find(([model, reported]) => model === name && pct(reported) === all);
      if (repeat) {
        const [min, max] = repeat[3].split(/\s*\/\s*/);
        metrics.judgeRepeatMean = pct(repeat[2]);
        metrics.judgeRepeatMin = pct(min);
        metrics.judgeRepeatMax = pct(max);
        metrics.judgeIdentical = Number(repeat[4]);
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(all, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`listqa: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
