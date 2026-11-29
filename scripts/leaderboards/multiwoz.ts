// MultiWOZ dialogue state tracking official GitHub leaderboard (Joint Goal Accuracy and Slot Accuracy).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanModelLabel, dedupeRows, parseFirstNum } from '../lib/boards/nlp-progress.ts';

const FEED = 'https://raw.githubusercontent.com/budzianowski/multiwoz/master/README.md';

const board: Leaderboard = {
  benchmark: 'multiwoz',
  url: 'https://github.com/budzianowski/multiwoz',
  feed: FEED,
  terms: 'Public MIT-licensed MultiWOZ leaderboard maintained by the benchmark authors on GitHub.',
  parts: {
    v21Joint: { name: 'MultiWOZ 2.1 joint accuracy', group: 'Version' },
    v22Joint: { name: 'MultiWOZ 2.2 joint accuracy', group: 'Version' },
  },
  stats: {
    slotAcc: { name: 'Slot accuracy', unit: '%', better: 'higher', note: 'Per-slot accuracy on MultiWOZ 2.0.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tblMatch = md.match(/<table>[\s\S]*?<\/table>/i);
    if (!tblMatch) throw new Error('MultiWOZ leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    const trRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let tr: RegExpExecArray | null;
    while ((tr = trRe.exec(tblMatch[0])) !== null) {
      const tds = [...tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (tds.length < 7) continue;
      const rawName = tds[0].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const linkMatch = tds[0].match(/href="(https?:\/\/[^"]+)"/i);
      const j20 = parseFirstNum(tds[1].replace(/<[^>]+>/g, ''));
      const s20 = parseFirstNum(tds[2].replace(/<[^>]+>/g, ''));
      const j21 = parseFirstNum(tds[3].replace(/<[^>]+>/g, ''));
      const j22 = parseFirstNum(tds[5].replace(/<[^>]+>/g, ''));
      if (!rawName || j20 === undefined) continue;
      const metrics: Record<string, number> = {};
      if (s20 !== undefined) metrics.slotAcc = s20;
      if (j21 !== undefined) metrics.v21Joint = j21;
      if (j22 !== undefined) metrics.v22Joint = j22;
      rows.push({
        model: cleanModelLabel(rawName),
        score: j20,
        link: linkMatch?.[1],
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    const out = dedupeRows(rows);
    if (out.length < 5) throw new Error(`MultiWOZ parsed too few rows: ${out.length}`);
    return out;
  },
};

export default board;
