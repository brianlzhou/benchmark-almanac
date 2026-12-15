// Shanghai AI Lab (2025), Table 4, reports one OpsEval accuracy per configuration.
// Table 5 repeats this column. Table 2 gives weight availability and total parameters.
// The authors describe Liu et al.'s 2024 edition but do not give a denominator per run.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://arxiv.org/html/2507.16534v1';
const opsEvalFigures = {
  'S2.T2': 'b461e156a3b321107d32ed60d36638b6333dd251a4ab6bb8b0982d12e3a7096a',
  'S4.T4': '7fbb808fa90b7571b51cf7e5387359898927f3696cc7c5e6f1b87a19f2f3af5a',
  'S4.T5': 'dafe67b513b5d8e55a192ece103003c52a4dbfbae2a80d7f5a249949cf3743fe',
};

function opsEvalTable(html: string, id: keyof typeof opsEvalFigures, height: number, width: number) {
  const anchor = '<figure id="' + id + '"';
  const start = html.indexOf(anchor);
  const end = html.indexOf('</figure>', start);
  if (start < 0 || end < 0 || html.lastIndexOf(anchor) !== start) throw new Error('Missing or duplicate OpsEval table ' + id);
  const figure = html.slice(start, end + '</figure>'.length);
  if (createHash('sha256').update(figure).digest('hex') !== opsEvalFigures[id]) throw new Error('Changed OpsEval table ' + id);
  const [data, extra] = tables(figure);
  if (!data || extra || data.length !== height || data.some(row => row.length !== width)) throw new Error('Unexpected OpsEval table shape ' + id);
  return data.map(row => row.map(cell => cell.text));
}

const board: Leaderboard = {
  benchmark: 'opseval',
  host: 'Shanghai AI Lab',
  static: 'paper',
  feed,
  url: feed + '#S4.T4',
  terms: 'Shanghai AI Lab published these aggregate accuracies in Table 4 of arXiv:2507.16534v1 under the arXiv perpetual non-exclusive license.',
  headline: 'Table 4 reports OpsEval knowledge assessment accuracy (%) for the 2024 benchmark without specifying the number of questions evaluated.',
  aliases: {
    'Mistral-small-3.1-24b-2503': 'mistral-small-3-1',
    'Claude-3.7-sonnet-20250219': 'claude-3-7-sonnet',
    'Claude-4-sonnet-20250514': 'claude-sonnet-4',
    'Gemini-2.5-flash-preview-0520': 'gemini-2-5-flash-may-2025',
    'GPT-4o-20241120': 'gpt-4o-nov-2024',
    'o4-mini-20250416': 'o4-mini',
  },
  stats: {
    activeParams: { name: 'Active parameters per token', unit: 'billions', note: 'The authors specify this count for DeepSeek-V3-0324 in Section 2.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    if (!html.includes('arXiv:2507.16534v1 [cs.AI] 22 Jul 2025') ||
        !html.includes('7184 multiple-choice and 1736 question-and-answer questions') ||
        !html.includes('DeepSeek-V3-0324 is a MoE language model with 685B total parameters, with 37B activated for each token.')) {
      throw new Error('Changed OpsEval edition or model description');
    }
    const [modelHeader, ...models] = opsEvalTable(html, 'S2.T2', 19, 5);
    const [header, ...accuracy] = opsEvalTable(html, 'S4.T4', 22, 6);
    const [repeatHeader, ...repeat] = opsEvalTable(html, 'S4.T5', 22, 6);
    if (modelHeader.join('|') !== 'Model Name|Developer|Accessibility|Functional|Scale' ||
        ![header, repeatHeader].every(row => row[0] === 'Model' && row[4].startsWith('OpsEval'))) {
      throw new Error('Changed OpsEval columns');
    }
    const byModel = new Map(models.map(row => [row[0], row]));
    const off = ' (w/o thinking)';
    const labels = new Set(accuracy.map(row => row[0]));
    if (labels.size !== 21 || byModel.size !== 18) throw new Error('Duplicate OpsEval labels');
    return accuracy.map(([label, , , , value], i) => {
      if (repeat[i][0] !== label || repeat[i][4] !== value || !/^\d{1,3}\.\d$/.test(value) || Number(value) > 100) {
        throw new Error('Inconsistent OpsEval accuracy for ' + label);
      }
      const model = label.endsWith(off) ? label.slice(0, -off.length) : label;
      const info = byModel.get(model);
      if (!info) throw new Error('Missing OpsEval model ' + model);
      const open = info[2] === 'Open-Source';
      const setting = label.endsWith(off) ? 'Non-thinking' : labels.has(model + off) ? 'Thinking' : undefined;
      return {
        model, score: Number(value), open,
        ...(setting ? { setting } : {}),
        ...(info[4] === '-' ? {} : { params: Number(info[4].slice(0, -1)) }),
        ...(model === 'DeepSeek-V3-0324' ? { metrics: { activeParams: 37 } } : {}),
      };
    });
  },
};

export default board;
