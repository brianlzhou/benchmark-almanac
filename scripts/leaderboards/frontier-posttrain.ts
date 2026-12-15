// Frontier PostTrain (FreeSolo): Bradley-Terry Elo rating centered at 1,000 across seven enterprise post-training
// environments (three runs each). Also captures mean percentage of human MLE baseline, average cost and output tokens.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const PAGE = 'https://freesolo.co/frontier-posttrain';

function parseCompactTokens(raw: string): number | undefined {
  const m = raw.trim().match(/^([\d.]+)\s*([kKmMbB])?$/);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return undefined;
  const mult = m[2]?.toLowerCase() === 'm' ? 1e6 : m[2]?.toLowerCase() === 'k' ? 1e3 : m[2]?.toLowerCase() === 'b' ? 1e9 : 1;
  return Math.round(n * mult);
}

const board: Leaderboard = {
  benchmark: 'frontier-posttrain',
  url: PAGE,
  feed: PAGE,
  terms: 'Public leaderboard page on freesolo.co. robots.txt allows all paths.',
  aliases: {
    'Fable 5.2': 'claude-fable-5-2',
    'Carbon 4': 'gemini-4-carbon',
    'Neon 4': 'gemini-4-neon',
    'Astra 6.2': 'gpt-6-2-astra',
    'Deepseek V4.1 Flash': 'deepseek-v4-1-flash',
  },
  stats: {
    pctHuman: {
      name: 'Share of human baseline',
      unit: '%',
      better: 'higher',
      note: 'Mean percentage of human MLE baseline across seven enterprise environments.',
    },
  },
  chart: {
    title: 'Elo vs. average cost',
    x: { key: 'cost', label: 'Average cost', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Elo', unit: 'elo', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const rows: LeaderboardRow[] = [];
    const blocks = html.split(/<div class="fp-row">/);
    for (const block of blocks.slice(1)) {
      const end = block.indexOf('</div>');
      const rowHtml = end >= 0 ? block.slice(0, end) : block;
      const modelMatch = rowHtml.match(/<span class="fp-model">([\s\S]*?)<\/span>/);
      const eloMatch = rowHtml.match(/<span class="fp-(?:elo|alt)">[\s\S]*?<b>([\d,]+(?:\.\d+)?)<\/b>/);
      if (!modelMatch || !eloMatch) continue;
      const model = text(modelMatch[1]);
      const score = Number(eloMatch[1].replace(/,/g, ''));
      if (!model || !Number.isFinite(score)) continue;
      const humanMatch = rowHtml.match(/<span class="fp-human">[\s\S]*?<b>([\d.]+)%<\/b>/);
      const pctHuman = humanMatch ? Number(humanMatch[1]) : undefined;
      const costMatch = rowHtml.match(/<span>\$([\d,.]+)<\/span>/);
      const cost = costMatch ? Number(costMatch[1].replace(/,/g, '')) : undefined;
      const tokMatch = rowHtml.match(/<span>\$(?:[\d,.]+)<\/span>\s*<span>([^<]+)<\/span>/);
      const tokens = tokMatch ? parseCompactTokens(text(tokMatch[1])) : undefined;
      rows.push({
        model,
        score,
        trials: 3,
        cost: Number.isFinite(cost) ? cost : undefined,
        tokens,
        metrics: pctHuman !== undefined && Number.isFinite(pctHuman) ? { pctHuman } : undefined,
      });
    }
    if (!rows.length) throw new Error('Frontier PostTrain rows missing');
    return rows;
  },
};
export default board;
