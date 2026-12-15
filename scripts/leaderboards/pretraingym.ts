// Use the final reward cards, never a self_score result or the rounded mean of the Paloma losses.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://justin-chae.org/blog/pretraingym/';
const losses = {
  c4: 'C4', mc4: 'mC4 (English)', domains: 'C4, 100 domains', refined: 'Falcon RefinedWeb',
  redpajama: 'RedPajama', dolma: 'Dolma v1.5', reddit: 'Dolma, 100 subreddits',
  code: 'Dolma, 100 programming languages', ptb: 'Penn Treebank', papers: 'M2D2 S2ORC (papers)',
  wikipedia: 'M2D2 Wikipedia', wikitext: 'WikiText-103',
};
const board: Leaderboard = {
  benchmark: 'pretraingym', feed, url: feed, static: 'paper', harnesses: 'system',
  terms: 'Justin Chae publishes the final rewards and the test-loss table in the public PretrainGym report.',
  headline: 'Final test reward for the submitted 400-million-token mixture at maximum reasoning effort.',
  stats: {
    loss: { name: 'Test loss', unit: 'score', better: 'lower' },
    jobs: { name: 'Self-score jobs', unit: 'count', note: 'Counts from the final result cards. The replay describes fewer jobs for Kimi K3 and GLM-5.3.' },
    hours: { name: 'Wall clock', unit: 'hours', better: 'lower' },
    turns: { name: 'Agent turns', unit: 'count' },
    full: { name: 'Full-budget self-score jobs', unit: 'count' },
    validation: { name: 'Best full-budget validation loss', unit: 'score', better: 'lower' },
    ...Object.fromEntries(Object.entries(losses).map(([k, name]) =>
      [k, { name: name + ' loss', unit: 'score', better: 'lower' as const }])),
  },
  async fetch() {
    const html = await fetchText(feed);
    const page = text(html).replace(/’/g, "'");
    const table = tables(html).map(t => t.map(r => r.map(c => c.text))).find(t => t[0][0] === 'Paloma source');
    const cards = [...html.matchAll(/<li class="sb-card [^"]+">([\s\S]*?)<\/li>/g)];
    const replays = [...page.matchAll(/A replay of (.*?)'s run\. Over (\d+) turns \(([\d.]+) hours\) it ran \d+ self_score jobs, (\d+) of them at the full 400M-token budget\. Its best full-budget validation loss was ([\d.]+),/g)];
    if (!table || table.length !== 14 || cards.length !== 3 || replays.length !== 3 || !page.includes('All three agents ran at max reasoning effort')) {
      throw new Error('PretrainGym final comparison changed');
    }
    const rows: LeaderboardRow[] = cards.map(c => {
      const m = text(c[1]).match(/^\d(?:st|nd|rd) (.*?) (Kimi Code|Pi|Codex) (\d+\.\d+) final reward test loss (\d+\.\d+) self_score jobs (\d+) wall clock (\d+\.\d+) h$/);
      if (!m) throw new Error('Missing PretrainGym reward');
      const col = table[0].indexOf(m[1]);
      const replay = replays.find(x => x[1] === m[1]);
      if (col <= 0 || !replay || replay[3] !== m[6]) throw new Error('Unmatched PretrainGym agent');
      const metrics: Record<string, number> = { loss: +m[4], jobs: +m[5], hours: +m[6], turns: +replay[2], full: +replay[4], validation: +replay[5] };
      for (const [key, name] of Object.entries(losses)) {
        const value = table.find(r => r[0] === name)?.[col]?.match(/^(\d+\.\d+)(?: \(lowest\))?$/);
        if (!value) throw new Error('Missing Paloma loss for ' + name);
        metrics[key] = +value[1];
      }
      return { model: m[1], harness: m[2], setting: 'max', score: +m[3], metrics };
    });
    return rows;
  },
};
export default board;
