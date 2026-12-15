// MixEval-X (National University of Singapore and collaborators).
// Static HTML tables for each input/output modality; headline uses Image2Text (0 to 100), the largest table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const URL = 'https://mixeval-x.github.io/';

const PARTS: [RegExp, string, string, string][] = [
  [/^Image2Text-Hard/i, 'image2textHard', 'Image2Text-Hard', 'Image2Text-Hard'],
  [/^SEED\s*\(Mixed\)/i, 'seed', 'SEED', 'Image2Text'],
  [/^MMMU\s*\(Mixed\)/i, 'mmmu', 'MMMU', 'Image2Text'],
  [/^DocVQA\s*\(Mixed\)/i, 'docvqa', 'DocVQA', 'Image2Text'],
  [/^TextVQA\s*\(Mixed\)/i, 'textvqa', 'TextVQA', 'Image2Text'],
  [/^VisWiz\s*\(Mixed\)/i, 'viswiz', 'VisWiz', 'Image2Text'],
  [/^InfographicVQA\s*\(Mixed\)/i, 'infographicvqa', 'InfographicVQA', 'Image2Text'],
  [/^SEED-Hard\s*\(Mixed\)/i, 'seedHard', 'SEED-Hard', 'Image2Text-Hard'],
  [/^MMMU-Hard\s*\(Mixed\)/i, 'mmmuHard', 'MMMU-Hard', 'Image2Text-Hard'],
];

const board: Leaderboard = {
  benchmark: 'mixeval-x',
  url: URL,
  feed: `${URL} (static HTML Image2Text table)`,
  headline: 'MixEval-X publishes separate leaderboards per modality pair, so the headline uses the Image2Text score (0 to 100), its largest table.',
  terms: 'Public static GitHub Pages leaderboard published by the MixEval-X authors.',
  aliases: {
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  parts: Object.fromEntries(PARTS.map(([, k, name, group]) => [k, { name, group, unit: 'score' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find((rows) => rows[0]?.some((c) => /^Image2Text\b/.test(c.text)));
    if (!t) throw new Error('MixEval-X Image2Text table not found');
    const head = t[0].map((c) => c.text);
    const iScore = head.findIndex((h) => /^Image2Text\b/.test(h) && !/Hard/i.test(h));
    if (iScore < 0) throw new Error(`unexpected MixEval-X header: ${head.join(' | ')}`);
    const partCols = PARTS.map(([re, k]) => [head.findIndex((h) => re.test(h)), k] as const).filter(([idx]) => idx >= 0);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const rawModel = r[0]?.text.trim();
      const score = num(r[iScore]?.text);
      if (!rawModel || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [idx, k] of partCols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }
      const link = r[0]?.html.match(/href=["'](https?:\/\/[^"']+)["']/i)?.[1];
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        setting: 'Image2Text',
        ...(link ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 20) throw new Error(`MixEval-X Image2Text table has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
