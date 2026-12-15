// The Space's FINAL tab reads leaderboard_cld_results.csv. The much larger current_leaderboard.csv
// only contains validation results. Use the nine test endpoint files with the same report and user.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/openadmet/OpenADMET-ExpansionRx-Challenge';
const source = (name: string) => url + '/raw/main/all_leaderboards/leaderboard_' + name + '_results.csv';
const endpoints = [
  'LogD', 'KSOL', 'MLM CLint', 'HLM CLint', 'Caco-2 Permeability Efflux',
  'Caco-2 Permeability Papp A>B', 'MPPB', 'MBPB', 'MGMB',
];
const measures = [
  ['MAE', 'mae', 'Mean absolute error', 'lower'],
  ['RAE', 'rae', 'Relative absolute error', 'lower'],
  ['R2', 'r2', 'R²', 'higher'],
  ['Spearman R', 'rho', 'Spearman correlation', 'higher'],
  ["Kendall's Tau", 'tau', 'Kendall correlation', 'higher'],
] as const;

const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  finalRank: { name: 'Final rank', unit: 'count', better: 'lower' },
};
for (const [, key, name, better] of measures) {
  if (key !== 'rae') stats[key] = { name, unit: 'score', better };
  const label = key === 'rae' ? 'Macro-average relative absolute error' : name;
  stats[key + 'Sd'] = { name: label + ' standard deviation', unit: 'score', note: 'The board estimates this uncertainty by bootstrapping.' };
  for (const endpoint of endpoints) {
    const metric = key + '_' + endpoint.replace(/[^A-Za-z0-9]+/g, '_');
    parts[metric] = { name: endpoint, group: name, better };
    stats[metric + 'Sd'] = { name: endpoint + ' ' + key.toUpperCase() + ' standard deviation', unit: 'score' };
  }
}

function read(r: Record<string, string>, prefix?: string) {
  const values: Record<string, number> = {};
  for (const [header, key, , better] of measures) {
    const pair = r[header + '_display']?.match(/^(-?\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)$/);
    if (!pair || (better === 'lower' && Number(pair[1]) < 0) ||
        (better === 'higher' && Number(pair[1]) > 1) || (['rho','tau'].includes(key) && Number(pair[1]) < -1)) {
      throw new Error('OpenADMET: invalid ' + header + ' for ' + r.user);
    }
    const k = prefix ? key + '_' + prefix.replace(/[^A-Za-z0-9]+/g, '_') : key;
    values[k] = Number(pair[1]);
    values[k + 'Sd'] = Number(pair[2]);
  }
  return values;
}

const board: Leaderboard = {
  benchmark: 'openadmet-expansionrx', url, feed: source('cld'), parts, stats,
  terms: 'OpenADMET publishes the final challenge tables in its Apache-2.0 Hugging Face Space. The files are open to crawlers.',
  headline: 'Macro-average relative absolute error over nine endpoints on the blinded test set. Entries name the submitting team.',
  async fetch() {
    const rows = new Map<string, LeaderboardRow>();
    const final = parseCsv(await fetchText(source('cld')));
    for (const r of final) {
      const team = r.user.trim();
      const link = r['model details'];
      const finalRank = Number(r['final rank']);
      if (!team || rows.has(team) || !/^https?:\/\/\S+$/.test(link) || !Number.isInteger(finalRank) || finalRank < 1) {
        throw new Error('OpenADMET: invalid final submission for ' + team);
      }
      const { rae, ...metrics } = read(r);
      rows.set(team, { model: team + ' (OpenADMET submission)', submitter: team, score: rae, link, metrics: { ...metrics, finalRank } });
    }
    for (const endpoint of endpoints) {
      const table = parseCsv(await fetchText(source(endpoint.replaceAll(' ', '_').replace('>', ''))));
      const seen = new Set<string>();
      for (const r of table) {
        const team = r.user.trim();
        const row = rows.get(team);
        if (!row?.metrics || seen.has(team) || row.link !== r['model details']) throw new Error('OpenADMET: inconsistent ' + endpoint + ' entry');
        seen.add(team);
        Object.assign(row.metrics, read(r, endpoint));
      }
      if (seen.size !== rows.size) throw new Error('OpenADMET: missing ' + endpoint + ' entries');
    }
    return verifyRows([...rows.values()], 103, 'OpenADMET');
  },
};
export default board;
