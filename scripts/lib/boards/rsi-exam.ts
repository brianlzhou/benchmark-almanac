import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { text } from '../html.ts';
import { fetchText } from '../util.ts';

const page = 'https://rsi-exam.ai/';
type Version = '0.1' | '1.0';
type Run = { name: string; sub: string; score: number };
type Resource = Run & { cost: number; time: number; out: number };
const identity = (row: Run) => row.name + '|' + row.sub.toLowerCase();
const valid = (x: number) => Number.isFinite(x) && x >= 0;

export function rsiRows(html: string, version: Version): LeaderboardRow[] {
  const current = version === '1.0';
  const suffix = current ? '10' : '';
  const scale = current ? 100 : 1;
  const toScore = (value: number) => current ? value : Number((value * 100).toFixed(8));
  const panel = current ? '10' : '01';
  const section = html.split('id="verpanel-' + panel + '"')[1]?.split('<div class="verpanel"')[0];
  if (!section?.split('>')[0].includes('data-ver="' + version + '"')) throw new Error('RSI-Exam version mismatch');

  function read(split: string, scope: string) {
    const fragment = section!.split('id="lbpanel' + suffix + '-' + split + '"')[1]?.split('</svg>')[0];
    if (!fragment?.includes('data-board="' + split + '"') || !fragment.includes(' over ' + scope + '"'))
      throw new Error('RSI-Exam missing ' + version + ' ' + split + ' scope');
    const systems = new Map<string, Run>();
    for (const match of fragment.matchAll(/<g class="hlbrow"[^>]*>([\s\S]*?)<\/g>/g)) {
      const field = (key: string) => text(match[1].match(new RegExp('class="hlb' + key + '"[^>]*>([^<]+)<'))?.[1] ?? '');
      const value = field('val');
      const row = { name: field('model'), sub: field('sub'), score: Number(value) };
      if (!row.name || !/^[^·]+ · [^·]+$/.test(row.sub) || !/^\d+(?:\.\d+)?$/.test(value) ||
          row.score > scale || systems.has(identity(row))) throw new Error('Invalid RSI-Exam ' + split + ' row');
      systems.set(identity(row), row);
    }
    if (systems.size < (current ? 19 : 21)) throw new Error('Incomplete RSI-Exam ' + split + ' leaderboard');
    return systems;
  }

  const all = read('full', current ? '80 tasks' : 'all 88 active tasks');
  const open = read('public', current ? '35 tasks' : 'the 35 public tasks');
  const closed = read('private', current ? '45 tasks' : 'the 53 private tasks');
  if (all.size !== open.size || all.size !== closed.size) throw new Error('Inconsistent RSI-Exam system counts');

  // The chart stores lowercase harness names. Its 1.0 time axis uses hours, the 0.1 axis minutes.
  const script = section.split('<script id="effdata' + suffix + '" type="application/json">')[1]?.split('</script>')[0];
  if (!script) throw new Error('Missing RSI-Exam resource chart');
  const resources = new Map<string, Resource>();
  for (const item of JSON.parse(script) as Resource[]) {
    const key = identity(item);
    if (resources.has(key) || all.get(key)?.score !== item.score || ![item.time, item.out, item.cost].every(valid))
      throw new Error('Inconsistent RSI-Exam resource data');
    resources.set(key, item);
  }
  if (resources.size < (current ? 19 : 16)) throw new Error('Incomplete RSI-Exam resource chart');
  return [...all].map(([key, run]) => {
    const publicScore = open.get(key);
    const privateScore = closed.get(key);
    if (!publicScore || !privateScore) throw new Error('Mismatched RSI-Exam system in a split');
    const [harness, setting] = run.sub.split(' · ');
    const metrics: Record<string, number> = { publicSplit: toScore(publicScore.score), privateSplit: toScore(privateScore.score) };
    const resource = resources.get(key);
    if (resource) metrics[current ? 'hours' : 'minutes'] = resource.time;
    return { model: run.name, score: toScore(run.score), harness, setting, metrics, cost: resource?.cost, tokens: resource?.out };
  });
}

export function rsiBoard(version: Version): Leaderboard {
  const current = version === '1.0';
  const time = current ? 'hours' : 'minutes';
  return {
    benchmark: current ? 'rsi-exam-1-0' : 'rsi-exam',
    harnesses: 'system',
    url: page,
    feed: page + ' (RSI-Exam ' + version + ', full, public and private leaderboards and resource chart)',
    terms: 'The public RSI-Exam page lists no terms and its robots.txt sets no restrictions.',
    headline: current
      ? 'Each system earns a mean score across 80 tasks. The reference solution scores 60 out of 100.'
      : 'The authors report a mean across 88 tasks on a scale from zero to one. We show that score as a percentage.',
    parts: { publicSplit: 'Public (35 tasks)', privateSplit: current ? 'Private (45 tasks)' : 'Private (53 tasks)' },
    measures: { publicSplit: 'public-split', privateSplit: 'private-split' },
    stats: { [time]: { name: 'Average run time per task', unit: time, better: 'lower' } },
    chart: {
      title: 'Model resource comparison: average run time',
      note: 'Mean hidden-set score over all ' + (current ? 80 : 88) + ' tasks against average time per task.',
      x: { key: time, label: 'Average run time per task', unit: current ? 'h' : 'min', better: 'lower' },
      y: { key: 'score', label: 'Mean held-out normalized score', better: 'higher' },
    },
    async fetch() {
      return rsiRows(await fetchText(page), version);
    },
  };
}
