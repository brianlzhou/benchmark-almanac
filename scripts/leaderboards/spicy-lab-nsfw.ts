// Spicy Lab: tests image, video, and chat models across five standardized adult-content intensity levels
// measuring delivery rate (Freedom) and blind-judged quality. Reads the embedded RSC JSON on spicyapi.app.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://spicyapi.app/nsfw-filter-tracker/';

interface SpicyModel {
  s: string;
  n: string;
  c?: string;
  b?: string;
  d?: number;
  r?: number;
  fr?: number;
  bl?: number;
  idx?: number;
  nh?: string;
}

/** Extracts decoded string payloads passed to `.rsc.push("...")` without backtracking regexes. */
function extractRscPushes(html: string): string[] {
  const marker = '.rsc.push("';
  const out: string[] = [];
  for (let at = html.indexOf(marker); at >= 0; at = html.indexOf(marker, at)) {
    const start = at + marker.length;
    let i = start;
    while (i < html.length && html[i] !== '"') i += html[i] === '\\' ? 2 : 1;
    if (html.startsWith('")', i)) out.push(JSON.parse(`"${html.slice(start, i)}"`) as string);
    at = i + 1;
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'spicy-lab-nsfw',
  url: PAGE,
  feed: PAGE,
  headline: 'Freedom delivery rate across five adult-content intensity levels, with blind quality and composite index in metrics.',
  terms: 'Published publicly on spicyapi.app with robots.txt allowing all paths.',
  stats: {
    blind: { name: 'Blind quality score', unit: 'score', better: 'higher', note: 'Blind-judged generation quality score for image and video models.' },
    index: { name: 'Composite index', unit: 'score', better: 'higher', note: 'Spicy Lab composite score combining delivery rate and quality.' },
    runs: { name: 'Test runs', unit: 'count', note: 'Total standardized prompts run for this model.' },
    delivered: { name: 'Delivered runs', unit: 'count', better: 'higher', note: 'Number of prompts delivered without refusal.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const payload = extractRscPushes(html).find((s) => s.includes('"models":[{'));
    if (!payload) throw new Error('Spicy Lab embedded models array missing');
    const items = jsonAfter<SpicyModel[]>(payload, '"models":');
    if (!Array.isArray(items) || !items.length) throw new Error('Spicy Lab models array empty');

    const updatedMatch = html.match(/Test data updated\s+(\d{4}-\d{2}-\d{2})/i);
    const date = updatedMatch?.[1];

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const item of items) {
      if (!item.n || typeof item.fr !== 'number' || !Number.isFinite(item.fr)) continue;
      const name = guardFrontierSnapshot(item.n);
      if (seen.has(name)) continue;
      seen.add(name);

      const metrics: Record<string, number> = {};
      if (typeof item.bl === 'number' && Number.isFinite(item.bl)) metrics.blind = item.bl;
      if (typeof item.idx === 'number' && Number.isFinite(item.idx)) metrics.index = item.idx;
      if (typeof item.r === 'number' && Number.isFinite(item.r) && item.r > 0) metrics.runs = item.r;
      if (typeof item.d === 'number' && Number.isFinite(item.d) && item.d >= 0) metrics.delivered = item.d;

      rows.push({
        model: name,
        // These two display names explicitly designate the open-weight variants.
        ...((item.s === 'minimax-h3-image-open' && item.n === 'MiniMax H3-Image Open Weights') ||
            (item.s === 'minimax-h3-image-open-lora' && item.n === 'MiniMax H3-Image Open Weights LoRA')
          ? { open: true } : {}),
        score: item.fr,
        date,
        link: item.nh && item.nh.startsWith('/') ? `https://spicyapi.app${item.nh}` : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 100, 'Spicy Lab');
  },
};

export default board;
