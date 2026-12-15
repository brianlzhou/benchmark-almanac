// The official leaderboard distinguishes raw values, standardized z-scores and
// weighted z-scores. Only the last file contains the overall score.
import type { BoardStat, Leaderboard } from './types.ts';
import { fetchJson, slug } from '../lib/util.ts';
import { guardW4Snapshot, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/CompileError/WebCoderBench';
const source = url + '/raw/main/src/';
const feed = source + 'weighted_z_score.json';
type Entry = { Model: string; ID: number } & Record<string, Record<string, number>>;

const board: Leaderboard = {
  benchmark: 'webcoderbench', url, feed,
  terms: 'The authors publish all three score files in the public Apache-2.0 WebCoderBench Space.',
  headline: 'The board combines 24 standardized metrics using weights derived from human preferences. Higher scores are better.',
  async fetch() {
    const weighted = await fetchJson<Entry[]>(feed);
    const standard = await fetchJson<Entry[]>(source + 'unweighted_z_score.json');
    const raw = await fetchJson<Entry[]>(source + 'raw_score.json');
    const byName = (rows: Entry[]) => new Map(rows.map((r) => [r.Model, r]));
    const z = byName(standard);
    const original = byName(raw);
    const stats: Record<string, BoardStat> = {};
    const rows = weighted.map((r) => {
      const model = guardW4Snapshot(r.Model);
      const score = r['Overall Score']?.['Overall Score'];
      const values = z.get(r.Model);
      const unscaled = original.get(r.Model);
      if (!values || !unscaled || !Number.isFinite(score)) throw new Error('WebCoderBench: missing score for ' + model);
      const metrics: Record<string, number> = {};
      let sum = 0;
      for (const [group, block] of Object.entries(r)) {
        if (group === 'Overall Score' || typeof block !== 'object') continue;
        for (const [name, weight] of Object.entries(block)) {
          const key = slug(name);
          const standard = values[group]?.[name];
          const raw = unscaled[group]?.[name];
          if (![weight, standard, raw].every(Number.isFinite) || key in metrics) throw new Error('WebCoderBench: invalid ' + name);
          metrics[key] = raw;
          metrics[key + '_z'] = standard;
          metrics[key + '_weighted'] = weight;
          stats[key] = { name, unit: 'score' };
          stats[key + '_z'] = { name: name + ' z-score', unit: 'score' };
          stats[key + '_weighted'] = { name: name + ' weighted contribution', unit: 'score', better: 'higher' };
          sum += weight;
        }
      }
      if (Object.keys(metrics).length !== 72 || Math.abs(score - sum) > 0.0002) throw new Error('WebCoderBench: aggregate changed');
      const setting = r.Model === 'DeepSeek-V3.1-Thinking' ? 'Thinking' : undefined;
      return { model, setting, score, metrics };
    });
    board.stats = stats;
    return verifyRows(rows, 14, 'WebCoderBench');
  },
};
export default board;
