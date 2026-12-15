// TutorEval (Princeton NLP): science tutoring over long STEM textbook chapters across 800+ questions.
// Reads the live leaderboard Markdown table in princeton-nlp/LM-Science-Tutor on GitHub.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://github.com/princeton-nlp/LM-Science-Tutor#-leaderboard';
const FEED = 'https://raw.githubusercontent.com/princeton-nlp/LM-Science-Tutor/main/README.md';

const board: Leaderboard = {
  benchmark: 'tutoreval',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly by Princeton NLP in princeton-nlp/LM-Science-Tutor.',
  parts: {
    closedBook: { name: 'ClosedBook', group: 'Setting', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('TutorEval') && t[0]?.includes('ClosedBook'));
    if (!table) throw new Error('TutorEval leaderboard table missing');
    const head = table[0];
    const sCol = head.indexOf('TutorEval');
    const cbCol = head.indexOf('ClosedBook');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[0]?.trim();
      const score = num(r[sCol]);
      if (!rawModel || score === undefined) continue;
      const cb = cbCol >= 0 ? num(r[cbCol]) : undefined;
      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        metrics: cb !== undefined ? { closedBook: cb } : undefined,
      });
    }
    return checkedRows(rows, 10, 'TutorEval');
  },
};

export default board;
