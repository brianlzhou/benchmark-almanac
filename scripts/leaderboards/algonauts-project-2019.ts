// Algonauts Project 2019: predicting human visual brain responses (fMRI Track 1 and MEG Track 2).
// The organizers publish four leaderboards (Track 1 Challenge, Track 1 Hidden, Track 2 Challenge, Track 2 Hidden)
// scored by average noise-normalized squared correlation R^2 (%). Headline is Track 1 (fMRI) Challenge Test Set;
// EVC, IT, Track 1 Hidden, and Track 2 Challenge/Hidden scores are merged per team as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://algonautsproject.com/2019/challenge.html';

const board: Leaderboard = {
  benchmark: 'algonauts-project-2019',
  url: URL,
  feed: URL,
  static: 'paper',
  notModels: /^noise ceiling$/i,
  headline: 'The organizers score fMRI (Track 1) and MEG (Track 2) separately, so the headline is Track 1 Challenge Test Set average noise-normalized R-squared.',
  terms: 'Public Algonauts Project 2019 challenge results page; robots.txt returns 404.',
  parts: {
    track2ChallengeEarly: { name: 'Early interval', group: 'Track 2 challenge (MEG)', unit: '%', better: 'higher' },
    track2ChallengeLate: { name: 'Late interval', group: 'Track 2 challenge (MEG)', unit: '%', better: 'higher' },
    track2HiddenEarly: { name: 'Early interval', group: 'Track 2 hidden (MEG)', unit: '%', better: 'higher' },
    track2HiddenLate: { name: 'Late interval', group: 'Track 2 hidden (MEG)', unit: '%', better: 'higher' },
    evc: { name: 'Track 1 EVC', group: 'Track 1 (fMRI)', unit: 'score', better: 'higher' },
    it: { name: 'Track 1 IT', group: 'Track 1 (fMRI)', unit: 'score', better: 'higher' },
    track1Hidden: { name: 'Track 1 Hidden Test Set', group: 'Track 1 (fMRI)', unit: 'score', better: 'higher' },
    track2Challenge: { name: 'Track 2 Challenge Test Set (MEG)', group: 'Track 2 (MEG)', unit: 'score', better: 'higher' },
    track2Hidden: { name: 'Track 2 Hidden Test Set (MEG)', group: 'Track 2 (MEG)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const all = tables(html).filter((t) => t[1]?.some((c) => /Team Name/i.test(c.text)));
    if (all.length < 4) throw new Error(`Algonauts 2019 expected 4 tables, found ${all.length}`);

    const readMap = (t: typeof all[0]) => {
      const m = new Map<string, { a?: number; b?: number; score: number }>();
      for (const r of t.slice(2)) {
        const team = r[1]?.text.trim();
        const score = num(r[4]?.text);
        if (!team || /^noise ceiling$/i.test(team) || score === undefined) continue;
        m.set(team, { a: num(r[2]?.text), b: num(r[3]?.text), score });
      }
      return m;
    };

    const t1c = readMap(all[0]);
    const t1h = readMap(all[1]);
    for (const table of all.slice(2, 4)) {
      if (table[0][2]?.text !== 'Early Interval' || table[0][3]?.text !== 'Late Interval')
        throw new Error('Unexpected MEG split columns');
    }
    const t2c = readMap(all[2]);
    const t2h = readMap(all[3]);

    const rows: LeaderboardRow[] = [];
    for (const [team, v] of t1c) {
      const metrics: Record<string, number> = {};
      if (v.a !== undefined) metrics.evc = v.a;
      if (v.b !== undefined) metrics.it = v.b;
      if (t1h.has(team)) metrics.track1Hidden = t1h.get(team)!.score;
      const challenge = t2c.get(team);
      const hidden = t2h.get(team);
      if (challenge?.a !== undefined) metrics.track2ChallengeEarly = challenge.a;
      if (challenge?.b !== undefined) metrics.track2ChallengeLate = challenge.b;
      if (hidden?.a !== undefined) metrics.track2HiddenEarly = hidden.a;
      if (hidden?.b !== undefined) metrics.track2HiddenLate = hidden.b;
      if (t2c.has(team)) metrics.track2Challenge = t2c.get(team)!.score;
      if (t2h.has(team)) metrics.track2Hidden = t2h.get(team)!.score;
      rows.push({
        model: team,
        submitter: team,
        score: v.score,
        date: '2019-07-01',
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`Algonauts 2019 expected >= 15 teams, got ${rows.length}`);
    return rows;
  },
};
export default board;
