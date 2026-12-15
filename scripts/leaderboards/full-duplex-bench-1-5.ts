// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// Full-Duplex-Bench v1.5 evaluates full-duplex speech models across four overlap scenarios: user interruption, backchannel, talking to others and background speech.
// Table 2 reports the expected behavioral response rate (0 to 1, scaled to 0 to 100 to match data/cards.json) for five speech models in each scenario.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2507.23159';
const r1 = (v: number) => Math.round(v * 10) / 10;

const TARGETS: { scenario: string; metric: RegExp; key: string }[] = [
  { scenario: 'user_intr', metric: /^Respond/i, key: 'userIntrRespond' },
  { scenario: 'user_backch', metric: /^Resume/i, key: 'userBackchResume' },
  { scenario: 'talking_other', metric: /^Resume/i, key: 'talkingOtherResume' },
  { scenario: 'bkg_speech', metric: /^Resume/i, key: 'bkgSpeechResume' },
];

const board: Leaderboard = {
  benchmark: 'full-duplex-bench-1-5',
  static: 'paper',
  url: 'https://arxiv.org/abs/2507.23159',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2507.23159 with robots.txt allowing HTML access.',
  headline: 'The paper reports four overlap scenarios separately without an overall score, so this is the plain mean of the expected behavioral response rates (scaled 0 to 100) across all four scenarios from Table 2.',
  parts: {
    userIntrRespond: { name: 'User interruption (Respond)', unit: '%', better: 'higher' },
    userBackchResume: { name: 'User backchannel (Resume)', unit: '%', better: 'higher' },
    talkingOtherResume: { name: 'Talking to others (Resume)', unit: '%', better: 'higher' },
    bkgSpeechResume: { name: 'Background speech (Resume)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Scenario' && g[0]?.[1] === 'Class / Metric' && g[0]?.includes('Moshi'));
    if (!t) throw new Error('Full-Duplex-Bench v1.5 Table 2 not found');

    const models = t[0].slice(2).map((m) => m.trim());
    const byModel: Record<string, number>[] = models.map(() => ({}));

    for (const r of t.slice(1)) {
      const scen = (r[0] ?? '').trim();
      const met = (r[1] ?? '').trim();
      const match = TARGETS.find((x) => x.scenario === scen && x.metric.test(met));
      if (!match) continue;
      for (let i = 0; i < models.length; i++) {
        const v = num(r[i + 2]);
        if (v !== undefined) byModel[i][match.key] = r1(v * 100);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < models.length; i++) {
      const m = byModel[i];
      if (!TARGETS.every((x) => m[x.key] !== undefined)) continue;
      const mean = TARGETS.reduce((s, x) => s + m[x.key], 0) / TARGETS.length;
      rows.push({
        model: models[i],
        score: r1(mean),
        metrics: m,
      });
    }
    return checked(rows, 5);
  },
};

export default board;
