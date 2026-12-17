// The authors micro-average over all 373 episodes. Only their All row can supply Evidence F1.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const splits = new Map([['All', 'all'], ['GUI-Only', 'gui'], ['Active', 'active'], ['Long-Term', 'longTerm']]);
const fields = ['Need Recall (%)', 'Need F1 (%)', 'Time Recall (%)', 'Time F1 (%)', 'Evidence Recall (%)', 'Evidence F1 (%)', 'Step'];
const suffix = ['NeedRecall', 'NeedF1', 'TimeRecall', 'TimeF1', 'EvidenceRecall', 'EvidenceF1', 'Step'];
const header = ['Model', 'Setting', ...fields].join(',');
const stats: Record<string, BoardStat> = {};
for (const [name, key] of splits) {
  for (const [i, field] of fields.entries()) {
    if (field === 'Evidence F1 (%)') continue;
    const label = (name === 'All' ? '' : name + ' ') + field.replace(' (%)', '');
    stats[key + suffix[i]] = field === 'Step'
      ? { name: label.replace('Step', 'Accepted queries per episode'), unit: 'count' }
      : { name: label, unit: '%', better: 'higher' };
  }
}

export function readProSeek(csv: string): LeaderboardRow[] {
  const body = csv.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\n$/, '');
  const [first, ...lines] = body.split('\n');
  if (first !== header || /["\r]/.test(body) || lines.some(line => line.split(',').length !== fields.length + 2)) {
    throw new Error('ProSeek-Bench CSV header or row layout changed');
  }
  const scores = new Map<string, Map<string, number[]>>();
  for (const row of parseCsv(body)) {
    const name = row.Model;
    const key = splits.get(row.Setting);
    if (!name || name !== name.trim() || !key) throw new Error('Unknown ProSeek-Bench model or setting');
    const group = scores.get(name) ?? new Map<string, number[]>();
    if (group.has(key)) throw new Error('Repeated ProSeek-Bench model and setting');
    const values = fields.map(field => {
      const cell = row[field];
      const value = Number(cell);
      if (!/^\d+(?:\.\d+)?$/.test(cell) || !Number.isFinite(value) || (field !== 'Step' && value > 100)) {
        throw new Error('Invalid ProSeek-Bench value for ' + field);
      }
      return value;
    });
    // Each stricter criterion keeps a subset of the matches under the previous criterion.
    if (values[0] < values[2] || values[2] < values[4] || values[1] < values[3] || values[3] < values[5]) {
      throw new Error('ProSeek-Bench nested criteria out of order');
    }
    group.set(key, values);
    scores.set(name, group);
  }
  if (scores.size < 13) throw new Error('Incomplete ProSeek-Bench release');
  return [...scores].map(([model, rows]) => {
    if (rows.size !== splits.size) throw new Error('Incomplete ProSeek-Bench settings for ' + model);
    const metrics: Record<string, number> = {};
    for (const key of splits.values()) {
      const values = rows.get(key)!;
      values.forEach((value, i) => {
        if (key !== 'all' || i !== 5) metrics[key + suffix[i]] = value;
      });
    }
    return { model, score: rows.get('all')![5], metrics };
  });
}

const board: Leaderboard = {
  benchmark: 'proseek-bench',
  url: 'https://github.com/DarlingYin/Proseek-Bench#main-results',
  feed: 'https://raw.githubusercontent.com/DarlingYin/Proseek-Bench/main/assets/main-results.csv',
  terms: 'The authors publish these aggregate results in their public repository. The paper reports the same scores in Tables 3 and C1 under CC BY 4.0.',
  headline: 'The authors micro-average Evidence F1 over 373 episodes. A proposal must match a need, arrive on time and use evidence the agent acquired.',
  parts: {
    guiEvidenceF1: { name: 'GUI-Only', group: 'Capability class', note: 'Evidence F1 over 122 episodes.' },
    activeEvidenceF1: { name: 'Active', group: 'Capability class', note: 'Evidence F1 over 183 episodes.' },
    longTermEvidenceF1: { name: 'Long-Term', group: 'Capability class', note: 'Evidence F1 over 68 episodes.' },
  },
  stats,
  async fetch() {
    return readProSeek(await fetchText(board.feed));
  },
};
export default board;
