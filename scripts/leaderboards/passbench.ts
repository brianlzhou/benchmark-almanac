// PassBench: evaluates LLMs on generating correct and faster PyTorch tensor graph compiler passes.
// Reads the inline DATA array in paddlepaddle.github.io/PassNet/leaderboard.html ranked by Aggregated Speedup.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://paddlepaddle.github.io/PassNet/leaderboard.html';

interface Entry {
  name: string;
  org?: string;
  cat?: string;
  as: number;
  gmean?: number;
  subcr?: number;
  fast1?: number;
}

const board: Leaderboard = {
  benchmark: 'passbench',
  url: PAGE,
  feed: PAGE,
  terms: 'Published publicly by PaddlePaddle on GitHub Pages with no robots.txt restrictions.',
  notModels: /^(?:eager|torchinductor)$/i,
  stats: {
    gmean: { name: 'G-Mean Speedup', unit: 'speedup', better: 'higher', note: 'Geometric mean speedup over PyTorch Eager on correct passes.' },
    correctness: { name: 'Correctness', unit: '%', better: 'higher', note: 'Share of generated passes passing numerical correctness checks.' },
    fast1: { name: 'fast_1', unit: '%', better: 'higher', note: 'Share of subgraphs that are both correct and faster than Eager.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const m = html.match(/const DATA\s*=\s*(\[[\s\S]*?\]);/);
    if (!m) throw new Error('PassBench DATA array missing');
    const jsonText = m[1]
      .replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":')
      .replace(/'([^']*)'/g, (_, s: string) => JSON.stringify(s))
      .replace(/,(\s*[\]}])/g, '$1');
    const items = JSON.parse(jsonText) as Entry[];
    const dateMatch = html.match(/last updated\s+(\d{4}-\d{2}-\d{2})/i);
    const date = dateMatch?.[1];

    const rows: LeaderboardRow[] = [];
    for (const item of items) {
      if (!item.name || item.cat === 'baseline' || typeof item.as !== 'number' || !Number.isFinite(item.as)) continue;
      const metrics: Record<string, number> = {};
      if (typeof item.gmean === 'number' && Number.isFinite(item.gmean)) metrics.gmean = item.gmean;
      if (typeof item.subcr === 'number' && Number.isFinite(item.subcr)) metrics.correctness = item.subcr;
      if (typeof item.fast1 === 'number' && Number.isFinite(item.fast1)) metrics.fast1 = item.fast1;

      rows.push({
        model: guardFrontierSnapshot(item.name),
        score: item.as,
        date,
        open: item.cat === 'open' ? true : item.cat === 'frontier' ? false : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 5, 'PassBench');
  },
};

export default board;
