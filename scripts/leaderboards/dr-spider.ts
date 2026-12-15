// An entry in the authors' README is a pair of execution accuracies: before and after a perturbation.
// Their macro average covers all 17 test sets and is not a mean of the three family means.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://raw.githubusercontent.com/awslabs/diagnostic-robustness-text-to-sql/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'dr-spider', url: 'https://github.com/awslabs/diagnostic-robustness-text-to-sql#leaderboard', feed,
  terms: 'The authors publish the leaderboard in their public GitHub README, with no robots.txt restriction on the raw file.',
  headline: 'Execution accuracy after perturbation, averaged across all test sets.',
  parts: {
    db: { name: 'Database', group: 'After perturbation' },
    nlq: { name: 'Natural language question', group: 'After perturbation' },
    sql: { name: 'SQL', group: 'After perturbation' },
    dbPre: { name: 'Database', group: 'Before perturbation' },
    nlqPre: { name: 'Natural language question', group: 'Before perturbation' },
    sqlPre: { name: 'SQL', group: 'Before perturbation' },
  },
  stats: { before: { name: 'Accuracy before perturbation', unit: '%', better: 'higher' } },
  async fetch() {
    const section = (await fetchText(feed)).split('## Leaderboard')[1]?.split('## Citation')[0];
    if (!section?.includes('post-perturbation accuracy in terms of execution')) throw new Error('Dr.Spider: missing execution accuracy');
    const tables = markdownTables(section);
    if (tables.length !== 2) throw new Error('Dr.Spider: expected fine-tuning and in-context learning');
    const links = new Map([...section.matchAll(/\[([^\]]+)\]\((https:\/\/[^)]+)\)/g)].map((m) => [m[1], m[2]]));
    const rows: LeaderboardRow[] = [];
    for (const [index, [head, ...body]] of tables.entries()) {
      const labels = ['Model', 'DB perturbation', 'NLQ perturbation', 'SQL perturbation', 'all test sets'];
      if (head.length !== labels.length || !labels.every((s, i) => head[i].includes(s))) throw new Error('Dr.Spider: columns changed');
      for (const [name, ...values] of body) {
        const pairs = values.map((s) => {
          // The T5-3B average uses a decimal comma.
          const m = s.replace(',', '.').match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/);
          if (!m || +m[1] > 100 || +m[2] > 100) throw new Error('Dr.Spider: invalid accuracy pair ' + s);
          return [+m[1], +m[2]];
        });
        if (pairs.length !== 4) throw new Error('Dr.Spider: incomplete results for ' + name);
        const [[dbPre, db], [nlqPre, nlq], [sqlPre, sql], [before, score]] = pairs;
        rows.push({
          model: name === 'Codex' ? 'Codex (snapshot unspecified)' : name,
          setting: index === 0 ? 'Fine-tuned' : 'In-context learning', link: links.get(name),
          score, metrics: { before, dbPre, db, nlqPre, nlq, sqlPre, sql },
        });
      }
    }
    return verifyRows(rows, 8, 'Dr.Spider');
  },
};
export default board;
