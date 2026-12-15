// Harbor Hub publishes the two attempt totals in each task's release notes.
// Pin the dataset revision and every task revision. A changed result needs another review.
import type { Leaderboard } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const origin = 'https://hub.harborframework.com';
const owner = '/orgs/abhishek203';
const feed = origin + owner + '/datasets/task-aw/1/tasks';
const attempts = [
  [1, 2, 5, 3],
  [2, 1, 10, 12],
  [3, 1, 9, 9],
  [4, 1, 7, 7],
  [8, 1, 14, 8],
] as const;

const taskPath = (id: number, revision: number) => owner + '/tasks/task-a-' + id + '/' + revision;
function requirePage(html: string, path: string, revision: number) {
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => text(m[1]));
  if (!headings.includes('abhishek203 / ' + path) || !text(html).includes('Revision ' + revision)) {
    throw new Error('Unexpected Task AW release page');
  }
}
const board: Leaderboard = {
  benchmark: 'task-aw-it-support',
  url: feed,
  feed,
  static: 'paper',
  host: 'Harbor Hub',
  terms:
    'Harbor Hub publishes the Task AW release and the agent’s two total scores on each of its five task pages.',
  headline:
    'We average the two scores on each task, then average all five task means. Each attempt scores up to 20 points.',
  aliases: { 'gpt-5.6-sol': 'gpt-5-6-sol' },
  harnesses: 'system',
  parts: Object.fromEntries(
    attempts.map(([id, rev]) => [
      'a' + id,
      { name: 'A-' + id + ' (revision ' + rev + ')', unit: 'score', better: 'higher' as const },
    ]),
  ),
  stats: Object.fromEntries(
    attempts.flatMap(([id]) =>
      [1, 2].map((attempt) => [
        'a' + id + 'try' + attempt,
        { name: 'A-' + id + ' · Attempt ' + attempt, unit: 'score', better: 'higher' as const },
      ]),
    ),
  ),
  async fetch() {
    const release = await fetchText(feed);
    requirePage(release, 'task-aw', 1);
    const links = [...release.matchAll(/<a\b[^>]*\bhref="(\/orgs\/abhishek203\/tasks\/[^"]+)"/g)].map((m) => m[1]);
    if (
      !text(release).includes('5 tasks') ||
      !text(release).includes('1.0.0') ||
      links.length !== attempts.length ||
      !attempts.every(([n, r]) => links.includes(taskPath(n, r)))
    ) {
      throw new Error('Task AW dataset membership changed');
    }
    const metrics: Record<string, number> = {};
    let sum = 0;
    for (const [id, revision, first, second] of attempts) {
      const html = await fetchText(origin + taskPath(id, revision) + '/readme');
      requirePage(html, 'task-a-' + id, revision);
      const labels = [...html.matchAll(/<(h3|strong)\b[^>]*>([\s\S]*?)<\/\1>/gi)]
        .map((m) => text(m[2]))
        .filter((t) => /^(?:Agent mistakes\b|Attempt \d)/i.test(t));
      if (
        labels.length !== 3 ||
        labels[0] !== 'Agent mistakes (gpt-5.6-sol)' ||
        labels[1] !== 'Attempt 1 (' + first + '/20)' ||
        labels[2] !== 'Attempt 2 (' + second + '/20)'
      ) {
        throw new Error('Recheck both Task AW scores on A-' + id);
      }
      metrics['a' + id + 'try1'] = first;
      metrics['a' + id + 'try2'] = second;
      metrics['a' + id] = (first + second) / 2;
      sum += metrics['a' + id];
    }
    return [
      {
        model: 'gpt-5.6-sol',
        harness: 'Task AW agent (harness unspecified)',
        setting: 'Release 1.0.0, two attempts per task',
        trials: 2,
        score: sum / attempts.length,
        metrics,
        link: feed,
      },
    ];
  },
};
export default board;
