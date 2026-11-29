// Video-Index (Song et al.), read from the official live benchmark leaderboard page.
// Headline score is Video accuracy (%); keeps Blind accuracy, visual Gain, four capability dimensions,
// and distinguishes Agent vs. Fixed-frame protocol from each row's data-type attribute.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text, num } from '../lib/html.ts';

const URL = 'https://www.enxinsong.com/blog/video-index/';

function cleanModelCell(rawHtml: string): string {
  const primary = rawHtml.split(/<(?:span|div|details|button|p)\b[^>]*class="[^"]*(?:note|tip|pop|badge|sub|meta|contrib)/i)[0] ?? rawHtml;
  let name = text(primary).trim();
  name = name.replace(/[\u4e00-\u9fff].*$/s, '').trim();
  name = name.replace(/\s*(?:contributed by|reported in).*$/i, '').trim();
  return name;
}

const board: Leaderboard = {
  benchmark: 'video-index',
  url: URL,
  feed: URL,
  notModels: /^Human volunteers$/i,
  terms: 'Public Video-Index leaderboard published by Song et al. The almanac credits and links enxinsong.com/blog/video-index/.',
  parts: {
    perception: { name: 'Perception' },
    temporal: { name: 'Temporal' },
    spatial: { name: 'Spatial' },
    reasoning: { name: 'Reasoning' },
  },
  stats: {
    blind: { name: 'Blind accuracy', unit: '%', better: 'higher', note: 'Accuracy answering questions without video frames.' },
    gain: { name: 'Visual gain', unit: '%', better: 'higher', note: 'Video accuracy minus blind accuracy.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tblMatch = html.match(/<table\b[\s\S]*?<\/table>/i);
    if (!tblMatch) throw new Error('Video-Index leaderboard table missing');

    const rawRows: { model: string; dataType?: string; isHuman: boolean; score: number; metrics: Record<string, number> }[] = [];
    for (const tr of tblMatch[0].matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
      const attrs = tr[1];
      const cells = [...tr[2].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => c[1]);
      if (cells.length < 8) continue;
      if (/^model/i.test(text(cells[0]))) continue;
      const model = cleanModelCell(cells[0]);
      const score = num(text(cells[1]));
      if (!model || score == null) continue;
      const isHuman = /^human\b/i.test(model);
      const dtMatch = attrs.match(/data-type="([^"]+)"/i);
      const dataType = dtMatch ? dtMatch[1].toLowerCase() : undefined;
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['blind', 2],
        ['gain', 3],
        ['perception', 4],
        ['temporal', 5],
        ['spatial', 6],
        ['reasoning', 7],
      ];
      for (const [k, idx] of cols) {
        const v = num(text(cells[idx]));
        if (v != null) metrics[k] = v;
      }
      rawRows.push({ model: isHuman ? 'Human volunteers' : model, dataType, isHuman, score, metrics });
    }
    if (!rawRows.length) throw new Error('Video-Index parsed 0 rows');

    // Emit setting when a model appears under both Agent and Fixed-frame protocols, or for explicit Agent rows.
    const counts = new Map<string, number>();
    for (const r of rawRows) counts.set(r.model, (counts.get(r.model) ?? 0) + 1);

    return rawRows.map((r) => {
      let setting: string | undefined;
      if (r.dataType === 'agent') setting = 'Agent';
      else if (r.dataType === 'fixed' && (counts.get(r.model) ?? 0) > 1) setting = 'Fixed frames';
      return {
        model: r.model,
        ...(setting ? { setting } : {}),
        score: r.score,
        ...(Object.keys(r.metrics).length ? { metrics: r.metrics } : {}),
      };
    });
  },
};

export default board;
