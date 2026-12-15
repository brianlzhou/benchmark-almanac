import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';

// The released-data scoreboard mixes paper, data-v1.0 and corrected data-v1.1.
// Use the paper's real-data comparison and its exact model labels in Table 5.
const FEED = 'https://arxiv.org/html/2510.15144';
const pins: Record<string, string> = {
  'A3.T4': 'af4c7bb3190939385ce7', 'A3.T5': '2ae45d148e85d257a804',
  'A3.T6': '6fa05111958d1e8dda07', 'A3.T7': 'f6635f20f3ab8a49aa57',
  'A3.T8': '8a3cf2b1dde96657a292', 'A3.T10': 'e9043a60a5da352ec034',
  'A3.T11': 'fc171bf0234b6b6d7aea', 'A3.T12': '81ee8c9a924029c067ff',
  'A3.T14': '73c10b56bc1acab5bec9', 'A19.T18': '39769fe08d374e4b84db',
  'A19.T19': '6efd6a015b28fbcd1840', 'A20.T20': 'ae7fc4f0f0d841d1647a',
  'A21.T21': '87658e7e42abe79fe45f', 'A21.T22': 'ad013e2dffb34a2d957c',
  'A22.T24': '7df59553ae32e01a7efa', 'A22.T25': 'a7c680913ba930203e65',
  'A23.T26': '6005a0e444f671b83aaf',
};
const qwen = 'Qwen2.5-32B-Instruct';
const gpt = 'GPT-4o (snapshot unspecified)';
const gemini = 'Gemini 2.0 Flash (snapshot unspecified)';
const base = ['bsiAcc', 'bduAcc', 'bduMae', 'bduDirAcc', 'ati'];
const context = ['bsiAcc', 'bduAcc', 'bduMae', 'ati'];
const labels: Record<string, string> = {
  bsiAcc: 'Belief state inference accuracy', bduAcc: 'Belief dynamics update accuracy',
  bduMae: 'Update mean absolute error', bduDirAcc: 'Update directional accuracy',
  detection: 'Change detection accuracy', direction: 'Direction inference accuracy',
  ati: 'Average-to-individual score',
};
const domains = ['Health', 'Surveillance', 'Zoning'];
const transfers = ['Health to surveillance', 'Surveillance to zoning', 'Zoning to health'];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
function measure(key: string, name: string, metric: string, group?: string) {
  const unit = metric === 'bduMae' ? 'score' : '%';
  const better = metric === 'bduMae' ? 'lower' : 'higher';
  if (group) parts[key] = { name, group, unit, better };
  else if (key !== 'ati') stats[key] = { name, unit, better };
  stats[key + 'Sd'] = { name: name + ' standard deviation', unit, note: 'Variation across three dense-retrieval runs or five runs for other configurations.' };
  if ((!group && metric !== 'ati') || (metric === 'bduAcc' && !key.includes('Transfer'))) {
    for (const tail of ['Low', 'High']) stats[key + tail] = {
      name: name + (tail === 'Low' ? ' lower' : ' upper') + ' 95% bound', unit,
      note: 'The authors resampled participants 1,000 times.',
    };
  }
}
for (const key of base) measure(key, labels[key], key);
for (const [i, domain] of domains.entries()) {
  for (const [key, label] of Object.entries(labels)) {
    measure(key + domain, domain + ' ' + label.toLowerCase(), key, label);
    if (context.includes(key)) measure(key + 'Transfer' + domain, transfers[i] + ' ' + label.toLowerCase(), key, 'Cross-domain ' + label.toLowerCase());
  }
  stats['without' + domain] = { name: 'ATI excluding ' + domain.toLowerCase(), unit: '%', better: 'higher' };
  stats['without' + domain + 'Rank'] = { name: 'Rank excluding ' + domain.toLowerCase(), unit: 'count', better: 'lower' };
}
for (const key of ['bsiAcc', 'bduAcc', 'bduMae']) {
  stats[key + 'Table26Sd'] = { name: labels[key] + ' standard deviation in Table 26', unit: key === 'bduMae' ? 'score' : '%' };
}
for (const key of ['bsiAccZoning', ...domains.map(d => 'bduMae' + d)]) {
  stats[key + 'Table10Sd'] = { ...stats[key + 'Sd'], name: stats[key + 'Sd'].name + ' in Table 10' };
}
for (const metric of ['bdu', 'bsi']) {
  const n = labels[metric + 'Acc'] + ' across participants';
  for (const [key, label] of [['Median', 'median'], ['Q1', 'first quartile'], ['Q3', 'third quartile'], ['Min', 'minimum'], ['Max', 'maximum']]) {
    stats[metric + 'Person' + key] = { name: n + ' (' + label + ')', unit: '%' };
  }
  stats[metric + 'PersonBelowRandom'] = { name: 'Participants below random on ' + metric.toUpperCase(), unit: 'count', better: 'lower' };
}
for (const key of ['ati', 'bsiAcc', 'bduAcc']) {
  stats[key + 'FoldMin'] = { name: labels[key] + ' minimum leaving one participant out', unit: '%' };
  stats[key + 'FoldMax'] = { name: labels[key] + ' maximum leaving one participant out', unit: '%' };
}
stats.rankShift = { name: 'Largest rank shift leaving one participant out', unit: 'count' };
stats.bduTight = { name: 'Update accuracy within one stance point and exact reason weight', unit: '%', better: 'higher' };
stats.bduExact = { name: 'Update accuracy with exact matches', unit: '%', better: 'higher' };
stats.personMean = { name: 'Mean participant update accuracy', unit: '%', better: 'higher' };
for (const [key, name] of [['stance', 'Stance'], ['reason', 'Reason weight']]) {
  parts[key + 'Acc'] = { name: name + ' accuracy', group: 'Update item accuracy', unit: '%', better: 'higher' };
  parts[key + 'Mae'] = { name: name + ' mean absolute error', group: 'Update item error', unit: 'score', better: 'lower' };
}
type Measurements = Record<string, number>;
type Run = LeaderboardRow & { metrics: Measurements };
type Span = [number, number];
function numbers(s: string) {
  const a = s.match(/-?\d+(?:\.\d+)?/g);
  if (!a) throw new Error('Missing HugAgent statistic');
  return a.map(Number);
}
function variation(s: string): Span {
  const [m, sd] = numbers(s);
  if (!Number.isFinite(sd) || sd < 0 || !s.includes('±')) throw new Error('Missing HugAgent standard deviation');
  return [m, sd];
}
function add(r: Run, key: string, [m, sd]: Span, alternate?: string) {
  if (key === 'ati') r.score = m;
  else r.metrics[key] = m;
  const existing = r.metrics[key + 'Sd'];
  if (existing !== undefined && existing !== sd) {
    if (!alternate) throw new Error('Conflicting HugAgent deviation');
    r.metrics[key + alternate + 'Sd'] = sd;
  } else r.metrics[key + 'Sd'] = sd;
}
function diagnostics(row: Run, data: (id: string) => string[]) {
  const m = row.metrics;
  const bounds = (cell: string, key: string) => {
    const [reported, low, high] = numbers(cell);
    const value = key === 'ati' ? row.score : m[key];
    if (!(low <= value && value <= high && Math.abs(reported - value) <= 0.051)) throw new Error('Unmatched HugAgent interval');
    if (key === 'ati') Object.assign(row, { low, high });
    else { m[key + 'Low'] = low; m[key + 'High'] = high; }
  };
  data('A19.T18').slice(1).forEach((cell, i) => bounds(cell, base[i]));
  data('A19.T19').slice(1).forEach((cell, i) => bounds(cell, 'bduAcc' + domains[i]));
  const dist = data('A20.T20');
  for (const [i, key] of ['bdu', 'bsi'].entries()) {
    const start = 1 + 3 * i;
    const ordered = dist.slice(start, start + 3).flatMap(numbers);
    if (ordered[6] !== 54) throw new Error('HugAgent participant count changed');
    ['Median', 'Q1', 'Q3', 'Min', 'Max', 'BelowRandom'].forEach((suffix, j) => { m[key + 'Person' + suffix] = ordered[j]; });
  }
  const jack = data('A21.T21');
  if (Number(jack[1]) !== row.score) throw new Error('HugAgent full score changed');
  ['ati', 'bsiAcc', 'bduAcc'].forEach((k, i) => { [m[k + 'FoldMin'], m[k + 'FoldMax']] = numbers(jack[i + 2]); });
  m.rankShift = Number(jack[5]);
  const omission = data('A21.T22');
  domains.forEach((d, i) => { [m['without' + d], m['without' + d + 'Rank']] = numbers(omission[i + 2]); });
  const bands = data('A22.T24').slice(1).map(Number);
  const pooled = data('A22.T25').slice(1).map(Number);
  if (bands[0] !== m.bduAcc || pooled[4] !== m.bduAcc) throw new Error('HugAgent update accuracy changed');
  [, m.bduTight, m.bduExact] = bands;
  [m.stanceAcc, m.reasonAcc, m.stanceMae, m.reasonMae, , m.personMean] = pooled;
}
export default {
  benchmark: 'hugagent',
  static: 'paper',
  url: 'https://arxiv.org/abs/2510.15144',
  feed: FEED,
  terms: 'HugAgent (arXiv:2510.15144, CC BY 4.0), Tables 4–8, 10–12, 14, 18–22 and 24–26.',
  headline: 'The average-to-individual score (ATI) compares predictions for specific people against random guessing (0) and human retest performance (100). These paper results cover health, surveillance and zoning. The authors use five runs except for dense retrieval, which uses three. Tables 10 and 26 give different standard deviations for some repeated means.',
  harnesses: 'system',
  stats,
  parts,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = publishedTables(html);
    const columns = new Map<string, string[][]>();
    for (const [id, digest] of Object.entries(pins)) {
      const selected = tables.filter(t => t.anchor === id && t.figureDigest === digest);
      if (selected.length !== 1) throw new Error('HugAgent source changed at ' + id);
      columns.set(id, selected[0].rows);
    }
    const get = (id: string) => columns.get(id)!;
    // The grid reader removes superscripts. Read the mean and its superscript
    // deviation in the same pinned row, checking the mean against the grid.
    const rawRows = new Map<string, string[]>();
    for (const id of ['A3.T4', 'A3.T5', 'A3.T6', 'A3.T8', 'A3.T11', 'A23.T26']) {
      const raw = html.split('<figure id="' + id + '"')[1].split('</figure>')[0].split('<figcaption')[0];
      const lines = raw.split(/<(?:tr|span)\b[^>]*class="[^"]*\bltx_tr\b[^"]*"[^>]*>/g).slice(1).map(text);
      if (lines.length !== get(id).length) throw new Error('HugAgent table rows misaligned');
      rawRows.set(id, lines);
    }
    const samples = (id: string, index: number): Span[] => {
      const cells = get(id)[index].slice(1);
      const pairs = [...rawRows.get(id)![index].matchAll(/(\d+\.\d+)\s*±\s*(\d+\.\d+)/g)];
      if (pairs.length !== cells.length || pairs.some((v, j) => Number(v[1]) !== Number(cells[j]))) throw new Error('HugAgent deviation mismatch at ' + id);
      return pairs.map(v => [Number(v[1]), Number(v[2])]);
    };
    const output: Run[] = [];
    const begin = (model: string, setting?: string, harness?: string, trials = 5) => {
      const row: Run = { model, score: NaN, trials, metrics: {} };
      if (harness) row.harness = harness;
      if (setting) row.setting = setting;
      if (!harness && [qwen, 'Qwen2.5-7B-Instruct', 'Llama-3.3-70B-Instruct'].includes(model)) {
        row.open = true;
        row.params = Number(model.match(/-(\d+)B/)![1]);
      }
      if ([gemini, 'Gemini 2.5 Pro (snapshot unspecified)', 'Claude Sonnet 4.5'].includes(model) || model.includes('untracked snapshot')) row.open = false;
      output.push(row);
      return row;
    };
    const systems: [number, number, string, string, string?][] = [
      [4, 6, 'GPT-4o', gpt], [5, 8, 'GPT-5-mini', 'GPT-5-mini'], [6, 7, 'GPT5.1 Rea. High', 'GPT-5.1'], [7, 9, 'o3-mini', 'o3-mini'],
      [9, 11, 'Claude Sonnet 4.5', 'Claude Sonnet 4.5'], [10, 12, 'Gemini 2.0 Flash', gemini],
      [11, 13, 'Gemini 2.5 Pro', 'Gemini 2.5 Pro (snapshot unspecified)'], [12, 14, 'DeepSeek-R1', 'DeepSeek-R1-0528'],
      [13, 15, 'Qwen-plus', 'Qwen-Plus (2025-07-28, untracked snapshot)'],
      [14, 16, 'Qwen-max', 'Qwen-Max (2024-10-15, untracked snapshot)'],
      [16, 18, 'LLaMA 3.3 70B', 'Llama-3.3-70B-Instruct'], [17, 19, 'Qwen2.5-32B-instr.', qwen],
      [18, 20, 'Qwen2.5-7B-instr.', 'Qwen2.5-7B-Instruct'], [20, 22, 'RAG', qwen, 'RAG'],
      [21, 23, 'RAG-FC', qwen, 'RAG-FC'], [22, 24, 'Generative Agents', qwen, 'Generative Agents'],
    ];
    const fixed = new Map<string, Run>();
    function full(row: Run, id: string, index: number, alternate?: string) {
      samples(id, index).forEach((v, j) => add(row, base[j], v, alternate));
    }
    for (const [index, detail, label, model, harness] of systems) {
      if (!get('A3.T4')[index][0].startsWith(label)) throw new Error('HugAgent configuration changed');
      const row = begin(model, index === 6 ? 'High' : undefined, harness);
      full(row, 'A3.T4', index);
      const domainsData = [...samples('A3.T5', detail), ...samples('A3.T6', detail - 1)];
      const topics = ['bsiAcc', 'bduAcc', 'bduMae', 'detection', 'direction', 'bduDirAcc'];
      domainsData.forEach((v, i) => add(row, topics[Math.floor(i / 3)] + domains[i % 3], v));
      if (label !== 'Qwen-plus') diagnostics(row, id => get(id).find(r => r[0] === label)!);
      fixed.set(harness ?? model, row);
    }
    for (const [i, name] of ['RAG', 'RAG-FC'].entries()) {
      full(begin(qwen, undefined, name + ' (dense retrieval)', 3), 'A23.T26', 2 + 2 * i);
    }
    for (const [i, key] of ['RAG', 'RAG-FC', qwen].entries()) full(fixed.get(key)!, 'A23.T26', 1 + 2 * i, 'Table26');
    const group = (r: Run, grid: string[][], column: number, transfer = false) => {
      context.forEach((key, i) => {
        const end = 6 + i * 5;
        add(r, key, variation(grid[end][column]));
        domains.forEach((d, j) => add(r, key + (transfer ? 'Transfer' : '') + d, variation(grid[end - 3 + j][column]), 'Table10'));
      });
    };
    for (const [i, model] of [gpt, qwen].entries()) {
      const person = begin(model, 'Cross-person context');
      const index = 2 + 2 * i;
      full(person, 'A3.T11', index);
      base.slice(0, 3).forEach((k, m) => {
        domains.forEach((d, n) => add(person, k + d, variation(get('A3.T14')[2 + n + 5 * m][4 - i])));
      });
      const none = begin(model, 'No context');
      full(none, 'A3.T8', index);
      group(none, get('A3.T12'), index);
      group(begin(model, 'Cross-domain context'), get('A3.T7'), index, true);
    }
    for (const [i, model] of [gpt, gemini, qwen].entries()) {
      [5, 10, 20].forEach((n, j) => {
        const r = n === 20 ? fixed.get(model)! : begin(model, n + ' question-answer pairs');
        group(r, get('A3.T10'), 2 + 3 * i + j);
      });
    }
    if (output.length !== 30 || output.some(r => !Number.isFinite(r.score) || !Object.values(r.metrics).every(Number.isFinite))) {
      throw new Error('Incomplete HugAgent results');
    }
    return output;
  },
} satisfies Leaderboard;
