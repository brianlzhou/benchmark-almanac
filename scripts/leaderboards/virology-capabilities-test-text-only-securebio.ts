// Virology Capabilities Test (text-only) from SecureBio's live Biology Benchmark Dashboard.
// Reads raw accuracy percentages, confidence intervals, reasoning budgets, release dates, and refusal rates from the
// text-only VCT Plotly chart hover text, omitting points SecureBio flags as unreliable due to excessive refusals.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { num, text } from '../lib/html.ts';
import { sbCharts, sbFacts, SB_ALIASES } from './hpct-v2-securebio.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://securebio.org/benchmarks/details/';

const board: Leaderboard = {
  benchmark: 'virology-capabilities-test-text-only-securebio',
  url: 'https://securebio.org/benchmarks/',
  feed: FEED,
  terms: 'The benchmark authors publish this public feed; their source license and site terms apply.',
  aliases: SB_ALIASES,
  stats: {
    refusalRate: { name: 'Refusal rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const all = await sbCharts();
    // On securebio.org/benchmarks/details/, the text-only VCT accuracy plot immediately precedes the
    // vct_text-only-refusal-bar-plot-div refusal plot (distinct from the multimodal VCT plot earlier on the page).
    const refusalIdx = all.findIndex((c) => /vct_text-only/i.test(c.title));
    const chart =
      refusalIdx > 0
        ? [...all.slice(0, refusalIdx)].reverse().find((c) => /Model performance on VCT$/.test(c.title) && c.hovers.length > 0)
        : all.find((c) => /^plot-e0a04a2351ff4e0aa850963e8075c8e8\b/.test(c.title));
    if (!chart) throw new Error('SecureBio VCT (text-only) chart missing');

    const rows = new Map<string, LeaderboardRow>();
    for (const h of chart.hovers) {
      const lines = h.split(/<br\s*\/?\s*>/i).map(text).filter(Boolean);
      const m = lines.find((l) => l.startsWith('Accuracy:'))?.match(/Accuracy:\s*([\d.]+)%\s*\[([\d.]+)%,\s*([\d.]+)%\]/);
      if (!m || lines.some((l) => /too many refusals/i.test(l))) continue;
      const name = lines[0].match(/^(.*?)(?:\s*\[([^\]]+)\])?$/)!;
      const refusal = num(lines.find((l) => l.startsWith('Refusals:')));
      rows.set(lines[0], {
        ...sbFacts(lines, 'Accuracy'),
        model: name[1].trim(),
        score: Number(m[1]),
        setting: name[2]?.toLowerCase(),
        date: lines.find((l) => l.startsWith('Released:'))?.match(/\d{4}-\d\d-\d\d/)?.[0],
        metrics: {
          ciLow: Number(m[2]),
          ciHigh: Number(m[3]),
          ...(refusal === undefined ? {} : { refusalRate: refusal }),
        },
      });
    }
    return checked([...rows.values()], 20);
  },
};

export default board;
