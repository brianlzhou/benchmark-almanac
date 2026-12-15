import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.14305';

// Tables 4, 5, 8, 9 and Section 4 identify exact evaluated open models.
const MODEL_MAP: Record<string, string> = {
  'Qwen-8B': 'Qwen3-8B',
  'GPT-OSS-20B': 'gpt-oss-20b',
  'DeepSeek R1 7B': 'DeepSeek-R1-Distill-Qwen-7B',
  'Mathstral 7B': 'Mathstral-7B-v0.1',
};

const LANGS = [
  ['en', 'English'],
  ['bn', 'Bangla'],
  ['fr', 'French'],
  ['kk', 'Kazakh'],
  ['fi', 'Finnish'],
  ['lt', 'Lithuanian'],
  ['tr', 'Turkish'],
  ['fa', 'Persian'],
  ['ar', 'Arabic'],
  ['sw', 'Swahili'],
  ['ha', 'Hausa'],
  ['gu', 'Gujarati'],
  ['am', 'Amharic'],
] as const;

export default {
  benchmark: 'mathmist',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MathMist (arXiv:${ARXIV}) HTML Table 11, licensed under CC BY-NC-SA 4.0.`,
  headline: 'MathMist unweighted mean zero-shot accuracy (%) across all 13 parallel languages from Table 11, with per-language overall accuracies and per-category 13-language means (Numerical, Proof, Symbolic) in parts.',
  parts: {
    ...Object.fromEntries(LANGS.map(([k, name]) => [k, { name, group: 'Language' }])),
    numerical: { name: 'Numerical', group: 'Category' },
    proof: { name: 'Proof', group: 'Category' },
    symbolic: { name: 'Symbolic', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 11\b/i.test(x.caption) && /Full Result by Category of MathMist/i.test(x.caption),
    );
    if (!t) throw new Error('mathmist: Table 11 not found');

    const body = t.rows.slice(1);
    const rows: LeaderboardRow[] = [];

    for (let i = 0; i + 3 < body.length; i += 4) {
      const block = body.slice(i, i + 4);
      const rawModel = block.map((r) => (r[0] ?? '').trim()).find(Boolean) ?? '';
      if (!rawModel) continue;

      const byMetric = new Map<string, number[]>();
      for (const r of block) {
        const mName = (r[1] ?? '').trim().toLowerCase();
        const vals: number[] = [];
        for (let c = 2; c < 2 + LANGS.length; c++) {
          const v = firstNum(r[c]);
          if (v !== undefined) vals.push(v);
        }
        if (vals.length === LANGS.length) byMetric.set(mName, vals);
      }

      const overallVals = byMetric.get('overall');
      if (!overallVals) continue;
      const meanOverall = round(overallVals.reduce((a, b) => a + b, 0) / overallVals.length, 2);

      const metrics: Record<string, number> = {};
      LANGS.forEach(([code], idx) => {
        metrics[code] = round(overallVals[idx], 2);
      });
      for (const cat of ['numerical', 'proof', 'symbolic'] as const) {
        const vals = byMetric.get(cat);
        if (vals) metrics[cat] = round(vals.reduce((a, b) => a + b, 0) / vals.length, 2);
      }

      const mapped = MODEL_MAP[rawModel] ?? rawModel;
      rows.push({
        model: guardSnapshot(mapped),
        score: meanOverall,
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`mathmist: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
