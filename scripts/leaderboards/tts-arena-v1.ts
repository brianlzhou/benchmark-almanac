// The legacy Space stopped accepting votes. The July HTML and the September
// Gradio configuration have identical default tables. tts-arena.ts reads V2.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const page = 'https://web.archive.org/web/20250714201539id_/https://tts-agi-tts-arena.hf.space/';

export function legacyResults(html: string): LeaderboardRow[] {
  const [table, extra] = tables(html);
  if (
    !text(html).includes('legacy read-only leaderboard for TTS Arena V1') ||
    extra ||
    table?.length !== 26 ||
    table[0].map((c) => c.text).join('|') !== 'Rank|Model|Win Rate|Votes|Arena Score'
  ) {
    throw Error('Expected the archived TTS Arena V1 leaderboard');
  }
  const names = new Set<string>();
  let previous = Infinity;
  return table.slice(1).map((row, i) => {
    if (row.map((c) => c.attrs.class).join('|') !== 'col-rank|col-model|col-winrate|col-votes|col-arena') {
      throw Error('Unexpected TTS Arena V1 columns');
    }
    const [rank, label, rate, votes, elo] = row;
    const proprietary = label.html.includes('class="proprietary-badge"');
    const model = label.text.replace(/ Proprietary$/, '');
    const score = Number(elo.text);
    const winRate = parseFloat(rate.text);
    const count = Number(votes.text.replace(/,/g, ''));
    if (
      !model ||
      names.has(model) ||
      proprietary !== (model !== label.text) ||
      rank.text !== '#' + (i + 1) ||
      !/^\d+\.\d%$/.test(rate.text) ||
      winRate > 100 ||
      !/^[1-9]\d{0,2}(?:,\d{3})*$/.test(votes.text) ||
      count <= 500 ||
      !/^[1-9]\d*$/.test(elo.text) ||
      score > previous
    ) {
      throw Error('Invalid TTS Arena V1 result at rank ' + (i + 1));
    }
    names.add(model);
    previous = score;
    // A missing proprietary label does not establish permission to use the weights.
    return {
      model,
      score,
      setting: 'V1, default vote pool',
      ...(proprietary ? { open: false } : {}),
      metrics: { rank: i + 1, winRate, votes: count },
    };
  });
}

export default {
  benchmark: 'tts-arena',
  url: page,
  feed: page,
  host: 'TTS Arena V1',
  static: 'paper',
  archived: { date: '2025-07-14', url: page },
  terms:
    'Text to Speech Arena, mrfakename et al., Hugging Face, 2024. The Internet Archive preserves the final read-only V1 leaderboard.',
  headline:
    'The V1 Arena Score uses votes from the original arena. The default table includes battle votes and models with more than 500 votes.',
  stats: {
    rank: { name: 'Published rank', unit: 'count', better: 'lower' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    votes: { name: 'Votes', unit: 'count' },
  },
  async fetch() {
    return legacyResults(await fetchText(page));
  },
} satisfies Leaderboard;
