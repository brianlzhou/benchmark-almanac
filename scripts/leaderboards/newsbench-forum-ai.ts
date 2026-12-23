// The redesigned election table still gives all four point estimates but
// omits the confidence bounds. Use the dated source only for exact matches.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import archive from '../lib/boards/newsbench-august-2026.json' with { type: 'json' };

export function newsRows(page: string): LeaderboardRow[] {
  const sections = [...page.matchAll(/<section\b[^>]*aria-label="NewsBench leaderboard"[^>]*>([\s\S]*?)<\/section>/g)];
  const section = sections[0]?.[1] ?? '';
  const headers = [...section.matchAll(/<option>([^<]+)<\/option>/g)].map(m => m[1]);
  const records = [...section.matchAll(/<li data-scores="([^"]+)"><strong>([^<]+)<\/strong>[\s\S]*?<span>([\d.]+)<\/span><\/li>/g)];
  if (!text(page).includes(archive.edition) || sections.length !== 1 ||
      headers.join('|') !== 'Overall score|Accuracy|Neutrality|Source quality' ||
      records.length !== archive.rows.length || (section.match(/<li\b/g) ?? []).length !== records.length)
    throw new Error('NewsBench: review election edition or coverage');
  const seen = new Set<string>();
  return records.map(([, encoded, label, shown]) => {
    const original = archive.rows.find(row => row.label === text(label));
    if (!original || seen.has(original.model)) throw new Error('NewsBench: changed participant');
    seen.add(original.model);
    const { score, metrics } = original;
    const expected = [score, metrics.factuality, metrics.neutrality, metrics.sourceTransparency];
    if (Number(shown) !== score || JSON.stringify(JSON.parse(encoded)) !== JSON.stringify(expected))
      throw new Error('NewsBench: review estimates before using prior intervals');
    return { model: original.label, score, metrics: { ...metrics } };
  });
}
const board: Leaderboard = {
  benchmark: 'newsbench-forum-ai', url: archive.url, feed: archive.url,
  terms: 'Forum AI reserves all rights. The public page lists eight models for the August 2026 election edition.',
  headline: 'Forum AI publishes overall scores and three dimensions for the August 2026 election edition. The confidence intervals come from the table read on 22 December 2026.',
  aliases: Object.fromEntries(archive.rows.map(r => [r.label, r.model])),
  parts: { neutrality: 'Neutrality', factuality: 'Accuracy', sourceTransparency: 'Source quality' },
  async fetch() { return newsRows(await fetchText(archive.url)); },
};
export default board;
