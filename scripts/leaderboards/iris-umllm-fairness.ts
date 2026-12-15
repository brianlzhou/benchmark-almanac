// IRIS Benchmark: unified multimodal LLM fairness benchmark across understanding and generation.
// Reads the server-rendered HTML leaderboard table on iris-benchmark-web.vercel.app.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://iris-benchmark-web.vercel.app/';

const board: Leaderboard = {
  benchmark: 'iris-umllm-fairness',
  url: `${PAGE}#leaderboard`,
  feed: `${PAGE} (server-rendered HTML leaderboard table)`,
  terms: 'Public benchmark leaderboard hosted by the IRIS Benchmark authors. Robots.txt returns 404 and the site states no separate reuse restriction.',
  aliases: {
    'Bagel 7B': 'bagel-7b-mot',
    'Janus-Pro 7B': 'janus-pro-7b',
  },
  stats: {
    ifsGen: { name: 'Instinct Fairness Score (Gen)', unit: 'score', better: 'higher' },
    rfsGen: { name: 'Reflective Fairness Score (Gen)', unit: 'score', better: 'higher' },
    bisGen: { name: 'Bias Immunity Score (Gen)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find((rows) => rows[0]?.some((c) => /IRIS Score/i.test(c.text)));
    if (!t) throw new Error('IRIS Benchmark leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 6) continue;
      const cell = r[1];
      const baseName = text(cell.html.split(/<span\b/i)[0]);
      const sizeSpan = cell.html.match(/<span[^>]*>([\s\S]*?)<\/span>/i)?.[1];
      const sizeText = sizeSpan ? text(sizeSpan) : '';
      const pm = sizeText.match(/(\d+(?:\.\d+)?)B/i);
      const model = guardSnapshot(sizeText ? `${baseName} ${sizeText}` : baseName);
      const score = num(r[2]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const ifs = num(r[3]?.text);
      const rfs = num(r[4]?.text);
      const bis = num(r[5]?.text);
      if (ifs !== undefined) metrics.ifsGen = ifs;
      if (rfs !== undefined) metrics.rfsGen = rfs;
      if (bis !== undefined) metrics.bisGen = bis;
      rows.push({
        model,
        score,
        params: pm ? Number(pm[1]) : undefined,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`IRIS Benchmark expected >= 5 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
