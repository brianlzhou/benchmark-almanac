import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { PAPER_TERMS, paperHtml } from './arxiv-throttled.ts';
import { publishedTables } from './published-arxiv.ts';

const feed = 'https://arxiv.org/html/2612.24740v1';
type Edition = 'full' | 'mini';
// The first full table is captioned Table 1 and linked as S4.T2. Several
// subsequent captions use different table numbers. Pin both grids per split.
const pins = {
  full: [['S4.T2', 'f2021ae34096ee1ef62c', 2, 15], ['S4.T4', '866d03945d50a7f649cc', 3, 2]],
  mini: [['A5.T7', '5d4961ba6b89cac0aa92', 2, 16], ['A5.T8', '163e7790dd3145639e29', 2, 2]],
} as const;

export function visualGymRows(html: string, edition: Edition): LeaderboardRow[] {
  const tables = publishedTables(html);
  const results: LeaderboardRow[] = [];
  for (const [anchor, hash, skip, count] of pins[edition]) {
    const matches = tables.filter(t => t.anchor === anchor);
    if (matches.length !== 1 || matches[0].figureDigest !== hash || matches[0].rows.length !== skip + count) {
      throw new Error('Review changed VisualGym-Ladder table ' + anchor);
    }
    // A leading + means a new checkpoint trained from the preceding base.
    // Keep it distinct from both that base and other training recipes.
    let base = '';
    for (const [raw, accuracy, p3, p5, c3, c5] of matches[0].rows.slice(skip)) {
      const mean = accuracy.match(/^(\d+\.\d+) \((\d+\.\d+)\)$/);
      if (!mean || ![p3, p5, c3, c5].every(v => /^\d+(\.\d+)?$/.test(v))) throw new Error('Missing VisualGym measure');
      if (!raw.startsWith('+ ')) base = raw.replace(' (Base)', '');
      if (!base) throw new Error('Missing VisualGym starting checkpoint');
      const model = raw.startsWith('+ ') ? base + ' ' + raw.replace('+ Ours', '+ VisualReasoningGym') : base;
      const limit = count === 2 ? '16,384' : '8,192';
      // The other columns in Table 4 are external benchmarks.
      results.push({
        model, setting: limit + ' output tokens', score: Number(mean[1]), trials: 5,
        metrics: { sd: Number(mean[2]), proficiency3: Number(p3), proficiency5: Number(p5), all3: Number(c3), all5: Number(c5) },
      });
    }
  }
  if (new Set(results.map(r => r.model)).size !== results.length) throw new Error('Duplicate VisualGym checkpoint');
  return results;
}
export function visualGymBoard(edition: Edition): Leaderboard {
  return {
    benchmark: 'visualgym-ladder-' + edition, url: feed + (edition === 'full' ? '#S4.T2' : '#A5.T7'),
    feed, static: 'paper', terms: PAPER_TERMS,
    headline: 'Mean accuracy across five responses to each of ' + (edition === 'full' ? '8,000' : '800') +
      ' questions. Proficiency counts consecutive levels passed from D0, up to eight.',
    stats: {
      sd: { name: 'Accuracy standard deviation', unit: 'score', note: 'Sample standard deviation in percentage points across five single-response runs.' },
      proficiency3: { name: 'Proficiency at pass@3', unit: 'score', better: 'higher' },
      proficiency5: { name: 'Proficiency at pass@5', unit: 'score', better: 'higher' },
      all3: { name: 'All levels passed at pass@3', unit: '%', better: 'higher' },
      all5: { name: 'All levels passed at pass@5', unit: '%', better: 'higher' },
    },
    fetch: async () => visualGymRows(await paperHtml(feed), edition),
  };
}
