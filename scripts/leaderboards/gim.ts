// Table 5 ranks models only. The v2 table remains a separate historical comparison.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureColumn, MeasureRow, MeasureTable } from '../../src/lib/measure-tables.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked, uncertain } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2605.18663v3';
const judges = ['Gemini 3 Flash', 'Gemini 3.5 Flash', 'GPT-5.4 Mini', 'Claude 4.5 Haiku', 'Gemma 4 31B'];
const stat = (name: string, definition: string, unit = 'rank'): MeasureColumn =>
  ({ name, definition, unit, better: null, kind: 'stat' });

// Hash only the expanded cells for Tables 3–6. Page navigation can change independently.
const tablesSha256 = '5fab412675ab64b28afd4af083e6086fae563bd839b07640ed51c260859e952a';
function reviewedTables(html: string) {
  const tables = paperTables(html).map(grid);
  const selected = ['Judge', 'Type', 'Rank', 'Model'].map(first => {
    const matches = tables.filter(t => t[0]?.[0] === first);
    if (matches.length !== 1) throw new Error('GIM v3 table missing or duplicated: ' + first);
    return matches[0];
  });
  if (createHash('sha256').update(JSON.stringify(selected)).digest('hex') !== tablesSha256) {
    throw new Error('GIM v3 Tables 3–6 changed. Review the configurations, human pilot and uncertainty columns.');
  }
  return selected.map(table => table.slice(1));
}

export function gimResults(html: string, resolve: (label: string) => string | undefined, retrieved: string) {
  const [calibration, agreement, ranks, steps] = reviewedTables(html);
  const rows: LeaderboardRow[] = [];
  const participant = (label: string, setting: string, values: number[]): MeasureRow => {
    const model = resolve(uncertain(label));
    return { label, ...(model ? { model } : {}), setting, values };
  };
  const rankRows: MeasureRow[] = ranks.map(([rank, name, theta, se, interval, ...positions]) => {
    if (name === 'Average Human + AI (pilot)') {
      return { label: name, values: [null, Number(theta), Number(se), null, null, null, null, null, null, null, null] };
    }
    const [model, setting] = name.split(' / ');
    rows.push({ model, setting, score: Number(theta) });
    return participant(model, setting, [Number(rank), Number(theta), Number(se),
      ...interval.split('–').map(Number), ...positions.map(Number)]);
  });
  const stepRows = steps.map(([model, step, change, interval]) => {
    const bounds = interval.match(/^\[([+-]\d+\.\d{3}),([+-]\d+\.\d{3})\](?:\\dagger)?$/);
    if (!bounds) throw new Error('GIM v3 paired interval changed');
    return participant(model, step.replace('\\to', '→'), [Number(change), Number(bounds[1]), Number(bounds[2])]);
  });

  const tables: MeasureTable[] = [
    {
      key: 'judge-ranks-v3', title: 'Model ranks and uncertainty in version 3',
      source: feed + '#A6.T5', locator: 'GIM v3, Table 5', retrieved,
      condition: 'The authors rank 46 model configurations. They report the human pilot’s ability and standard error separately, without a rank.',
      note: 'The authors resample prompts 400 times. The two rank columns give the bounds of the 95% interval for position. Only five of 45 adjacent pairs differ significantly under the authors’ test.',
      descriptive: true, displayDecimals: 3,
      columns: [
        stat('Rank', 'Position by ability estimate among the 46 entries ranked in this edition.'),
        stat('Ability', 'The authors’ joint estimate of ability (θ) across five judges.', 'logits'),
        stat('SE', 'Standard error of the ability estimate across 400 bootstrap samples of prompts.', 'logits'),
        stat('Rank, 2.5%', 'Lower endpoint of the 95% bootstrap interval for rank.'),
        stat('Rank, 97.5%', 'Upper endpoint of the 95% bootstrap interval for rank.'),
        ...judges.map(name => stat(name, 'Rank when the authors calibrate ' + name + ' independently.')),
        stat('Spread', 'Largest minus smallest rank under the five individual judges.', 'places'),
      ],
      rows: rankRows,
    },
    {
      key: 'effort-steps-v3', title: 'Changes between reasoning settings',
      source: feed + '#A9.T6', locator: 'GIM v3, Table 6', retrieved,
      condition: 'Each row compares consecutive reasoning settings for one model. The authors estimate the difference on paired samples of prompts.',
      note: 'The bounds apply to the change in ability. Seven of the 23 intervals include zero.',
      descriptive: true, displayDecimals: 3,
      columns: [
        stat('Ability change', 'Ability at the second setting minus ability at the first, as reported by the authors.', 'logits'),
        stat('Lower bound', 'Lower endpoint of the paired 95% bootstrap interval.', 'logits'),
        stat('Upper bound', 'Upper endpoint of the paired 95% bootstrap interval.', 'logits'),
      ],
      rows: stepRows,
    },
    {
      key: 'judge-calibration-v3', title: 'How closely each judge reproduces the panel estimate',
      source: feed + '#A6.T3', locator: 'GIM v3, Table 3', retrieved,
      condition: 'The authors compare ability estimates for all 53 configurations in the calibration study. They report the five judges and their panel mean separately.',
      note: 'This comparison includes configurations outside the public ranking.',
      descriptive: true, displayDecimals: 3,
      columns: [
        stat('Judge offset', 'The fitted judge effect. Positive values indicate more lenient grading.', 'logits'),
        stat('Pearson r', 'Linear correlation with the joint estimate.', 'correlation'),
        stat('Spearman ρ', 'Rank correlation with the joint estimate.', 'correlation'),
        stat('MAE', 'Mean absolute error against the joint estimate.', 'logits'),
        stat('Bias', 'Mean signed difference after correcting for the judge offset.', 'logits'),
        stat('Rank shift', 'Largest change in position from the joint ranking.', 'places'),
        stat('Uncorrected bias', 'Mean signed difference without correcting for the judge offset.', 'logits'),
      ],
      rows: calibration.map(([label, ...values]) => ({ label, values: values.map(Number) })),
    },
    {
      key: 'judge-agreement-v3', title: 'Agreement among the five judges',
      source: feed + '#A6.T4', locator: 'GIM v3, Table 4', retrieved,
      condition: 'Each judge grades the same response. The authors convert criterion scores of at least 0.5 and correct exact answers to passes.',
      note: 'The authors measure agreement here. Judges can agree on an incorrect answer.',
      descriptive: true, displayDecimals: 3,
      columns: [
        stat('Units', 'Number of rubric criteria or exact-answer items in this group.', 'count'),
        stat('Graded responses', 'Responses per configuration, evaluation pass and unit, each graded by all five judges.', 'count'),
        stat('Pairwise agreement', 'Fraction of judge pairs that give the same binary grade.', 'fraction'),
        stat('Fleiss κ', 'Agreement among the judges after adjusting for chance.', 'coefficient'),
      ],
      rows: agreement.map(([label, ...values]) => ({ label, values: values.map(v => Number(v.replaceAll(',', ''))) })),
    },
  ];
  return { rows: checked(rows, 46), tables: { gim: tables } };
}

export default {
  benchmark: 'gim', static: 'paper', url: feed + '#A6.T5', feed, terms: PAPER_TERMS,
  headline: 'Table 5 reports ability estimates for 46 model configurations on a common scale. Its 95% intervals describe ranks.',
  aliases: {
    'Claude 4.7 Opus': 'claude-opus-4-7',
    'Claude 4.6 Opus': 'claude-opus-4-6',
    'Claude 4.6 Sonnet': 'claude-sonnet-4-6',
    'Claude 4 Opus': 'claude-opus-4',
    'Claude 4.5 Haiku': 'claude-haiku-4-5',
  },
  async fetch() {
    return gimResults(await paperHtml(feed), () => undefined, '').rows;
  },
  async fetchWithTables(resolve, retrieved) {
    return gimResults(await paperHtml(feed), resolve, retrieved);
  },
} satisfies Leaderboard;
