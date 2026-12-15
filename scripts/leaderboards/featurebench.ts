import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

// The public page defaults to the newest version. Full and Lite v1.1 were
// empty when checked. Fast is a separate split, including in v1.0.
type Split = 'full' | 'lite';
const base = 'https://libercoders.github.io/FeatureBench/leaderboard/';
const spec = {
  full: { id: 'featurebench', label: 'Full', tasks: 200, minimum: 8, anchor: 45.53 },
  lite: { id: 'featurebench-lite', label: 'Lite', tasks: 30, minimum: 20, anchor: 67.18 },
};
const columns = ['agent', 'model', 'passed', 'resolved', 'harness_org', 'model_org', 'model_release', 'filter_1', 'filter_2'];
function text(v: unknown): v is string { return typeof v === 'string' && v.trim().length > 0; }
function percentage(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
}
export function parseFeatureBench(body: string, split: Split): LeaderboardRow[] {
  const data: unknown = JSON.parse(body);
  const { label, tasks, anchor, minimum } = spec[split];
  if (!Array.isArray(data) || data.length < minimum) throw Error('Incomplete FeatureBench ' + label);
  const seen = new Set<string>();
  const rows = data.map((value): LeaderboardRow => {
    if (typeof value !== 'object' || !value || Object.keys(value).length !== columns.length ||
        columns.some(k => !Object.hasOwn(value, k))) throw Error('Changed FeatureBench v1.0 fields');
    const { agent, model, passed, resolved, harness_org, model_org, model_release, filter_1, filter_2 } = value;
    if (!text(agent) || !text(model) || !text(harness_org) || !text(model_org) ||
        !text(model_release) || !/^\d{4}-\d\d-\d\d$/.test(model_release) ||
        !percentage(passed) || !percentage(resolved)) throw Error('Invalid FeatureBench row');
    if (!Array.isArray(filter_1) || !Array.isArray(filter_2) ||
        filter_1.filter(x => x === 'Open Weights' || x === 'Close Weights').length !== 1)
      throw Error('Invalid FeatureBench filters');
    const key = JSON.stringify([model, agent]);
    if (seen.has(key)) throw Error('Duplicate FeatureBench run');
    seen.add(key);
    // The release date describes the model. The board does not date its runs.
    return {
      model, harness: agent, setting: label + ' v1.0, ' + tasks + ' tasks',
      agentOrg: harness_org === '-' ? undefined : harness_org,
      open: filter_1.includes('Open Weights'),
      score: passed, metrics: { resolved },
    };
  });
  // Version 1.0 files contain no split field and list overlapping model/agent
  // pairs. Stop if this reference run changes until the split is checked.
  if (!rows.some(r => r.model === 'Claude Opus 4.5' && r.harness === 'OpenHands' && r.score === anchor))
    throw Error('Unrecognized FeatureBench ' + label + ' v1.0 split');
  return rows;
}
export function featureBench(split: Split): Leaderboard {
  const { id, label, tasks } = spec[split];
  const feed = base + 'data/' + split + '.json';
  return {
    benchmark: id,
    url: base + '?version=v1.0#' + split, feed,
    terms: 'LiberCoders publishes the v1.0 results on the public FeatureBench leaderboard.',
    harnesses: 'system',
    headline: 'The ' + label + ' v1.0 leaderboard ranks agents by the percentage of tests they pass across ' + tasks + ' tasks. It also reports the percentage of tasks they solve completely.',
    stats: { resolved: { name: 'Fully resolved tasks', unit: '%', better: 'higher' } },
    async fetch() { return parseFeatureBench(await fetchText(feed, {}, 1), split); },
  };
}
export default featureBench('full');
