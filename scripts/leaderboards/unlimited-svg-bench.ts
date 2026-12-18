import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { count, mdBoard, requireBoard, unique, value } from '../lib/boards/published-rankings.ts';

const feed = 'https://raw.githubusercontent.com/ernie-research/Unlimited-SVG-Bench/main/README.md';
const dimensions = ['Attributes', 'Layout', 'Relations', 'Scene', 'Actions'];
const categories = ['Architecture', 'Portraits', 'Complex scenes', 'Infographics', 'Nature', 'Fine art', 'Diagrams', 'Animals', 'Anime', 'Products', 'Documents', 'Vehicles', 'Technical drawings', 'Icons and logos', 'Word art'];
const categoryKey = (name: string) => 'category' + name.replaceAll(' ', '');
const parts: Record<string, BoardPart> = {};
for (const name of categories) parts[categoryKey(name)] = { name, group: 'Image category', note: 'The authors report category scores for the top three models.' };
const stats: Record<string, BoardStat> = {
  rank: { name: 'Overall rank', unit: 'count', better: 'lower' },
  visual: { name: 'Visual points out of 50', unit: 'score', better: 'higher' },
  lpips: { name: 'LPIPS points out of 25', unit: 'score', better: 'higher' },
  psnr: { name: 'PSNR points out of 25', unit: 'score', better: 'higher' },
};
for (const name of dimensions) stats[name.toLowerCase()] = { name: name + ' pass rate', unit: '%', better: 'higher' };

export function unlimitedSvgRows(text: string): LeaderboardRow[] {
  requireBoard(text.includes('500 images') && text.includes('5,000 times') && text.includes('Visual pass rates by dimension (%)'), 'image and bootstrap scope');
  const scores = mdBoard(text, ['Rank','Model','Total /100','95% CI','Visual /50','LPIPS /25','PSNR /25']);
  const detail = mdBoard(text, ['Model', ...dimensions]);
  const dimensionsByModel = new Map(detail.map(([name,...values]) => [name, values]));
  requireBoard(dimensionsByModel.size === detail.length && detail.length === scores.length, 'dimension coverage');
  const top = scores.slice(0,3).map(r => r[1]);
  const subset = mdBoard(text, ['Category', 'Images', ...top]);
  requireBoard(subset.length === categories.length && new Set(subset.map(x => x[0])).size === categories.length, 'category coverage');
  let total = 0;
  for (const [category,n] of subset) {
    requireBoard(categories.includes(category) && count(n) > 0, 'category name or size');
    total += count(n);
  }
  requireBoard(total === 500, 'image count');
  let last = Infinity;
  const out = scores.map(([rank,model,mean,ci,visual,lpips,psnr],i): LeaderboardRow => {
    const interval = ci.match(/^([\d.]+)–([\d.]+)$/);
    requireBoard(interval && count(rank) === i+1 && dimensionsByModel.has(model), 'rank, interval or dimension join');
    const score = value(mean), low = value(interval[1]), high = value(interval[2]);
    requireBoard(low < high && low <= score && score <= high && score <= last, 'score interval or order');
    last = score;
    const metrics: Record<string, number> = {
      rank: i+1, visual: value(visual,0,50), lpips: value(lpips,0,25), psnr: value(psnr,0,25),
    };
    requireBoard(Math.abs(score - metrics.visual - metrics.lpips - metrics.psnr) <= .0201, 'total and components');
    dimensions.forEach((d,j) => { metrics[d.toLowerCase()] = value(dimensionsByModel.get(model)![j]); });
    if (i < 3) {
      let weighted = 0;
      for (const row of subset) {
        const categoryScore = value(row[2 + i]);
        metrics[categoryKey(row[0])] = categoryScore;
        weighted += count(row[1]) * categoryScore;
      }
      requireBoard(Math.abs(weighted / total - score) <= .0101, 'category means');
    }
    return { model, score, low, high, metrics, preserveScorePrecision: true };
  });
  return unique(out, 8);
}

export default {
  benchmark: 'unlimited-svg-bench', url: 'https://github.com/ernie-research/Unlimited-SVG-Bench#results', feed,
  terms: 'The authors publish scores, image bootstrap intervals and category comparisons in their public README.',
  headline: 'The 500-image score combines up to 50 visual points and up to 25 points each for LPIPS and PSNR.',
  parts, stats, exactMetrics: [...Object.keys(parts), ...Object.keys(stats)],
  async fetch() { return unlimitedSvgRows(await fetchText(feed)); },
} satisfies Leaderboard;
