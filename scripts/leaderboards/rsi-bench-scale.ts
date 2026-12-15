// RSI Bench: Scale's own site serves the leaderboard as a static HTML table (#lb-all): model (with harness and
// reasoning effort below the name), mean of 3 (± half-width of the 95% attempts bootstrap interval), and best of 3.
// The score is the mean across all 45 tasks weighted equally; "Best of 3" is kept as metrics.best.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';
import { scaleHarness } from '../lib/scale.ts';

const PAGE = 'https://rsi-benchmark.com/tasks';

const board: Leaderboard = {
  benchmark: 'rsi-bench-scale',
  harnesses: 'system',
  reference: ['terminus-2'],
  url: PAGE,
  feed: `${PAGE} (the #lb-all leaderboard table in the static HTML)`,
  terms:
    "robots.txt on rsi-benchmark.com allows /tasks; the site links Scale's website terms (August 2021), which limit use to supported browsers for internal purposes. The almanac imports Scale's boards with credit and a link.",
  aliases: {},
  stats: {
    best: { name: 'Best run score', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(PAGE);
    const lbMatch = html.match(/<table\b[^>]*id="lb-all"[^>]*>[\s\S]*?<\/table>/i);
    const table = (lbMatch ? tables(lbMatch[0])[0] : undefined) ?? tables(html).find((t) => t[0]?.some((c) => /^mean/i.test(c.text)));
    if (!table) throw new Error('no leaderboard table on the page');
    const head = table[0].map((c) => c.text.toLowerCase());
    const modelCol = head.indexOf('model');
    const meanCol = head.findIndex((h) => h === 'mean' || h.startsWith('mean of '));
    const bestCol = head.findIndex((h) => h === 'best run' || h.startsWith('best of '));
    const trials = Number(head[meanCol]?.match(/mean of (\d+)/)?.[1]) || undefined;
    if (modelCol < 0 || meanCol < 0) throw new Error('no model/mean columns on the page');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const meanCell = r[meanCol];
      if (!meanCell) continue;
      const rawScore = meanCell.attrs['data-v'] ? Number(meanCell.attrs['data-v']) : num(meanCell.text);
      if (rawScore === undefined || !Number.isFinite(rawScore)) continue;
      const score = Number(rawScore.toFixed(2));
      const pm = meanCell.text.match(/±\s*([\d.]+)/)?.[1];
      const half = pm ? Number(pm) : undefined;
      const bestCell = bestCol >= 0 ? r[bestCol] : undefined;
      const rawBest = bestCell ? (bestCell.attrs['data-v'] ? Number(bestCell.attrs['data-v']) : num(bestCell.text)) : undefined;
      const best = rawBest !== undefined && Number.isFinite(rawBest) ? Number(rawBest.toFixed(2)) : undefined;

      const modelHtml = r[modelCol]?.html ?? '';
      const [namePart, metaPart] = modelHtml.split(/<br\s*\/?>/i);
      const model = text(namePart ?? '');
      if (!model) continue;
      const meta = text(metaPart ?? '');
      const [rawHarness, rawEffort] = meta ? meta.split(/\s*·\s*/) : [];
      const h = rawHarness?.trim();
      const effort = rawEffort?.trim().match(/^[a-z-]+/i)?.[0].toLowerCase();
      rows.push({
        model,
        score,
        ...(half !== undefined && Number.isFinite(half) ? { low: Number((score - half).toFixed(2)), high: Number((score + half).toFixed(2)) } : {}),
        ...(trials ? { trials } : {}),
        setting: effort,
        harness: h ? (scaleHarness(h) ?? h) : undefined,
        ...(best !== undefined ? { metrics: { best } } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`RSI Bench row count dropped: ${rows.length}`);
    return rows;
  },
};
export default board;
