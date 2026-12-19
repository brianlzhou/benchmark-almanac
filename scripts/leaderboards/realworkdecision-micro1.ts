// RealWorkDecision measures whether models can predict business decisions from a frozen company's full context.
// micro1 launched it on 2026-12-08 and moved the results page to /benchmarks/. The page is server-rendered with
// three tabs: Avg@3 (the headline score), Pass@3 and Pass^3. Each model's value sits in a tooltip next to its name.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const PAGE = 'https://www.micro1.ai/benchmarks/real-work-decision';

/** Tab label on the page, and where its value goes. */
const TABS: Record<string, 'score' | 'passAt3' | 'passK3'> = { 'Avg@3': 'score', 'Pass@3': 'passAt3', 'Pass^3': 'passK3' };

/** Model name to value, for each tab label on the page. */
export function readTabs(html: string): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>();
  const row = /aria-label="Details for ([^"]+)" aria-describedby="(rwd-lb-[a-z0-9]+-tip-\d+)"[\s\S]*?<span id="\2"[^>]*>([\s\S]*?)<\/span>\s*<span[^>]*>([\s\S]*?)<\/span>/g;
  for (const m of html.matchAll(row)) {
    const label = text(m[3]).replace(/:$/, '');
    const value = text(m[4]).match(/^(\d+(?:\.\d+)?)%$/)?.[1];
    if (!(label in TABS) || value === undefined) continue;
    const tab = out.get(label) ?? new Map<string, number>();
    tab.set(text(m[1]), Number(value));
    out.set(label, tab);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'realworkdecision-micro1',
  url: PAGE,
  feed: PAGE,
  terms: 'micro1 publishes the public results page and its robots.txt allows it. The page gives no separate score-reuse license.',
  stats: {
    passAt3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Share of tasks passed in at least one of three runs.' },
    passK3: { name: 'Pass^3', unit: '%', better: 'higher', note: 'Share of tasks passed in all three runs.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const source = await fetchText(PAGE);
    const tabs = readTabs(source);
    const avg = tabs.get('Avg@3');
    if (!avg || avg.size < 10) throw new Error('RealWorkDecision: the Avg@3 rows are missing');
    return [...avg].map(([model, score]) => {
      const metrics: Record<string, number> = {};
      for (const [label, key] of Object.entries(TABS)) {
        const v = tabs.get(label)?.get(model);
        if (key !== 'score' && v !== undefined) metrics[key] = v;
      }
      // The asterisk identifies early access on this board. Keep it out of the ordinary release results.
      if (model === 'Gemini Helium*') {
        if (!source.includes('Gemini Helium* results were calculated using early-access mode.'))
          throw new Error('Review the Gemini Helium footnote on RealWorkDecision');
        return { model: 'Gemini Helium', setting: 'early access', score, trials: 3, metrics };
      }
      return { model, score, trials: 3, ...(Object.keys(metrics).length ? { metrics } : {}) };
    });
  },
};
export default board;
