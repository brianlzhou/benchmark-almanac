// Four independent test sets in Anthropic's guide. Anchor each transcription to visible
// report text. A revised run, changed denominator or changed grading rule needs review.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { text } from '../html.ts';

const feed = 'https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence';

export function costStudy(benchmark: string, section: string, headline: string, anchors: string[], rows: LeaderboardRow[] | ((html: string) => LeaderboardRow[]), costPer?: 'task' | 'run'): Leaderboard {
  return {
    benchmark, feed, url: feed + '#' + section, host: 'Anthropic', static: 'paper',
    terms: 'A fixed transcription of aggregate results in Anthropic’s public Claude platform guide, linked to the source section.',
    headline,
    ...(costPer ? { costPer } : {}),
    async fetch() {
      const html = await fetchText(feed);
      if (!html.includes('id="' + section + '"')) throw new Error(benchmark + ': source section changed');
      const source = text(html);
      for (const phrase of anchors) {
        const first = source.indexOf(phrase);
        if (first < 0 || first !== source.lastIndexOf(phrase)) throw new Error(benchmark + ': recheck study scope and results');
      }
      if (typeof rows === 'function') return rows(html);
      return rows.map(r => ({ ...r, ...(r.metrics ? { metrics: { ...r.metrics } } : {}) }));
    },
  };
}
