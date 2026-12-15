// The source reports no overall score. The headline is the plain mean of the 3 parts (PAMA, PPMA, PJA), computed by this importer.
// NOBODY-Bench tests whether vision-language models hallucinate people in captions and align with human preferences.
// Reads benchmark/reference_results.csv from the official repository, keeping DPO-aligned rows separate from base models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/pmadinei/NOBODY/main/benchmark/reference_results.csv';
const pct = (s: string | undefined) => {
  const n = Number(s);
  return s !== undefined && s !== '' && Number.isFinite(n) ? Number((n * 100).toFixed(4)) : undefined;
};

const board: Leaderboard = {
  benchmark: 'nobody-bench',
  url: 'https://github.com/pmadinei/NOBODY',
  feed: FEED,
  terms: 'Public author-published benchmark results in the pmadinei/NOBODY repository at https://github.com/pmadinei/NOBODY.',
  aliases: {
    'Qwen3-VL-8B': 'qwen3-vl-8b-instruct',
  },
  headline: 'The source reports no overall score, so this is the plain mean of PAMA, PPMA, and PJA.',
  parts: {
    pama: { name: 'PAMA (person-absent mention agreement)', unit: '%' },
    ppma: { name: 'PPMA (person-present mention agreement)', unit: '%' },
    pja: { name: 'PJA (public-judge agreement)', unit: '%' },
  },
  stats: {
    apm: { name: 'Absent-person mention rate', unit: '%', better: 'lower' },
    vpr: { name: 'Visible-person recall', unit: '%', better: 'higher' },
  },
  async fetch() {
    const csv = parseCsv(await fetchText(FEED));
    if (!csv.length || !('pama' in csv[0]) || !('ppma' in csv[0]) || !('pja' in csv[0])) {
      throw new Error('NOBODY-Bench reference_results.csv columns missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      if (!r.model || /human/i.test(r.model)) continue;
      const pama = pct(r.pama);
      const ppma = pct(r.ppma);
      const pja = pct(r.pja);
      if (pama === undefined || ppma === undefined || pja === undefined) continue;
      const score = Number(((pama + ppma + pja) / 3).toFixed(4));
      const aligned = r.condition === '+ NOBODY';
      const metrics: Record<string, number> = { pama, ppma, pja };
      const apm = pct(r.apm);
      const vpr = pct(r.vpr);
      if (apm !== undefined) metrics.apm = apm;
      if (vpr !== undefined) metrics.vpr = vpr;
      rows.push({
        model: aligned ? `${r.model} + NOBODY` : r.model,
        score,
        setting: aligned ? 'NOBODY DPO aligned, greedy decoding' : 'Original model, greedy decoding',
        metrics,
      });
    }
    return checked(rows, 40);
  },
};

export default board;
