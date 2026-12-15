// LiveNerf reports daily scores and a separate paired change across ten-day windows.
// The daily accuracy below must cover the complete frozen panel. The 12-question control never qualifies.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const root = 'https://raw.githubusercontent.com/ninjahawk/livenerf/HEAD/results/';
const familySizes: Record<string, number> = { all: 78, aime: 3, comps: 4, gpqa: 12, mmlupro: 59 };
const families = Object.keys(familySizes).slice(1);
type RecordRow = Record<string, string>;

function percentage(raw: string) {
  if (!/^(?:0(?:\.\d{1,4})?|1(?:\.0{1,4})?)$/.test(raw)) throw new Error('Invalid LiveNerf score');
  return Math.round(+raw * 10000) / 100;
}
function median(raw: string) {
  if (!/^\d+(?:\.\d+)?$/.test(raw)) throw new Error('Missing LiveNerf median');
  return +raw;
}
function series(text: string, bridge: boolean): LeaderboardRow[] {
  const model = bridge ? 'claude-fable-5-2' : 'claude-opus-5-5';
  const arm = bridge ? 'bridge' : 'measured';
  const dayKey = bridge ? 'bridge_day' : 'series_day';
  const version = bridge ? '2.1.319' : '2.1.280';
  const byDay = new Map<string, Map<string, RecordRow>>();
  for (const r of parseCsv(text)) {
    if (!bridge && r.arm === 'control') continue;
    if (r.arm !== arm || r.model !== 'claudecode/' + model || !/^\d+$/.test(r[dayKey]) ||
        !/^\d{4}-\d\d-\d\d$/.test(r.date_utc) || !Object.hasOwn(familySizes, r.family) ||
        +r.samples !== familySizes[r.family] || !/^\d+$/.test(r.scored) || !/^\d+$/.test(r.errors) ||
        +r.scored + +r.errors !== +r.samples) throw new Error('Changed LiveNerf panel');
    const day = byDay.get(r[dayKey]) ?? new Map<string, RecordRow>();
    if (day.has(r.family)) throw new Error('Duplicate LiveNerf family');
    day.set(r.family, r);
    byDay.set(r[dayKey], day);
  }
  const rows: LeaderboardRow[] = [];
  const dates = new Set<string>();
  for (const [day, records] of byDay) {
    const all = records.get('all');
    if (!all || dates.has(all.date_utc)) throw new Error('Missing or duplicate LiveNerf day');
    const date = all.date_utc;
    dates.add(date);
    if (+all.errors > 0) continue;
    // The README documents two Windows community runs with complete totals only.
    const community = bridge && (date === '2026-12-03' || date === '2026-12-04');
    const metrics: Record<string, number> = { samples: +all.samples, scored: +all.scored, errors: +all.errors };
    const settings = ['High effort', arm + ' day ' + day];
    if (community) {
      if (records.size !== 1 || all.output_tokens_median || all.cli_version || all.harness_sha || all.served) {
        throw new Error('Recheck the LiveNerf community runs');
      }
      settings.push('community Windows 11', 'totals only');
    } else {
      if (all.cli_version !== version + ' (Claude Code)') throw new Error('Changed LiveNerf CLI pin');
      settings.push('CLI ' + version);
      if (bridge) {
        if (all.served !== model || !/^[a-f0-9]{40}(?:-dirty)?\+[a-f0-9]{16}$/.test(all.harness_sha)) {
          throw new Error('Changed LiveNerf bridge');
        }
        if (+day >= 28 && +day <= 33) settings.push('fallback Linux');
        settings.push(all.harness_sha);
      } else {
        if (!/^\d\d:\d\d$/.test(all.run_start_utc) || !all.runner || !all.funding_source ||
            all.harness_hash !== '461391b6fce64167' || !/^\d+$/.test(all.classifier_events)) throw new Error('Changed LiveNerf setup');
        settings.push(all.run_start_utc + ' UTC', all.runner, all.funding_source, all.harness_hash);
        metrics.classifierEvents = +all.classifier_events;
      }
      metrics.medianOutput = median(all.output_tokens_median);
      for (const family of families) {
        const r = records.get(family);
        if (!r || r.date_utc !== date || +r.errors || r.cli_version !== all.cli_version ||
            r.harness_sha !== all.harness_sha || r.harness_hash !== all.harness_hash) throw new Error('Incomplete LiveNerf family');
        metrics[family] = percentage(r.score);
        metrics[family + 'Median'] = median(r.output_tokens_median);
      }
    }
    rows.push({ model, date, setting: settings.join(', '), harness: 'Claude Code', trials: 1,
      score: percentage(all.score), metrics });
  }
  if (rows.length < (bridge ? 34 : 63)) throw new Error('Incomplete LiveNerf series');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'livenerf',
  url: 'https://github.com/ninjahawk/livenerf#results',
  feed: root + 'daily.csv',
  terms: 'The LiveNerf project publishes daily aggregates for its two series in the public results directory.',
  headline: 'Daily accuracy on all 78 frozen questions, with one sample each. The two series use different Claude Code versions. The project measures changes from baseline separately.',
  reference: ['Claude Code'],
  parts: {
    aime: { name: 'AIME', note: '3 questions.' }, comps: { name: 'Competition math', note: '4 questions.' },
    gpqa: { name: 'GPQA Diamond', note: '12 questions.' }, mmlupro: { name: 'MMLU-Pro', note: '59 questions.' },
  },
  stats: {
    samples: { name: 'Samples', unit: 'count' }, scored: { name: 'Scored samples', unit: 'count' },
    errors: { name: 'Errors', unit: 'count', better: 'lower' },
    classifierEvents: { name: 'Classifier events', unit: 'count' },
    medianOutput: { name: 'Median output tokens', unit: 'tokens' },
    aimeMedian: { name: 'Median output tokens on AIME', unit: 'tokens' },
    compsMedian: { name: 'Median output tokens on competition math', unit: 'tokens' },
    gpqaMedian: { name: 'Median output tokens on GPQA Diamond', unit: 'tokens' },
    mmluproMedian: { name: 'Median output tokens on MMLU-Pro', unit: 'tokens' },
  },
  async fetch() {
    const [daily, bridge] = await Promise.all([fetchText(this.feed), fetchText(root + 'fable52_bridge.csv')]);
    return [...series(daily, false), ...series(bridge, true)];
  },
};
export default board;
