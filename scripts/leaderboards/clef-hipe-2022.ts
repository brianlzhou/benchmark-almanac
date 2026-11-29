// CLEF HIPE-2022 shared task results, read from the official organizers' evaluation results page.
// Uses the hipe2020 NERC-Coarse German strict micro F1 leaderboard (0 to 1, primary track),
// keeping Precision, Recall and fuzzy micro F1 for each submitted system.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const URL = 'https://hipe-eval.github.io/HIPE-2022/results';

const board: Leaderboard = {
  benchmark: 'clef-hipe-2022',
  url: URL,
  feed: URL,
  headline: 'Strict micro F1 on the hipe2020 German NERC-Coarse track.',
  terms: 'Public CLEF HIPE-2022 shared task evaluation results published by the organizers. The almanac credits and links hipe-eval.github.io/HIPE-2022/results.',
  stats: {
    precision: { name: 'Precision (strict)', unit: 'score', better: 'higher' },
    recall: { name: 'Recall (strict)', unit: 'score', better: 'higher' },
    fuzzyF1: { name: 'Fuzzy F1', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    if (allTables.length < 3) throw new Error('CLEF HIPE-2022 results tables missing');

    // Table 0 maps team keys (team1, team2, ...) to team names.
    const teamNames = new Map<string, string>();
    for (const row of allTables[0].slice(1)) {
      const k = row[0]?.text.trim();
      const name = row[1]?.text.trim();
      if (k && name) teamNames.set(k.toLowerCase(), name);
    }

    // Table 1 is NERC-Coarse hipe2020 German strict; Table 2 is fuzzy.
    const strictTbl = allTables[1];
    const fuzzyTbl = allTables[2];
    const sh = (strictTbl[0] ?? []).map((c) => c.text.toLowerCase());
    if (!sh.includes('system') || !sh.includes('f1')) throw new Error('CLEF HIPE-2022 strict table schema changed');

    const fuzzyBySys = new Map<string, number>();
    for (const row of fuzzyTbl.slice(1)) {
      const sys = row[1]?.text.trim();
      const f1 = num(row[2]?.text);
      if (sys && f1 != null) fuzzyBySys.set(sys, f1);
    }

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const row of strictTbl.slice(1)) {
      const sys = row[1]?.text.trim() ?? '';
      const f1 = num(row[2]?.text);
      if (!sys || f1 == null || seen.has(sys)) continue;
      seen.add(sys);
      const teamKey = sys.split('_')[0].toLowerCase();
      const teamLabel = teamNames.get(teamKey);
      const model = teamLabel ? `${teamLabel} (${sys})` : sys;
      const precision = num(row[3]?.text);
      const recall = num(row[4]?.text);
      const fuzzyF1 = fuzzyBySys.get(sys);
      const metrics: Record<string, number> = {};
      if (precision != null) metrics.precision = precision;
      if (recall != null) metrics.recall = recall;
      if (fuzzyF1 != null) metrics.fuzzyF1 = fuzzyF1;
      rows.push({
        model,
        score: f1,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('CLEF HIPE-2022 parsed 0 rows');
    return rows;
  },
};

export default board;
