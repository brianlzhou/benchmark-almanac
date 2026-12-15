// DCASE 2022 Task 1. Match the ten results tables by submission code, since
// the short names repeat and DCASE orders the tables independently.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://dcase.community/challenge2022/task-low-complexity-acoustic-scene-classification-results';
const scenes = ['airport', 'bus', 'metro', 'metro_station', 'park', 'public_square', 'shopping_mall', 'street_pedestrian', 'street_traffic', 'tram'];
const devices = ['d','s7','s8','s9','s10','a','b','c','s1','s2','s3'];
const slices: [string, string, string][] = [
  ['*_eval_source_unseen','Unseen devices','Generalization'], ['*_eval_source_seen','Seen devices','Generalization'],
  ['*_eval_city_unseen','Unseen cities','Generalization'], ['*_eval_city_seen','Seen cities','Generalization'],
  ...scenes.map((s): [string,string,string] => ['class_*_eval_' + s, s[0].toUpperCase() + s.slice(1).replaceAll('_', ' '), 'Scene']),
  ...devices.map((s): [string,string,string] => ['device_*_eval_' + s, s.toUpperCase(), 'Device']),
];
const parts: Record<string, BoardPart> = {};
for (const [key,name,group] of slices) {
  parts[key.replace('*','logloss')] = { name, group: group + ' log loss', unit: 'score', better: 'lower' };
  parts[key.replace('*','accuracy')] = { name: name + ' accuracy', group: group + ' accuracy', unit: '%', better: 'higher' };
}
const numeric = (s: string) => {
  if (!/^\d+(?:\.\d+)?$/.test(s)) throw new Error('Missing DCASE measurement');
  return Number(s);
};
function interval(s: string) {
  const m = s.match(/^([\d.]+) \(([\d.]+) - ([\d.]+)\)$/);
  if (!m) throw new Error('Missing DCASE 95% interval');
  const [value, low, high] = m.slice(1).map(numeric);
  if (low > value || high < value) throw new Error('Invalid DCASE 95% interval');
  return { value, low, high };
}
const board: Leaderboard = {
  benchmark: 'tau-urban-acoustic-scenes-2022-mobile', feed, url: feed, host: 'DCASE', static: 'paper',
  terms: 'DCASE publishes the Task 1 system rankings, evaluation breakdowns and system characteristics on its public results page.',
  headline: 'Official DCASE 2022 Task 1 evaluation log loss across ten scene classes. The organizers also report accuracy and an unranked CNN baseline.',
  parts,
  stats: {
    accuracy: { name: 'Evaluation accuracy', unit: '%', better: 'higher' },
    accLow: { name: 'Accuracy 95% lower bound', unit: '%' },
    accHigh: { name: 'Accuracy 95% upper bound', unit: '%' },
    rank: { name: 'Official system rank', unit: 'count', better: 'lower' },
    teamRank: { name: 'Official team rank', unit: 'count', better: 'lower', note: 'DCASE assigns team ranks only to each team’s best submission.' },
    devLoss: { name: 'Development log loss', unit: 'score', better: 'lower' },
    devAccuracy: { name: 'Development accuracy', unit: '%', better: 'higher' },
    macs: { name: 'Multiply–accumulate operations', unit: 'count', better: 'lower' },
    memory: { name: 'Memory use', note: 'The competition table does not label the unit.' },
    parameters: { name: 'Parameters', unit: 'count' },
    nonzero: { name: 'Nonzero parameters', unit: 'count' },
    sparsity: { name: 'Sparsity', unit: 'score', note: 'Fraction reported by DCASE.' },
    subsystems: { name: 'Ensemble subsystems', unit: 'count' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const grids = tables(html);
    const systems = new Map<string, Record<string,string>>();
    for (let i = 0; i < 10; i++) {
      const grid = grids[i];
      const start = grid?.findIndex(r => r[1]?.attrs['data-field'] === 'code') ?? -1;
      if (start < 0 || grid.length - start !== (i === 1 ? 21 : 50)) throw new Error('Changed DCASE system table ' + i);
      const names = grid[start].map(c => c.attrs['data-field']);
      const seen = new Set<string>();
      for (const cells of grid.slice(start + 1)) {
        const code = cells[1].text;
        if (!code || seen.has(code) || cells.length !== names.length || (i && !systems.has(code))) {
          throw new Error('Unmatched DCASE submission ' + code);
        }
        if (i === 1 && (!cells[names.indexOf('rank_team')]?.text) !== (code === 'DCASE2022 baseline')) {
          throw new Error('Missing DCASE team rank for ' + code);
        }
        seen.add(code);
        const row = systems.get(code) ?? {};
        names.forEach((k,j) => {
          if (!k) return;
          if (Object.hasOwn(row,k) && row[k] !== cells[j].text) throw new Error('Conflicting ' + k + ' for ' + code);
          row[k] = cells[j].text;
        });
        systems.set(code,row);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [code,r] of systems) {
      const loss = interval(r.logloss_eval_confidence);
      const a = interval(r.accuracy_eval_confidence);
      if (loss.value !== numeric(r.logloss_eval) || a.value !== numeric(r.accuracy_eval) ||
          (!r.rank_entry) !== (code === 'DCASE2022 baseline')) throw new Error('Inconsistent DCASE evaluation for ' + code);
      const metrics: Record<string,number> = {
        accuracy: a.value, accLow: a.low, accHigh: a.high,
        devAccuracy: numeric(r.accuracy_dev), macs: numeric(r.system_complexity_macs),
        parameters: numeric(r.system_complexity_total), nonzero: numeric(r.system_complexity_total_non_zero),
        sparsity: numeric(r.system_complexity_sparsity),
      };
      if (r.logloss_dev) metrics.devLoss = numeric(r.logloss_dev);
      if (r.rank_entry) metrics.rank = numeric(r.rank_entry);
      if (r.rank_team) metrics.teamRank = numeric(r.rank_team);
      if (r.system_complexity_memory_use) metrics.memory = numeric(r.system_complexity_memory_use);
      if (r.system_ensemble_method_subsystem_count) metrics.subsystems = numeric(r.system_ensemble_method_subsystem_count);
      for (const k of Object.keys(parts)) metrics[k] = numeric(r[k]);
      const setting = [r.name, r.system_classifier, r.system_framework, r.system_sampling_rate, r.system_features,
        r.system_embeddings, r.system_data_augmentation, r.system_external_data_usage, r.external_data_sources,
        r.system_decision_making, r.system_complexity_management, r.system_pipeline].filter(Boolean).join(' / ');
      rows.push({ model: code, setting, score: loss.value, low: loss.low, high: loss.high, metrics,
        link: r.bibtex_key && html.includes('id="' + r.bibtex_key + '"') ? feed + '#' + r.bibtex_key : undefined });
    }
    if (rows.length !== 49 || new Set(rows.map(r => r.metrics!.rank)).size !== 49) throw new Error('DCASE ranking changed');
    const teams = rows.flatMap(r => r.metrics!.teamRank === undefined ? [] : [r.metrics!.teamRank]);
    if (teams.length !== 19 || new Set(teams).size !== 19 || Math.min(...teams) !== 1 || Math.max(...teams) !== 19) {
      throw new Error('DCASE team ranking changed');
    }
    return rows;
  },
};
export default board;
