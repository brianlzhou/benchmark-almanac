// Habitat Challenge 2019 (PointNav).
// The official results page publishes separate RGB and RGB-D leaderboards ranked by SPL (0 to 1).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { HABITAT_TERMS } from '../lib/boards/lb-sa-hf-aihabitat.ts';

const URL = 'https://aihabitat.org/challenge/2019/';

const board: Leaderboard = {
  benchmark: 'habitat-challenge-2019',
  url: URL,
  feed: URL,
  terms: HABITAT_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const rows: LeaderboardRow[] = [];
    for (const track of ['RGB', 'RGB-D'] as const) {
      const m = html.match(new RegExp(`<h3[^>]*>\\s*${track}\\s+Leaderboard\\s*</h3>([\\s\\S]*?)</table>`, 'i'));
      if (!m) throw new Error(`Habitat 2019 ${track} table missing`);
      const tbl = tables(`${m[1]}</table>`)[0];
      if (!tbl || tbl.length < 2) throw new Error(`Habitat 2019 ${track} table empty`);
      const heads = tbl[0].map((c) => c.text.toUpperCase());
      const iTeam = heads.indexOf('TEAM');
      const iSpl = heads.indexOf('SPL');
      if (iTeam < 0 || iSpl < 0) throw new Error(`Habitat 2019 ${track} columns changed`);
      for (const r of tbl.slice(1)) {
        const model = (r[iTeam]?.text ?? '').trim();
        const score = num(r[iSpl]?.text);
        if (!model || score === undefined) continue;
        rows.push({
          model,
          submitter: model,
          setting: track,
          score,
          date: '2019-05-18',
        });
      }
    }
    return checked(rows, 15);
  },
};

export default board;
