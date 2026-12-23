// Orbia v1.1 publishes two diagnostics after six scored dimensions.
// Use the printed overall and keep the diagnostics separate from the dimensions.
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const SITE = 'https://orbia-bench.github.io';
const board: Leaderboard = {
  benchmark: 'orbia', url: SITE, feed: SITE,
  terms: 'Public research benchmark website published by the Orbia authors.',
  headline: 'Orbia v1.1 reports the overall score. Reach% and Tail quality are diagnostics. The earlier table uses different scores.',
  parts: {
    control: { name: 'Control', unit: 'score', better: 'higher' },
    quality: { name: 'Quality', unit: 'score', better: 'higher' },
    inputPreservation: { name: 'Input preservation', unit: 'score', better: 'higher' },
    persistence: { name: 'Persistence', unit: 'score', better: 'higher' },
    consistency3d: { name: '3D consistency', unit: 'score', better: 'higher' },
    stability: { name: 'Stability', unit: 'score', better: 'higher' },
  },
  stats: {
    reach: { name: 'Reach%', unit: '%', better: 'higher', note: 'Share of cases that reach both revisit checkpoints.' },
    tailQuality: { name: 'Tail quality', unit: 'score', better: 'higher', note: 'Visual quality in the lowest 10% of five-second windows.' },
  },
  async fetch() { return orbiaRows(await fetchText(SITE)); },
};

export function orbiaRows(html: string): LeaderboardRow[] {
  const [table, ...extra] = tables(html);
  const header = 'Model|Overall|Control|Quality|Input preservation|Persistence|3D consistency|Stability|Reach%|Tail quality';
  if (extra.length || table?.[0]?.map(c => c.text).join('|') !== header ||
      !text(html).includes('ORBIA v1.1 · Reach%') || table.length < 34)
    throw new Error('Orbia: review edition, columns or coverage');
  const seen = new Set<string>();
  return table.slice(1).map(r => {
    const label = r[0]?.html.match(/<span>([\s\S]*?)<small[^>]*>([\s\S]*?)<\/small><\/span>/i);
    const model = text(label?.[1] ?? ''), setting = text(label?.[2] ?? '');
    const link = r[0]?.html.match(/<a[^>]*class="[^"]*lb-link[^"]*"[^>]*href="([^"]+)"/i)?.[1]?.replace(/&amp;/g, '&');
    const key = JSON.stringify([model, setting]);
    if (!model || !['Camera', 'Text', 'Action'].includes(setting) || seen.has(key) || r.length !== 10 ||
        (link ? !/^https?:\/\/\S+$/.test(link) : model !== 'Canova-Space'))
      throw new Error('Orbia: incomplete or duplicate row');
    seen.add(key);
    const [score, control, quality, inputPreservation, persistence, consistency3d, stability, reach, tailQuality] =
      r.slice(1).map((c, i) => {
        const number = i === 7 ? /^(\d+(?:\.\d+)?)%$/ : /^(\d+(?:\.\d+)?)$/;
        const value = Number(c.text.match(number)?.[1]);
        if (!Number.isFinite(value) || value > 100) throw new Error('Orbia: invalid measurement');
        return value;
      });
    return { model, setting, score, ...(link ? { link } : {}),
      metrics: { control, quality, inputPreservation, persistence, consistency3d, stability, reach, tailQuality } };
  });
}
export default board;
