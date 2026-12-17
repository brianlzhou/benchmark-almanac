// The HTML has the final results. The embedded demo data still lists pending runs.
// The authors also evaluated the two training variants on the same 500 tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const page = 'https://lab.einsia.ai/robo-universe/';
const single = 'Single-arm · Franka';
const dual = 'Dual-arm · AgileX';
// Section 3.1 gives the denominators. Use them to check the printed overall,
// never to fill in a missing score or to average the eight percentages.
const families = [
  ['placement', 'Pick & Place', 45], ['assembly', 'Assembly & Articulation', 68],
  ['material', 'Deformable & Material', 68], ['composite', 'Composite', 19],
  ['handover', 'Co-Transport & Handover', 93], ['stabilization', 'Co-Assembly & Stabilization', 99],
  ['transfer', 'Co-Deformable & Transfer', 78], ['coordination', 'Staged Coordination', 30],
] as const;
const roster = [
  'GPT-6.2 Astra', 'Claude Opus 5.5', 'GPT-6 Astra', 'GPT-6.1 Sol', 'GPT-6 Luna', 'Qwen4-Max',
  'Doubao-Seed-Evolving-1105', 'DeepSeek-V4.1-Flash-1017', 'Tencent-Hy4', 'Kimi-K3.1-Pro', 'GLM-5.3-Flash',
];

// Table 3 and section 4.2 of https://lab.einsia.ai/robouniverse/paper.pdf (page 10).
// Attach these fixed family results only while every public summary value still matches.
const training = [
  { model: 'Qwen3.6-35B-A3B', label: 'Qwen3.6-35B-A3B', setting: 'Base model',
    summary: [0.8, 2, 0], scores: [0, 4.4, 1.5, 0, 0, 0, 0, 0] },
  { model: 'RoboUniverse-35B-A3B', label: 'RoboUniverse-35B-A3B Ours', setting: 'Language-backbone SFT',
    summary: [21.2, 40.5, 8.3], scores: [62.2, 42.6, 29.4, 21.1, 12.9, 5.1, 6.4, 10] },
];

function check(condition: unknown, field: string): asserts condition {
  if (!condition) throw new Error('RoboUniverse-Verified changed ' + field);
}
function percentage(s: string) {
  check(/^\d+(?:\.\d+)?$/.test(s) && Number(s) <= 100, 'success rate');
  return Number(s);
}
function metrics(scores: number[], overall: number) {
  check(scores.length === families.length, 'family count');
  let solved = 0;
  const values = families.map(([key, , n], i) => {
    const count = Math.round(scores[i] * n / 100);
    check(Math.abs(count * 100 / n - scores[i]) <= 0.050001, 'family denominator');
    solved += count;
    return [key, scores[i]] as const;
  });
  check(solved * 100 / 500 === overall, 'overall success rate');
  return Object.fromEntries(values);
}

export function readRoboUniverse(html: string): LeaderboardRow[] {
  check(html.includes('RoboUniverse-Verified') && html.includes('Final 500 held-out tasks.'), 'test split');
  const parsed = tables(html).map(t => t.map(r => r.map(c => c.text.replace(/ ↗$/, ''))));
  const find = (header: string[]) => {
    const matches = parsed.filter(t => JSON.stringify(t[0]) === JSON.stringify(header));
    check(matches.length === 1, 'table header');
    return matches[0].slice(1);
  };
  const columns = ['Model', 'Harness', 'Effort'];
  const results = find([...columns, 'Single-arm', 'Dual-arm', 'Overall']);
  const franka = find([...columns, 'Single-arm']);
  const agile = find([...columns, 'Dual-arm']);
  const expected = families.map(f => f[1]);
  check(JSON.stringify(results[0]) === JSON.stringify(expected) &&
    JSON.stringify(franka[0]) === JSON.stringify(expected.slice(0, 4)) &&
    JSON.stringify(agile[0]) === JSON.stringify(expected.slice(4)), 'family headings');
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  const names = new Set<string>();
  const groups = new Set<string>();
  check(results.length === franka.length && results.length === agile.length, 'table lengths');
  for (let i = 1; i < results.length; i++) {
    const r = results[i];
    if (r.length === 1) {
      check(['Closed-source', 'Open-source'].includes(r[0]) && !groups.has(r[0]) &&
        franka[i].length === 1 && agile[i].length === 1 && franka[i][0] === r[0] && agile[i][0] === r[0], 'model groups');
      groups.add(r[0]);
      continue;
    }
    const [model, harness, setting] = r;
    check(r.length === 12 && model && harness && setting, 'run identity');
    const identity = JSON.stringify(r.slice(0, 3));
    check(!seen.has(identity) && !training.some(t => t.model === model), 'duplicate run');
    seen.add(identity);
    names.add(model);
    check(JSON.stringify(franka[i]) === JSON.stringify(r.slice(0, 7)) &&
      JSON.stringify(agile[i]) === JSON.stringify([...r.slice(0, 3), ...r.slice(7, 11)]), 'arm views');
    const score = percentage(r[11]);
    rows.push({ model, harness, setting, score, metrics: metrics(r.slice(3, 11).map(percentage), score) });
  }
  check(groups.size === 2 && roster.every(model => names.has(model)), 'model roster');

  const comparison = find(['Model', 'Overall Final 500 · success rate (%)', 'Training',
    'Single-arm Franka · success rate (%)', 'Dual-arm AgileX · success rate (%)']);
  check(comparison.length === training.length, 'training comparison');
  for (const { model, label, setting, summary, scores } of training) {
    const r = comparison.find(v => v[0] === label);
    check(r?.length === 5 && r[2] === setting, 'training identities');
    const values = [r[1], r[3], r[4]].map(percentage);
    check(values.every((v, i) => v === summary[i]), 'training results');
    const [score, frankaRate, agileRate] = values;
    rows.push({ model, harness: 'Claude Code', setting, score,
      metrics: { ...metrics(scores, score), franka: frankaRate, agile: agileRate } });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'robouniverse-verified',
  url: page + '#results',
  feed: page + ' (Final 500 family tables and training comparison)',
  terms: 'Einsia publishes the aggregate tables on the project page. The site allows this path in robots.txt.',
  harnesses: 'system',
  parts: {
    ...Object.fromEntries(families.map(([key, name], i) => [key, { name, group: i < 4 ? single : dual }])),
    franka: { name: single, group: 'Training comparison' },
    agile: { name: dual, group: 'Training comparison' },
  },
  async fetch() {
    return readRoboUniverse(await fetchText(page));
  },
};
export default board;
