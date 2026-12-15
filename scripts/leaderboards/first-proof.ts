// The organizers declined to grade community submissions for Batch 1 (First Proof solutions
// and comments, page 2). This is the Aletheia team's own expert review. Table 1 gives the
// best of two attempts per problem. Tables 2 and 3 are component and preliminary decisions.
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://math.berkeley.edu/~fengt/FirstProof.pdf';
const report = 'https://arxiv.org/abs/2602.21201v3';
const problems = [2, 5, 7, 8, 9, 10];
const stats: Record<string, BoardStat> = {};
for (const id of problems) {
  stats['p' + id + 'Yes'] = { name: 'Problem ' + id + ' experts voting correct', unit: 'count' };
  stats['p' + id + 'Total'] = { name: 'Problem ' + id + ' experts consulted', unit: 'count' };
}

export function aletheiaRows(text: string): LeaderboardRow[] {
  const heading = '(correct/total)';
  const start = text.indexOf(heading);
  const stop = text.indexOf('Table 1 | Summary of Aletheia', start);
  if (
    start < 0 ||
    stop < start ||
    !text.includes('Aletheia tackles FirstProof autonomously') ||
    !text.includes('best-of-2 run per problem') ||
    !/solved 6 problems \(2, 5, 7, 8, 9, 10\) out of 10/.test(text.replace(/\s+/g, ' '))
  )
    throw Error('Unexpected FirstProof report or result');
  const lines = text
    .slice(start + heading.length, stop)
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length !== 10) throw Error('Incomplete FirstProof table');
  const metrics: Record<string, number> = {};
  let score = 0;
  for (const [i, line] of lines.entries()) {
    const id = i + 1;
    const m = line.match(/^P(\d+)\s+(No Output|Correct\??)(?:\s+(\d+)\/(\d+))?$/);
    if (!m || Number(m[1]) !== id) throw Error('Unexpected FirstProof row ' + id);
    const hasResult = problems.includes(id);
    if (!hasResult) {
      if (m[2] !== 'No Output' || m[3]) throw Error('Unexpected FirstProof submission');
      metrics['p' + id] = 0;
      continue;
    }
    const yes = Number(m[3]),
      total = Number(m[4]);
    if (
      m[2] !== (id === 8 ? 'Correct?' : 'Correct') ||
      !Number.isSafeInteger(total) ||
      !Number.isSafeInteger(yes) ||
      yes <= total / 2 ||
      yes > total ||
      (id === 8 ? yes !== 5 || total !== 7 : yes !== total)
    )
      throw Error('Unexpected FirstProof votes ' + id);
    metrics['p' + id + 'Yes'] = yes;
    metrics['p' + id + 'Total'] = total;
    metrics['p' + id] = 1;
    score++;
  }
  // The two snapshots share an agent. Retain both so entryKind classifies the run as a blend.
  return [
    {
      model: 'Gemini 3 Deep Think',
      models: ['Gemini 3 Deep Think', 'Gemini (January 2026 base)'],
      harness: 'Aletheia',
      agentOrg: 'Google DeepMind',
      submitter: 'Google DeepMind',
      setting: 'Best of two per problem',
      // The team submitted the solutions on February 13. The report is dated March 15.
      date: '2026-02-13',
      score,
      metrics,
      link: feed + '#page=1',
    },
  ];
}
const board: Leaderboard = {
  benchmark: 'first-proof',
  host: 'Google DeepMind',
  url: report,
  feed,
  static: 'paper',
  harnesses: 'system',
  terms: 'The lead author hosts the public research report at UC Berkeley. We read the aggregate results in Table 1.',
  headline:
    'Google DeepMind reports how many problems Aletheia solved by expert majority. Five of seven experts accepted problem 8. First Proof did not grade this batch.',
  parts: Object.fromEntries(
    Array.from({ length: 10 }, (_, i) => [
      'p' + (i + 1),
      {
        name: 'Problem ' + (i + 1),
        group: 'Problems',
        note: problems.includes(i + 1)
          ? 'A majority of reviewers accepted the solution, allowing minor revisions.'
          : 'The system returned no solution.',
      },
    ]),
  ),
  stats,
  async fetch() {
    return aletheiaRows(await pdfText(feed));
  },
};
export default board;
