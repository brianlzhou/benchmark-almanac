import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { value, fields, checked } from '../lib/boards/project-site-tables.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://mbzuai-oryx.github.io/CVRR-Evaluation-Suite/';

const parts = {
  multi: 'Multiple Actions in single video', fine: 'Fine-grained action understanding',
  partial: 'Partial actions', order: 'Time order understanding',
  absent: 'Non-existent actions with existent scene', absentBoth: 'Non-existent actions with non-existent scene',
  count: 'Continuity and Object instance Count', unusual: 'Unusual and Physically Anomalous activities',
  social: 'Interpretation of social context', emotion: 'Understanding of emotional context',
  visual: 'Interpretation of visual context',
};
const prompts = { cot: 'Chain of Thought (CoT)', stageOne: 'DSCP (Stage 1)', dscp: 'DSCP (Both stages)' };

const board: Leaderboard = {
  benchmark: 'cvrr-es', url: feed, feed, parts,
  terms: 'The authors publish this results table on their public project site. The site terms apply.',
  headline: 'The main comparison reports average accuracy across all 11 categories using standard prompting.',
  stats: Object.fromEntries(Object.entries(prompts).map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  async fetch() {
    const page = await fetchText(feed);
    const byHeading = (name: string) => {
      const found = tables(page).filter((t) => t[0]?.[0]?.text === name);
      if (found.length !== 1) throw new Error('Missing or ambiguous CVRR table ' + name);
      return found[0];
    };
    const [head, ...rows] = byHeading('Benchmark Category');
    const [keys, standard, ...other] = byHeading('Prompting Method');
    const average = rows.pop();
    if (!average || average[0].text !== 'Average' || rows.length !== 11 || standard[0].text !== 'Standard prompting' ||
        Object.values(parts).some((name, i) => rows[i][0].text !== name) ||
        Object.values(prompts).some((name, i) => other[i]?.[0].text !== name)) throw new Error('Check CVRR metrics');
    return checked(head.slice(1).flatMap((cell, i) => {
      const model = cell.text;
      if (model === 'Human') return [];
      const score = value(average[i + 1].text);
      const metrics = fields(Object.keys(parts), rows.map((r) => r[i + 1]));
      const p = keys.findIndex((k) => k.text === model);
      if (p > 0) {
        if (value(standard[p].text) !== score) throw new Error('Mismatched CVRR standard prompt');
        Object.assign(metrics, fields(Object.keys(prompts), other.map((r) => r[p])));
      }
      return [{ model, score, metrics, setting: 'Standard prompting' }];
    }), 0, 100);
  },
};
export default board;
