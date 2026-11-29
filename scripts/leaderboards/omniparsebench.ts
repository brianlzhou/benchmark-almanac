// Omni Parse Bench (Datalab). The results table is markdown under "## Results" in the omni_parse_bench
// README: per parser its weights, parameters, the headline score (0 to 100, the ranking), cost in US dollars
// per 1,000 pages, and text, tables and layout scores. The headline column is the score; rows marked
// "none" (no layout support) are skipped. A page is one task, so the cost per task is the per-1,000-pages
// price divided by 1,000. A trailing "*" (models used to make or check some tests) is dropped from names.
// Most rows are parsing products and OCR models; the general models (GPT, Claude, Gemini) match.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/datalab-to/omni_parse_bench/main/docs/leaderboard.md';

const board: Leaderboard = {
  benchmark: 'omniparsebench',
  parts: {
    text: { name: 'Text', group: 'Category' },
    tables: { name: 'Tables', group: 'Category' },
    layout: { name: 'Layout', group: 'Category' },
  },
  url: 'https://github.com/datalab-to/omni_parse_bench',
  feed: `${FEED} (All rows table, headline)`,
  terms: 'Leaderboard table in the datalab-to/omni_parse_bench repository (code Apache-2.0), reading only the published numbers.',
  stats: { refusals: { name: 'Refusals', unit: 'count', better: 'lower' } },
  async fetch() {
    const md = await fetchText(FEED);
    const start = md.indexOf('## All rows');
    if (start < 0) throw new Error('Missing Omni Parse Bench All rows section');
    const lines = md.slice(start).split('\n').filter((l) => l.startsWith('|'));
    const split = (l: string) => l.split('|').slice(1, -1).map((c) => c.trim());
    const head = split(lines[0] ?? '');
    const [iName, iHead, iCost] = [head.indexOf('parser'), head.indexOf('headline'), head.indexOf('USD / 1,000 pages')];
    if (iName < 0 || iHead < 0) throw new Error(`unexpected Omni Parse Bench columns: ${head.join(' | ')}`);
    const rows: LeaderboardRow[] = [];
    for (const line of lines.slice(2)) {
      const c = split(line);
      if (c.length !== head.length) break;
      const score = /\d/.test(c[iHead]) ? num(c[iHead]) : undefined;
      const perK = iCost >= 0 && /\d/.test(c[iCost]) ? num(c[iCost]) : undefined;
      if (!c[iName] || score === undefined) continue;
      const metrics: Record<string,number> = {};
      for (const key of ['text','tables','layout','refusals']) {
        const value=c[head.indexOf(key)];const n=value && /\d/.test(value)?num(value):undefined;
        if(n!==undefined)metrics[key]=n;
      }
      const size = c[head.indexOf('parameters')]?.match(/([\d.]+)\s*([MB])\b/i);
      const weights = c[head.indexOf('weights')];
      rows.push({ metrics, params: size ? Number(size[1]) / (size[2].toUpperCase() === 'M' ? 1000 : 1) : undefined,
        open: weights === 'open' ? true : weights === 'closed' ? false : undefined, model: c[iName].replace(/\s*[†‡*]+$/, '').trim(), score, cost: perK !== undefined ? perK / 1000 : undefined });
    }
    return rows;
  },
};
export default board;
