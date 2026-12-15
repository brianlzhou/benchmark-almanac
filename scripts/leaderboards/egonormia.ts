import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/project-site-tables.ts';
import { jsLiteral } from '../lib/html.ts';

const feed = 'https://egonormia.org';

interface Entry {
  model: string;
  date: string;
  organization: string;
  both: number;
  act: number;
  jus: number;
  sens: number;
}

const board: Leaderboard = {
  benchmark: 'egonormia', url: 'https://opensocial.world/leaderboard', feed,
  terms: 'The public EgoNormia page ships both splits as data in its leaderboard script. The site terms apply.',
  headline: 'The Full Dataset tab reports Both, the accuracy of getting the action and justification right together.',
  aliases: {
    'Gemini 2.5 Pro (05-06-2025 Preview)': 'gemini-2-5-pro-may-2025',
    'Gemini 2.5 Flash (04-17-2025 Preview)': 'gemini-2-5-flash-apr-2025',
  },
  stats: {
    act: { name: 'Action', unit: '%', better: 'higher' },
    jus: { name: 'Justification', unit: '%', better: 'higher' },
    sens: { name: 'Sensitivity', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const path = html.match(/<script\b[^>]*\bsrc="(\/_next\/static\/chunks\/app\/leaderboard\/page-[a-z0-9]+\.js)"/i)?.[1];
    if (!path) throw new Error('No public EgoNormia leaderboard chunk');
    const script = await fetchText(new URL(path, board.url).href);
    if (!script.includes('Full Dataset:') || !script.includes('video_verified:')) throw new Error('Check EgoNormia splits');
    const rows: LeaderboardRow[] = [];
    for (const setting of ['Blind', 'Pipeline', 'Video']) {
      const marker = setting.toLowerCase() + ':[';
      const start = script.indexOf(marker);
      if (start < 0) throw new Error('No ' + setting + ' results');
      for (const e of jsLiteral<Entry[]>(script, start + marker.length - 1)) {
        const model = e.model.replace(/^[🥇🥈🥉]\s*/u, '');
        if (model === 'Human' || model === 'Constant Choice' || model.includes('-V')) continue;
        rows.push({ model, setting, date: e.date, submitter: e.organization, score: e.both,
          metrics: { act: e.act, jus: e.jus, sens: e.sens } });
      }
    }
    return checked(rows, 0, 100);
  },
};
export default board;
