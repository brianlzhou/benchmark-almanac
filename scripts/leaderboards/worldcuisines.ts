// WorldCuisines defines one average per protocol in its Space's utils.py.
// The 60k MCQ protocol is the full multiple-choice test. Keep all other
// protocols beside it and never use a second protocol to improve a score.
import type { BoardStat, Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { guardW4Snapshot, stripMarkup, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://huggingface.co/spaces/worldcuisines/worldcuisines';
const file = (k: string) => url + '/raw/main/worldcuisines_leaderboard_submission/results_' + k + '.csv';
const parts: Record<string, string> = {
  plain: 'Dish Name (No Context)', context: 'Dish Name (Contextualized)',
  adversarial: 'Dish Name (Adversarial)', location: 'Location',
};
const other: Record<string, string> = {
  small_mcq: '12k multiple-choice', large_oeq: '60k open-ended', small_oeq: '12k open-ended',
};
const stats: Record<string, BoardStat> = {};
for (const [key, setting] of Object.entries(other)) {
  for (const [id, task] of Object.entries({ avg: 'Average', ...parts })) {
    stats[key + '_' + id] = { name: setting + ' · ' + task, unit: '%', better: 'higher' };
  }
}
async function results(protocol: string) {
  const data = parseCsv(await fetchText(file(protocol)));
  const rows = data.map(r => {
    const published = stripMarkup(r.Model);
    const tuned = published.endsWith(' ℹ️');
    const model = guardW4Snapshot(published.replace(/ ℹ️$/, ''));
    const setting = tuned ? 'Optimized prompt' : undefined;
    const metrics: Record<string, number> = {};
    let sum = 0;
    for (const [key, column] of Object.entries(parts)) {
      const s = r[column]?.trim();
      if (!s || !(+s >= 0 && +s <= 100)) throw new Error('WorldCuisines: invalid ' + column);
      sum += metrics[key] = +s;
    }
    // pandas.Series.round(2) rounds half-way values to even.
    const cents = (sum / 4) * 100;
    const lower = Math.floor(cents);
    const score = (cents - lower === 0.5 && lower % 2 === 0 ? lower : Math.round(cents)) / 100;
    return { model, setting, score, metrics };
  });
  return verifyRows(rows, 18, 'WorldCuisines ' + protocol);
}
const board: Leaderboard = {
  benchmark: 'worldcuisines', url, feed: file('large_mcq'), parts, stats,
  terms: 'WorldCuisines publishes its four leaderboard CSVs in a CC BY-SA 4.0 Space.',
  headline: 'Mean accuracy across four tasks on the 60,000-question multiple-choice test, following the WorldCuisines leaderboard. The smaller test and open-ended results appear separately.',
  async fetch() {
    const rows = await results('large_mcq');
    for (const key of Object.keys(other)) {
      for (const extra of await results(key)) {
        const row = rows.find(r => r.model === extra.model && r.setting === extra.setting);
        if (!row) continue;
        row.metrics[key + '_avg'] = extra.score;
        for (const [metric, value] of Object.entries(extra.metrics)) row.metrics[key + '_' + metric] = value;
      }
    }
    return rows;
  },
};
export default board;
