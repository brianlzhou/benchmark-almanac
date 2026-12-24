// BeyondArena's core2k protocol has 2,000 splits across 142 datasets. The Space also
// hosts TabArena and ratings against other entrant pools. Keep to the Models pool.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const space = 'https://huggingface.co/spaces/TabArena/leaderboard';
const axes = {
  split: { random: 'Random', temporal: 'Temporal', grouped: 'Grouped' },
  size: { tiny: 'Tiny', small: 'Small', medium: 'Medium', large: 'Large' },
  features: { 'high-cardinality': 'High cardinality', 'high-dim': 'High dimensionality', 'low-dim': 'Low dimensionality', text: 'Text' },
  tasks: { classification: 'Classification', regression: 'Regression', binary: 'Binary', multiclass: 'Multiclass' },
};
const groups = { split: 'Split', size: 'Dataset size', features: 'Features', tasks: 'Task' };
const parts: Record<string, BoardPart> = {};
const slices = Object.entries(axes).flatMap(([axis, labels]) => Object.entries(labels).map(([key, name]) => {
  parts[key] = { name, group: groups[axis as keyof typeof groups], unit: 'elo', better: 'higher' };
  return { key, axis };
}));

function url(axis?: string, value?: string) {
  const path = Object.keys(axes).map((a) => a + '_' + (a === axis ? value : 'all')).join('/');
  return space + '/raw/main/data_beyondarena/entrants_models/' + path + '/website_leaderboard.csv';
}

function num(r: Record<string, string>, field: string) {
  const value = r[field]?.trim();
  if (!value || !Number.isFinite(+value)) throw new Error('BeyondArena: missing ' + field);
  return Number(value);
}

function name(r: Record<string, string>) {
  if (r.MethodClass !== 'model' || !r.Model?.trim()) throw new Error('BeyondArena: expected a named model');
  // The overall and slice CSVs can link the method, with an imputation tag outside the link.
  const tag = r.Model.trim().match(/ \[(\d+(?:\.\d+)?)% IMPUTED\]$/);
  if (tag && Number(tag[1]) !== num(r, 'Imputed (%) [⬇️]')) throw new Error('BeyondArena: inconsistent imputation');
  const label = tag ? r.Model.trim().slice(0, tag.index) : r.Model.trim();
  if (!label.startsWith('[')) return label;
  const match = label.match(/^\[([^\[\]]+)\]\((https?:\/\/[^\s()]+)\)$/);
  if (!match || !match[1].trim() || !URL.canParse(match[2])) throw new Error('BeyondArena: invalid model link');
  return match[1].trim();
}

const board: Leaderboard = {
  benchmark: 'beyondarena-tabular', url: space + '?tab=beyondarena', feed: url(), parts,
  terms: 'The TabArena team publishes the CSVs for programmatic access in its Apache-2.0 Hugging Face Space.',
  verified: 'verified by the TabArena team',
  headline: 'Elo across all 142 datasets in the core2k models table. BeyondArena uses a default random forest for missing predictions and marks those entries as imputed.',
  chart: {
    title: 'Elo versus inference time',
    x: { key: 'predictSeconds', label: 'Median prediction time per 1,000 rows', unit: 'seconds', better: 'lower', log: true },
    y: { key: 'score', label: 'BeyondArena Elo', unit: 'elo', better: 'higher' },
  },
  stats: {
    normalized: { name: 'Normalized score', unit: 'score', better: 'higher' },
    meanRank: { name: 'Mean rank', unit: 'score', better: 'lower' },
    harmonicRank: { name: 'Harmonic mean rank', unit: 'score', better: 'lower' },
    improvability: { name: 'Improvability', unit: '%', better: 'lower' },
    trainSeconds: { name: 'Median training time', unit: 'seconds', better: 'lower', note: 'Training time per 1,000 rows.' },
    predictSeconds: { name: 'Median prediction time', unit: 'seconds', better: 'lower', note: 'Prediction time per 1,000 rows.' },
    imputedPct: { name: 'Imputed results', unit: '%', better: 'lower' },
    fitsAtPredict: { name: 'Fits at prediction time', unit: 'count', note: 'The board assigns 1 when the model fits at prediction time and 0 otherwise.' },
    commercial: { name: 'Commercial use', unit: 'count', note: 'The board marks commercial use with 1 and noncommercial use with 0.' },
  },
  async fetch() {
    const rows = new Map<string, LeaderboardRow>();
    for (const r of parseCsv(await fetchText(url()))) {
      const key = name(r);
      const score = num(r, 'Elo [⬆️]');
      const delta = r['Elo 95% CI']?.match(/^\+(\d+)\/-(\d+)$/);
      const imputedPct = num(r, 'Imputed (%) [⬇️]');
      if (!delta || !r.Hardware?.trim() || rows.has(key) || imputedPct < 0 || imputedPct > 100 || (imputedPct > 0) !== (r.Imputed === 'True') ||
          ![r.Commercial, r.Imputed, r.FitsAtPredict].every((v) => ['False', 'True'].includes(v)) ||
          !['✔️', '➖'].includes(r.Verified)) throw new Error('BeyondArena: invalid result for ' + key);
      const model = key.replace(/ \((default|tuned|tuned \+ ensembled)\)$/, '');
      const variant = key.slice(model.length).replace(/[()]/g, '').trim();
      if (!variant || !model.trim()) throw new Error('BeyondArena: missing method variant');
      const setting = [variant, r.Hardware, imputedPct ? imputedPct + '% imputed' : ''].filter(Boolean).join(', ');
      rows.set(key, {
        model, setting, score, low: score - Number(delta[2]), high: score + Number(delta[1]),
        verified: r.Verified === '✔️', license: r.License, submitter: r.Organization || undefined,
        metrics: {
          normalized: num(r, 'Score [⬆️]'), meanRank: num(r, 'Rank [⬇️]'), harmonicRank: num(r, 'Harmonic Rank [⬇️]'),
          improvability: num(r, 'Improvability (%) [⬇️]'), trainSeconds: num(r, 'Median Train Time (s/1K) [⬇️]'),
          predictSeconds: num(r, 'Median Predict Time (s/1K) [⬇️]'), imputedPct,
          fitsAtPredict: Number(r.FitsAtPredict === 'True'), commercial: Number(r.Commercial === 'True'),
        },
      });
    }
    for (const { key, axis } of slices) {
      const subset = parseCsv(await fetchText(url(axis, key)));
      const seen = new Set<string>();
      for (const r of subset) {
        const model = name(r);
        const row = rows.get(model);
        if (!row?.metrics || seen.has(model)) throw new Error('BeyondArena: inconsistent ' + key + ' entry');
        seen.add(model);
        row.metrics[key] = num(r, 'Elo [⬆️]');
      }
      // Some methods have no result on the largest datasets or on regression.
      if (seen.size < 40) throw new Error('BeyondArena: missing results on ' + key);
    }
    return verifyRows([...rows.values()], 50, 'BeyondArena');
  },
};
export default board;
