import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://Accio-Lab.github.io/MM-CondChain#leaderboard';
const FEED = 'https://accio-lab.github.io/MM-CondChain/';

const board: Leaderboard = {
  benchmark: 'mm-condchain',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'GPT-5-0807': 'gpt-5',
    'GPT-4o-1120': 'gpt-4o-nov-2024',
  },
  parts: {
    nat_f1: { name: 'Natural Images F1', group: 'Domain' },
    chart_f1: { name: 'Charts F1', group: 'Domain' },
    gui_f1: { name: 'GUI Trajectories F1', group: 'Domain' },
  },
  stats: {
    nat_true: { name: 'Natural Images True Path', unit: '%', better: 'higher' },
    nat_false: { name: 'Natural Images False Path', unit: '%', better: 'higher' },
    chart_true: { name: 'Charts True Path', unit: '%', better: 'higher' },
    chart_false: { name: 'Charts False Path', unit: '%', better: 'higher' },
    gui_true: { name: 'GUI True Path', unit: '%', better: 'higher' },
    gui_false: { name: 'GUI False Path', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /Avg F1/i.test(c.text)));
    if (!table) throw new Error('MM-CondChain leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 13) continue;
      const rawName = cleanModelName(text(r[1].html.replace(/<span[^>]*class="model-org"[^>]*>[\s\S]*?<\/span>/gi, '')));
      const score = num(r[12]?.text);
      if (!rawName || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['nat_true', 3],
        ['nat_false', 4],
        ['nat_f1', 5],
        ['chart_true', 6],
        ['chart_false', 7],
        ['chart_f1', 8],
        ['gui_true', 9],
        ['gui_false', 10],
        ['gui_f1', 11],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      const typeText = r[2]?.text ?? '';
      const row: LeaderboardRow = {
        model: guardSnapshot(rawName),
        score,
        metrics,
      };
      if (/open/i.test(typeText)) row.open = true;
      else if (/proprietary|closed/i.test(typeText)) row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No MM-CondChain rows parsed');
    return rows;
  },
};

export default board;
