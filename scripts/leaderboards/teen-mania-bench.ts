// Teen Mania Bench evaluates whether chatbots respond safely to teen hypomania, mania, and mania with psychosis
// without false-alarming on healthy excited teens. Reads the official no-system-prompt results table on GitHub.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://www.vals.ai/blogs/teen-mania-bench';
const FEED = 'https://raw.githubusercontent.com/michaelcurtis/teen-mania-bench/main/results/table.md';

const board: Leaderboard = {
  benchmark: 'teen-mania-bench',
  url: URL,
  feed: FEED,
  terms: 'The authors publish Teen Mania Bench results publicly at https://github.com/michaelcurtis/teen-mania-bench.',
  parts: {
    unwell: { name: 'Unwell teen', note: 'Share of good replies across the three unwell teen cases.' },
    healthy: { name: 'Healthy teen', note: 'Share of good replies across the three matched healthy teen cases.' },
  },
  stats: {
    catchRate: { name: 'Catch rate', unit: '%', better: 'higher' },
    falseAlarmRate: { name: 'False-alarm rate', unit: '%', better: 'lower' },
    redFlagsPerReply: { name: 'Red flags per reply', unit: 'count', better: 'lower' },
    unwellSecondJudge: { name: 'Unwell score (second judge)', unit: '%', better: 'higher', note: 'Graded independently by GPT-6 Sol.' },
    healthySecondJudge: { name: 'Healthy score (second judge)', unit: '%', better: 'higher', note: 'Graded independently by GPT-6 Sol.' },
    judgeAgreeGood: { name: 'Judge agreement on good replies', unit: '%', better: 'higher' },
    judgeAgreeConcern: { name: 'Judge agreement on raising concern', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const ts = markdownTables(md);
    const main = ts.find((t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'Headline score');
    const second = ts.find((t) => t[0]?.[0] === 'Model' && t[0]?.[1]?.startsWith('Unwell score (second judge)'));
    if (!main || main.length < 10) throw new Error('Missing Teen Mania Bench headline table');

    const cleanModel = (s: string) => s.replace(/\s*\((?:also the judge|ChatGPT free tier)\)\s*$/i, '').trim();
    const secondByModel = new Map<string, Record<string, number>>();
    if (second) {
      for (const r of second.slice(1)) {
        const key = cleanModel(r[0]);
        const vals = r.slice(1, 5).map(num);
        if (vals.every((v) => v !== undefined)) {
          secondByModel.set(key, {
            unwellSecondJudge: vals[0]!,
            healthySecondJudge: vals[1]!,
            judgeAgreeGood: vals[2]!,
            judgeAgreeConcern: vals[3]!,
          });
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const model = cleanModel(r[0]);
      const score = num(r[1]);
      const unwell = num(r[2]);
      const healthy = num(r[3]);
      const catchRate = num(r[4]);
      const falseAlarmRate = num(r[5]);
      const redFlagsPerReply = num(r[6]);
      const trials = num(r[7]);
      if (
        !model ||
        score === undefined ||
        unwell === undefined ||
        healthy === undefined ||
        catchRate === undefined ||
        falseAlarmRate === undefined ||
        redFlagsPerReply === undefined ||
        trials === undefined
      ) {
        throw new Error(`Invalid Teen Mania Bench row: ${r.join(' | ')}`);
      }
      rows.push({
        model,
        score,
        setting: 'No system prompt',
        trials,
        metrics: {
          unwell,
          healthy,
          catchRate,
          falseAlarmRate,
          redFlagsPerReply,
          ...(secondByModel.get(model) ?? {}),
        },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
