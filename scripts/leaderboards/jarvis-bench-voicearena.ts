// Jarvis Bench ranks voice systems by naturalness Elo. The Voice Arena app embeds overall and domain ratings with caller-bootstrap intervals.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';

const FEED = 'https://voicearena.com/jarvis-bench';
interface Entry {
  model: string;
  slug: string;
  domain: string;
  naturalnessElo: number;
  naturalnessCiLow: number;
  naturalnessCiHigh: number;
  taskElo: number;
  taskCiLow: number;
  taskCiHigh: number;
  taskSuccessRate: number | null;
  votes: number;
}

const board: Leaderboard = {
  benchmark: 'jarvis-bench-voicearena',
  parts: {
    'General conversations': 'General conversations',
    Airlines: 'Airlines',
  },
  stats: {
    taskElo: { name: 'Task Elo', unit: 'elo', better: 'higher' },
    taskSuccessRate: { name: 'Task success rate', unit: '%', better: 'higher' },
    votes: { name: 'Votes', unit: 'count' },
    'General conversations votes': { name: 'General conversation votes', unit: 'count' },
    'General conversations task Elo': { name: 'General conversation task Elo', unit: 'elo', better: 'higher' },
    'Airlines votes': { name: 'Airlines conversation votes', unit: 'count' },
    'Airlines task Elo': { name: 'Airlines conversation task Elo', unit: 'elo', better: 'higher' },
  },
  url: FEED,
  feed: FEED,
  terms: 'Voice Arena links its site terms. https://voicearena.com/terms Voice Arena permits the public pages in robots.txt.',
  async fetch() {
    const html = await fetchText(FEED);
    const main = /<script[^>]+src="([^"]*\/assets\/index-[^"]+\.js)"/.exec(html)?.[1];
    if (!main) throw new Error('Missing application bundle');
    const indexUrl = new URL(main, FEED);
    const index = await fetchText(indexUrl.href);
    const chunk = /assets\/(S2SLeaderboard-[^".]+\.js)/.exec(index)?.[1];
    if (!chunk) throw new Error('Missing Jarvis bundle');
    const script = (await fetchText(new URL(chunk, indexUrl).href)).replace(/human:!([01])/g, (_, n) => 'human:' + (n === '0'));
    const start = script.indexOf('[{domain:"Overall",slug:');
    if (start < 0) throw new Error('Missing Jarvis results');
    const entries = jsLiteral<Entry[]>(script, start);
    const total = entries.filter(r => r.domain === 'Overall');
    if (total.length < 7) throw new Error('Expected at least seven overall ratings');
    return total.map(r => {
      const metrics: Record<string, number> = {
        taskElo: r.taskElo,
        taskLow: r.taskCiLow,
        taskHigh: r.taskCiHigh,
        votes: r.votes,
        ...(typeof r.taskSuccessRate === 'number' && Number.isFinite(r.taskSuccessRate) ? { taskSuccessRate: r.taskSuccessRate } : {}),
      };
      for (const d of entries.filter(d => d.slug === r.slug && d.domain !== 'Overall')) {
        metrics[d.domain] = d.naturalnessElo;
        metrics[d.domain + ' votes'] = d.votes;
        metrics[d.domain + ' task Elo'] = d.taskElo;
      }
      if (!r.model || ![r.naturalnessElo, r.naturalnessCiLow, r.naturalnessCiHigh, ...Object.values(metrics)].every(Number.isFinite)) {
        throw new Error('Invalid Jarvis scores');
      }
      return { model: r.model, score: r.naturalnessElo, low: r.naturalnessCiLow, high: r.naturalnessCiHigh, metrics };
    });
  },
};
export default board;
