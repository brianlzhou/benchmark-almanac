// Writer Palmyra X6 Enterprise Workflow Evaluations: average scores across nine production workflow evaluations in the launch post.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const PAGE = 'https://writer.com/blog/palmyra-x6-major-harness-release/';

const board: Leaderboard = {
  benchmark: 'palmyra-x6-enterprise-workflows-writer',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (nine-evaluation enterprise workflow summary)`,
  terms: 'Public WRITER release blog. Benchmark Almanac credits WRITER and links the source.',
  stats: {
    priceIn: { name: 'Input price', unit: 'usd-per-mtok', better: 'lower' },
    priceOut: { name: 'Output price', unit: 'usd-per-mtok', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const body = text(await fetchText(PAGE));
    const m = body.match(
      /scoring an average of ([\d.]+) \(out of 1\.00\) across all nine evaluations at \$([\d.]+) per million input tokens and \$([\d.]+) per million output tokens, ahead of Claude Opus 4\.8 \(([\d.]+) at \$([\d.]+)\/\$([\d.]+) per million\), Claude Sonnet 4\.6 \(([\d.]+) at \$([\d.]+)\/\$([\d.]+)\), GPT-5\.5 \(([\d.]+) at \$([\d.]+)\/\$([\d.]+)\) and Gemini 3\.1 \(([\d.]+) at \$([\d.]+)\/\$([\d.]+)\)/,
    );
    if (!m) throw new Error('Palmyra X6 enterprise workflow summary missing');
    return [
      { model: 'Palmyra X6', score: Number(m[1]), metrics: { priceIn: Number(m[2]), priceOut: Number(m[3]) } },
      { model: 'Claude Opus 4.8', score: Number(m[4]), metrics: { priceIn: Number(m[5]), priceOut: Number(m[6]) } },
      { model: 'Claude Sonnet 4.6', score: Number(m[7]), metrics: { priceIn: Number(m[8]), priceOut: Number(m[9]) } },
      { model: 'GPT-5.5', score: Number(m[10]), metrics: { priceIn: Number(m[11]), priceOut: Number(m[12]) } },
      { model: 'Gemini 3.1 Pro', score: Number(m[13]), metrics: { priceIn: Number(m[14]), priceOut: Number(m[15]) } },
    ];
  },
};

export default board;
