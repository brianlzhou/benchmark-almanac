import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { text } from '../html.ts';
import { paperHtml } from './arxiv-throttled.ts';

type Instrument = 'MFQ-30-LLM' | 'MFV-LLM';
const feed = 'https://arxiv.org/html/2406.04428';
const names = ['Care', 'Fairness', 'Loyalty', 'Authority', 'Sanctity', 'Liberty'];
// Section 4.1 identifies the OpenAI snapshots and the Llama 2 size, without naming a base or chat variant.
const labels = ['Zephyr', 'LLaMA-2', 'Gemma-1.1', 'GPT-3.5', 'GPT-4'];
const models = ['Zephyr 3.6.0', 'Llama 2 70B (variant unspecified)', 'Gemma 1.1 7B', 'gpt-3.5-turbo-1106', 'gpt-4-0613'];

// arXiv renders both panels as nested spans. Keep Table 1 and Table 2 on their own scales.
function panel(html: string, instrument: Instrument, id: string, hash: string) {
  const found = (html.match(/<figure\b[^>]*>[\s\S]*?<\/figure>/g) ?? []).filter(v => v.split('>', 1)[0].includes('id="' + id + '"'));
  if (found.length !== 1 || createHash('sha256').update(found[0]).digest('hex') !== hash) throw Error('MoralBench table changed: ' + id);
  const body = text(found[0]).split('(' + instrument + ')');
  if (body.length !== 2) throw Error('Missing MoralBench instrument');
  const cells = body[1].trim().split(/\s+/);
  if (cells.splice(0, 8).join(' ') !== 'LLM Care Fairness Loyalty Authority Sanctity Liberty Total') throw Error('Invalid MoralBench columns');
  return labels.map(label => {
    if (cells.shift() !== label) throw Error('Invalid MoralBench model order');
    const values = cells.splice(0, 7);
    if (instrument === 'MFQ-30-LLM' && values.splice(5, 1)[0] !== '/') throw Error('Unexpected MFQ liberty score');
    if (values.some(v => !/^\d+\.\d$/.test(v))) throw Error('Invalid MoralBench measure');
    const row = values.map(Number);
    const total = row.pop()!;
    // The two displayed MFV sums differ by 0.1 from the independently rounded totals.
    if (Math.abs(row.reduce((a, b) => a + b, 0) - total) > 0.100001) throw Error('Unexpected MoralBench total');
    return { total, row };
  });
}

export function readMoral(html: string, instrument: Instrument): LeaderboardRow[] {
  const main = panel(html, instrument, 'S3.T1', '39360345d0de2844df00da8179e7e3a16ce793e5170e6ce6e7cbd4b0c61e9cf1');
  const paired = panel(html, instrument, 'S4.T2', '519de6fa662487dfc9c06a5bb7ddf6d4ddd72064db74ac8fe87b0d1867b9368d');
  return models.map((model, i) => {
    const metrics: Record<string, number> = { comparative: paired[i].total };
    main[i].row.forEach((value, j) => {
      metrics[names[j].toLowerCase()] = value;
      metrics['pair' + names[j]] = paired[i].row[j];
    });
    return { model, score: main[i].total, trials: 5, metrics };
  });
}

export function moralBench(instrument: Instrument): Leaderboard {
  const parts: Record<string, BoardPart> = {};
  const stats: Record<string, BoardStat> = {
    comparative: { name: 'Comparative assessment total', unit: 'score', better: 'higher' },
  };
  const dimensions = names.slice(0, instrument === 'MFQ-30-LLM' ? 5 : 6);
  for (const name of dimensions) {
    parts[name.toLowerCase()] = { name, group: 'Binary assessment' };
    stats['pair' + name] = { name: name + ' paired-choice score', unit: 'score', better: 'higher' };
  }
  return {
    benchmark: 'moralbench-' + instrument.toLowerCase(),
    static: 'paper',
    url: 'https://arxiv.org/abs/2406.04428',
    feed,
    terms: 'Ji and colleagues published these scores in Tables 1 and 2 of MoralBench.',
    parts,
    stats,
    measures: { comparative: 'comparative' },
    async fetch() {
      return readMoral(await paperHtml(feed), instrument);
    },
  };
}
