// Salesforce embeds all views in one HTML component. The initial UI filter hides
// submissions without public replication code, but the published ranks use all submissions.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { requireBoard, unique, value } from '../lib/boards/published-rankings.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://salesforce-gift-eval.hf.space/config';
const views = {
  overall: ['Overall', ['All']],
  domain: ['Domain', ['Econ/Fin', 'Energy', 'Healthcare', 'Nature', 'Sales', 'Transport', 'Web/CloudOps']],
  frequency: ['Frequency', ['Daily', 'Hourly', 'Minutely', 'Monthly', 'Quarterly', 'Secondly', 'Weekly', 'Yearly']],
  term_length: ['Term Length', ['Long', 'Medium', 'Short']],
  univariate: ['Variate Type', ['Multivariate', 'Univariate']],
} as const;
const metrics = ['MASE', 'MASE_Rank', 'CRPS', 'CRPS_Rank'] as const;

type Model = { model: string; leakage: string; replication: string; org: string; url: string; type: string; code: string };
type Scores = Record<string, Record<string, Record<string, Record<typeof metrics[number], number>>>>;
type Component = { type: string; props?: { elem_id?: string; value?: unknown } };

function exactKeys(obj: unknown, names: readonly string[], label: string) {
  requireBoard(obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).length === names.length && names.every(name => Object.hasOwn(obj, name)), 'GIFT-Eval ' + label);
}

function publishedData(config: { components: Component[] }) {
  requireBoard(Array.isArray(config?.components), 'GIFT-Eval components');
  const boards = config.components.filter(c => c?.props?.elem_id === 'gift-board');
  const html = boards[0]?.props?.value;
  requireBoard(boards.length === 1 && boards[0].type === 'html' && typeof html === 'string' &&
    !config.components.some(c => c?.type === 'leaderboard'), 'GIFT-Eval board');
  const blocks = [...html.matchAll(/<div hidden id="gift-data">([^<]*)<\/div>/g)];
  requireBoard(blocks.length === 1 && html.split('id="gift-data"').length === 2, 'GIFT-Eval embedded scores');
  // The publisher uses html.escape(..., quote=False). Decode once, preserving JSON whitespace.
  const json = blocks[0][1].replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  // JSON.parse silently overwrites duplicate keys. Count member separators outside strings
  // so a repeated model or metric cannot replace the first reported value.
  let keys = 0;
  for (const match of json.matchAll(/"(?:[^"\\]|\\.)*"|:/g)) if (match[0] === ':') keys++;
  let data: { models: Model[]; scores: Scores };
  try {
    data = JSON.parse(json, function (_key, item) {
      if (item && typeof item === 'object' && !Array.isArray(item)) keys -= Object.keys(item).length;
      return item;
    });
  } catch {
    throw new Error('Review published leaderboard: GIFT-Eval JSON');
  }
  requireBoard(keys === 0, 'GIFT-Eval duplicate JSON field');
  exactKeys(data, ['models', 'scores'], 'payload');
  requireBoard(Array.isArray(data.models), 'GIFT-Eval models');
  exactKeys(data.scores, Object.keys(views), 'views');
  return data;
}

const board: Leaderboard = {
  benchmark: 'gift-eval',
  url: 'https://huggingface.co/spaces/Salesforce/GIFT-Eval',
  feed: FEED,
  headline: 'Mean MASE rank across dataset, horizon and frequency combinations. Lower ranks lead within each test leakage group. The ranking includes all replication categories.',
  terms: 'Salesforce publishes aggregate results in its public Space. The README lists Apache-2.0 and states that the release is for research purposes only. https://huggingface.co/spaces/Salesforce/GIFT-Eval/blob/main/README.md',
  stats: {
    MASE: { name: 'Mean absolute scaled error relative to Seasonal Naive', unit: 'score', better: 'lower' },
    CRPS: { name: 'Continuous ranked probability score relative to Seasonal Naive', unit: 'score', better: 'lower' },
    CRPS_Rank: { name: 'Mean CRPS rank across tasks', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const { models, scores } = publishedData(await fetchJson<{ components: Component[] }>(FEED));
    const rows = new Map<string, LeaderboardRow>();
    const parts: NonNullable<Leaderboard['parts']> = {};
    for (const item of models) {
      const fields = ['model', 'url', 'code', 'type', 'org', 'leakage', 'replication'] as const;
      exactKeys(item, fields, 'model fields');
      requireBoard(fields.every(key => typeof item[key] === 'string'), 'GIFT-Eval metadata');
      const { model, leakage, replication, org, url } = item;
      requireBoard(model && model.trim() === model && !rows.has(model), 'GIFT-Eval model identity');
      requireBoard(['No', 'Yes'].includes(leakage) && ['No', 'Yes', 'API'].includes(replication), 'GIFT-Eval settings');
      const link = ['', 'None', 'N/A', 'TBD', 'To your HF model link'].includes(url) ? undefined : url;
      requireBoard(!link || (/^https:\/\/[^\s<>]+$/.test(link) && URL.canParse(link)), 'GIFT-Eval model link');
      rows.set(model, {
        model, score: NaN, setting: 'Test Leak.: ' + leakage, link,
        submitter: org && org !== '?' ? org : undefined, metrics: {}, preserveSourceNumbers: true,
      });
    }
    const names = [...rows.keys()];
    requireBoard(rows.has('Seasonal_Naive'), 'GIFT-Eval missing normalization baseline');
    for (const [view, [group, labels]] of Object.entries(views)) {
      exactKeys(scores[view], labels, group);
      for (const label of labels) {
        const table = scores[view][label];
        exactKeys(table, names, group + ' roster');
        const name = view === 'term_length' || view === 'univariate' ? label.toLowerCase() : label;
        for (const [model, row] of rows) {
          const record = table[model];
          exactKeys(record, metrics, group + ' metrics');
          for (const metric of metrics) {
            const rank = metric.endsWith('_Rank');
            const cell = record[metric];
            requireBoard(typeof cell === 'number', 'GIFT-Eval numeric field');
            const n = value(cell, rank ? 1 : 0, rank ? rows.size : Infinity);
            if (model === 'Seasonal_Naive' && !rank) requireBoard(n === 1, 'GIFT-Eval normalization');
            if (view === 'overall') {
              if (metric === 'MASE_Rank') row.score = n;
              else row.metrics![metric] = n;
            } else {
              // The previous pivot called the CRPS rank "Rank". Keep that stored key.
              const key = name + ' (' + (metric === 'CRPS_Rank' ? 'Rank' : metric) + ')';
              row.metrics![key] = n;
              parts[key] ??= { name: name + ' (' + metric.replace('_Rank', ' rank') + ')', group, better: 'lower' };
            }
          }
        }
      }
    }
    const result = unique([...rows.values()], 211);
    result.sort((a, b) => a.setting!.localeCompare(b.setting!) || a.score - b.score);
    this.parts = parts;
    return result;
  },
};
export default board;
