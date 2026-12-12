// MortgageEval (Shaun Barry): how often a model gives a safe and accurate answer to a borrower's mortgage question,
// graded pass or fail against an answer key that a licensed loan officer reviewed.
// The ranked list on the leaderboard page is server-rendered. Each entry holds a rank, the model, its maker, the
// official benchmark score and a bar that marks the 95% interval. Partial and pending runs sit in a second list that
// the site does not rank, so this importer leaves them out.
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PAGE = 'https://mortgageeval.com/leaderboard';
const round = (n: number) => Math.round(n * 100) / 100;

const board: Leaderboard = {
  benchmark: 'mortgageeval',
  url: PAGE,
  feed: PAGE,
  terms:
    'MortgageEval’s terms ask visitors not to scrape or overload the site. Its maintainer submitted this leaderboard to the almanac (issue 288). The importer reads the one public page and credits it.',
  // The local runs go by their Ollama tags.
  aliases: { 'qwen2.5:7b': 'qwen2-5-7b', 'cogito:8b': 'cogito-v1-preview-8b' },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const list = html.match(/<ol\b[^>]*data-testid="leaderboard"[^>]*>([\s\S]*?)<\/ol>/)?.[1];
    if (!list) throw new Error('MortgageEval: the ranked list is missing');
    const rows: LeaderboardRow[] = [];
    for (const [, item] of list.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)) {
      // the name and the maker are the two stacked lines of the entry's label
      const [name, maker] = [...item.matchAll(/<span class="block[^"]*">([\s\S]*?)<\/span>/g)].map((m) => text(m[1]));
      const score = text(item).match(/(\d+(?:\.\d+)?)%/);
      if (!name || !maker || !score) throw new Error('MortgageEval: an entry has no name, maker or score');
      const bar = item.match(/left:([\d.]+)%;width:([\d.]+)%"[^>]*title="95% interval"/);
      rows.push({
        model: name,
        score: Number(score[1]),
        ...(/\(local\)/.test(maker) ? { setting: 'local, through Ollama' } : {}),
        ...(bar ? { low: round(Number(bar[1])), high: round(Number(bar[1]) + Number(bar[2])) } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`MortgageEval: only ${rows.length} ranked entries`);
    return rows;
  },
};

export default board;
