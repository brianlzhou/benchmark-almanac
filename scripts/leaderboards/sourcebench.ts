import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { guardSnapshot } from '../lib/boards/np-ax6-tables.ts';

// Revision 2 changes the Google score, the two attribution columns and Table 5 totals.
// These seven reviewed tables belong to the original paper.
const FEED = 'https://arxiv.org/html/2602.16942v1';
const pins: Record<string, string> = {
  'S3.T1': 'd8995818a147645fea81', 'S3.T2': '7391bda0c47954425f40',
  'S4.T4': '140cb25b5aecc4d23860', 'S4.T5': '8354f074b85f1097a509',
  'S4.T6': '492cdaeb26f288feb461', 'S5.T7': '9f597facbbb8be8b9f88',
  'S5.T8': '14f862c90a92e7564821',
};
// Table 4 puts ownership before author, reversing the order of Table 2.
const criteria = [
  ['relevance', 'Content relevance and problem resolution'], ['accuracy', 'Factual accuracy and verifiability'],
  ['neutrality', 'Neutrality and objectivity'], ['freshness', 'Freshness and maintenance'],
  ['ownership', 'Ownership accountability'], ['author', 'Author accountability and expertise'],
  ['domain', 'Domain authority and institutional reputation'], ['layout', 'Layout clarity and integrity'],
];
const categories = ['Argument', 'Reasoning', 'Factual', 'Social', 'Shopping'];
const stats: Record<string, BoardStat> = {
  avgScore: { name: 'Unweighted mean', unit: 'score', better: 'higher', note: 'Table 4 gives the mean on the 1–5 rubric scale.' },
  rank: { name: 'Published rank', unit: 'count', better: 'lower' },
  publishedWeighted: { name: 'Table 4 weighted score', unit: '%', better: 'higher', note: 'Full precision as printed in Table 4.' },
  categoryOverall: { name: 'Table 5 overall', unit: '%', better: 'higher', note: 'The authors give a separate total beside the five request categories.' },
  answerEM: { name: 'HotpotQA exact match', unit: '%', better: 'higher', note: 'Table 6 measures the answers to the reasoning queries.' },
  perspectiveDiversity: { name: 'DebateQA perspective diversity', unit: 'score', better: 'lower', note: 'Table 7 measures answers to the argument queries.' },
  disputeAwareness: { name: 'DebateQA dispute awareness', unit: 'score', better: 'higher', note: 'Table 7 measures answers to the argument queries.' },
  googleOverlap: { name: 'Sources also in Google results', unit: '%', note: 'Table 8 checks the first five pages of each Google search.' },
};
for (const [key, name] of criteria) stats[key] = { name, unit: 'score', better: 'higher', note: 'Table 4 uses the 1–5 scale in Table 2.' };
export default {
  benchmark: 'sourcebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2602.16942v1',
  feed: FEED,
  terms: 'The SourceBench authors publish the rubric, query mix and results in Tables 1, 2 and 4–8 of arXiv:2602.16942v1.',
  headline: 'Table 4 reports source quality on a 100-point scale across eight criteria. It weights relevance, accuracy and neutrality 1.5 times as heavily as the other criteria. The almanac shows the headline to two decimals. The category table gives slightly different overall scores for ten systems.',
  parts: Object.fromEntries(categories.map(name => [name.toLowerCase(), {
    name, group: 'Request category', unit: '%', better: 'higher' as const, note: 'Table 5 covers 20 queries in this category.',
  }])),
  stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = publishedTables(await paperHtml(FEED));
    const data = new Map(Object.entries(pins).map(([id, hash]) => {
      const matches = tables.filter(t => t.anchor === id);
      if (matches.length !== 1 || matches[0].figureDigest !== hash) throw new Error('SourceBench source changed at ' + id);
      return [id, matches[0].rows] as const;
    }));
    const byName = (id: string, name: string) => data.get(id)!.find(r => r[0] === name);
    const overlap = data.get('S5.T8')!;
    const main = data.get('S4.T4')!;
    if (main[0].slice(1, 9).join() !== 'CR,FA,NE,FR,OA,AA,DA,LC' || data.get('S3.T1')!.slice(1, 6).some(r => r[2] !== '20')) {
      throw new Error('SourceBench rubric or query mix changed');
    }
    return main.slice(1).map(row => {
      const [name] = row;
      const raw = Number(row[10]);
      const metrics: Record<string, number> = {
        publishedWeighted: raw, rank: Number(row[11]), avgScore: Number(row[9]),
      };
      criteria.forEach(([key], i) => { metrics[key] = Number(row[i + 1]); });
      const requests = byName('S4.T5', name)!;
      categories.forEach((c, i) => { metrics[c.toLowerCase()] = Number(requests[i + 1]); });
      metrics.categoryOverall = Number(requests[6]);
      const answer = byName('S4.T6', name);
      const debate = byName('S5.T7', name);
      for (const other of [answer, debate]) {
        if (other && (other.slice(-9, -1).join() !== row.slice(1, 9).join() || other.at(-1) !== row[10])) {
          throw new Error('SourceBench diagnostic alignment changed');
        }
      }
      if (answer) metrics.answerEM = parseFloat(answer[1]);
      if (debate) {
        metrics.perspectiveDiversity = Number(debate[1]);
        metrics.disputeAwareness = Number(debate[2]);
      }
      if (name !== 'Google-Search') {
        // Table 8 abbreviates the names. All eleven exact weights identify
        // unique rows in Table 4. Both lists are pinned above.
        const index = overlap[2].indexOf(row[10]);
        if (index < 1 || index !== overlap[2].lastIndexOf(row[10])) throw new Error('SourceBench Google comparison changed');
        metrics.googleOverlap = Number(overlap[1][index]);
      }
      return { model: guardSnapshot(name), score: Math.round(raw * 100) / 100, metrics };
    });
  },
} satisfies Leaderboard;
