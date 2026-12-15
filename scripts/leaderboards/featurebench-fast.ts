import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

// The authors publish 100 Fast tasks, distinct from both Full and Lite.
// The 1.1 release corrects task descriptions while retaining the task IDs.
type Version = 'v1.0' | 'v1.1';
const base = 'https://libercoders.github.io/FeatureBench/leaderboard/';
const columns = ['agent', 'model', 'passed', 'resolved', 'harness_org', 'model_org', 'model_release', 'filter_1', 'filter_2'];
const present = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const percentage = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;

export function parseFast(body: string, version: Version): LeaderboardRow[] {
  const data: unknown = JSON.parse(body);
  if (!Array.isArray(data) || data.length < 8) throw Error('Incomplete FeatureBench Fast release');
  const fields = version === 'v1.0' ? columns : [...columns, 'effort'];
  const seen = new Set<string>();
  const rows = data.map((source): LeaderboardRow => {
    if (typeof source !== 'object' || !source || Object.keys(source).length !== fields.length ||
        fields.some(k => !Object.hasOwn(source, k))) throw Error('Wrong FeatureBench Fast version');
    const { agent, model, effort, passed, resolved, harness_org, model_org, model_release, filter_1, filter_2 } = source;
    if (!present(agent) || !present(model) || !present(harness_org) || !present(model_org) ||
        !present(model_release) || !/^\d{4}-\d\d-\d\d$/.test(model_release) ||
        (version === 'v1.1' && !present(effort)) || !percentage(passed) || !percentage(resolved))
      throw Error('Invalid FeatureBench Fast row');
    if (!Array.isArray(filter_1) || !Array.isArray(filter_2) ||
        filter_1.filter(x => x === 'Open Weights' || x === 'Close Weights').length !== 1)
      throw Error('Invalid FeatureBench Fast filters');
    const key = JSON.stringify([model, agent, effort]);
    if (seen.has(key)) throw Error('Duplicate FeatureBench Fast run');
    seen.add(key);
    const detail = effort && effort !== '-' ? ', ' + effort + ' effort' : '';
    return {
      model, harness: agent, setting: 'Fast ' + version + ', 100 tasks' + detail,
      agentOrg: harness_org === '-' ? undefined : harness_org,
      open: filter_1.includes('Open Weights'), score: passed, metrics: { resolved },
    };
  });
  // The v1.0 Full and Fast JSON files have the same model and agent pairs.
  // Check a reference score before accepting a file without its own split tag.
  const fast = version === 'v1.0'
    ? rows.some(r => r.model === 'Claude Opus 4.5' && r.harness === 'OpenHands' && r.score === 49.99)
    : rows.some(r => r.model === 'Claude Opus 5' && r.harness === 'Mini-SWE-Agent' && r.score === 67.2);
  if (!fast) throw Error('Recheck FeatureBench Fast ' + version + ' split');
  return rows;
}

export function fastBoard(version: Version): Leaderboard {
  const first = version === 'v1.0';
  const feed = base + (first ? 'data/fast.json' : 'data/v1.1/fast.json');
  return {
    benchmark: first ? 'featurebench-fast' : 'featurebench-fast-1-1',
    url: base + '?version=' + version + '#fast', feed, harnesses: 'system',
    terms: 'LiberCoders publishes the Fast ' + version + ' results on the public FeatureBench leaderboard.',
    headline: 'The Fast ' + version + ' ranking measures the percentage of tests passed across 100 tasks. It also reports the percentage of tasks solved completely.',
    stats: { resolved: { name: 'Fully resolved tasks', unit: '%', better: 'higher' } },
    async fetch() { return parseFast(await fetchText(feed, {}, 1), version); },
  };
}
export default fastBoard('v1.0');
