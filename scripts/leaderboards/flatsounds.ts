import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
const url = 'https://github.com/Tinglok/flatsounds/blob/HEAD/docs/leaderboard.md';
const feed = 'https://raw.githubusercontent.com/Tinglok/flatsounds/HEAD/docs/leaderboard.md';
const aliases = { 'Cosmos3 Nano': 'cosmos3-nano' };
const split = ['Confidence', 'Net', 'Hit', 'Above', 'Perfect', 'Clap'];
const measures = ['Attack', 'Decay', 'F0', 'Centroid', 'Flux', 'Rolloff', 'Modulation', 'RT60', 'DRR'];
const labels = ['Attack', 'Decay', 'F0', 'Centroid', 'Flux', 'Rolloff', 'Temporal modulation', 'RT60', 'DRR'];
const single = ['hitF1', 'hitLow', 'hitHigh', 'timing', 'precision', 'coverage'];
const summary =
  '| Model | Caption | Physics Confidence ↑ | Physics Net Confidence ↑ | Single Hit F1 ↑ | Single Timing Error (ms) ↓ |';
const splitHeader =
  '| Model | Caption | Confidence ↑ | Net Confidence ↑ | Hit Coverage (%) ↑ | Above Chance (%) ↑ | Perfect Align (%) ↑ | CLAP ↑ |';
const verified =
  '| Model | Caption | Attack (53) | Decay (119) | F0 (85) | Centroid (157) | Flux (37) | Rolloff (67) | Temp. Mod. (26) | RT60 (110) | DRR (70) | Overall |';
const historical =
  '| Model | Caption | Attack (91) | Decay (94) | F0 (69) | Centroid (171) | Flux (43) | Rolloff (64) | Temp. Mod. (19) | RT60 (35) | DRR (31) | Overall |';
const singleHeader = '| Model | Caption | Hit F1 ↑ | Timing Error (ms) ↓ | Precision (%) ↑ | Coverage (%) ↑ |';
const heads = [summary, splitHeader, verified, splitHeader, historical, singleHeader];
const captions = new Map([
  ['✓', 'Video and caption'],
  ['✗', 'Video only'],
  ['–', 'No text input'],
]);
const pct = (x: number) => Number((100 * x).toFixed(9));
function expect(v: unknown, name: string): asserts v {
  if (!v) throw new Error('FlatSounds ' + name + ' changed');
}
function readNum(s: string, min = 0, max = 1) {
  expect(/^[+-]?\d+(?:\.\d+)?$/.test(s), 'number');
  const v = Number(s);
  expect(Number.isFinite(v) && v >= min && v <= max, 'range');
  return v;
}
type RecordRow = { model: string; caption: string; cells: string[]; paper: string };
function tables(raw: string) {
  expect(
    raw.length < 3000000 &&
      raw.includes('10 seeds per video') &&
      raw.includes('✓ the model also received the caption of each video') &&
      raw.includes('✗ video only, – the model takes no text') &&
      raw.includes('sorted by Physics confidence') &&
      raw.includes('The default test set.') &&
      raw.includes('95% confidence interval'),
    'leaderboard rules',
  );
  const text = raw.replaceAll('\r', '');
  const lines = text.split('\n').map((t) => t.trim());
  const headings = lines.filter((l) => l.startsWith('##'));
  expect(
    headings.join('|') ===
      '## FlatSounds-Physics|### Verified Split|### Paper Split|## FlatSounds-Single|## Submitting Results',
    'split names',
  );
  const bySection: Map<string, RecordRow>[] = [];
  const all = lines.filter((l) => l.startsWith('| Model | Caption |'));
  expect(all.length === heads.length && all.every((s, i) => s === heads[i]), 'headers');
  let index = -1,
    reference = 0;
  for (const line of lines) {
    if (!line.startsWith('|')) continue;
    if (line.startsWith('| Model | Caption |')) {
      index++;
      bySection.push(new Map());
      continue;
    }
    if (/^\|(?:---\|)+$/.test(line)) continue;
    expect(index >= 0 && line.endsWith('|'), 'table boundary');
    const [label, caption, ...cells] = line
      .slice(1, -1)
      .split('|')
      .map((v) => v.trim());
    expect(cells.length === [4, 6, 10, 6, 10, 4][index], 'field count');
    if (index === 5 && label === 'Original recordings' && caption === '') {
      reference++;
      continue;
    }
    const m =
      /^\[([\p{L}\p{N}][\p{L}\p{N} ._+()/-]{0,95})\]\((https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}(?:v\d+)?)\)$/u.exec(
        label,
      );
    expect(
      m &&
        captions.has(caption) &&
        m[1] === m[1].trim() &&
        !/^(?:human|random|oracle|chance|average)$/i.test(m[1]),
      'identity',
    );
    const key = m[1].toLowerCase() + '\n' + caption;
    expect(!bySection[index].has(key), 'duplicate model or caption');
    bySection[index].set(key, { model: m[1], caption, cells, paper: m[2] });
  }
  expect(
    reference === 1 && bySection[0].size >= 20 && bySection.every((t) => t.size === bySection[0].size),
    'coverage',
  );
  return bySection;
}
export function readFlatSounds(text: string): LeaderboardRow[] {
  const data = tables(text);
  const rows: LeaderboardRow[] = [];
  for (const [key, item] of data[0]) {
    const ts = data.map((t) => t.get(key));
    const cells = ts.map((r) => {
      expect(r && item.model === r.model && item.caption === r.caption && r.paper === item.paper, 'matching row');
      return r.cells;
    });
    const values: Record<string, number> = {};
    for (const [prefix, index] of [
      ['verified', 1],
      ['paper', 3],
    ] as const) {
      const fields = cells[index],
        details = cells[index + 1];
      const [overall, net, hit, above, perfect, clap] = [
        readNum(fields[0]),
        readNum(fields[1], -1),
        readNum(fields[2], 0, 100),
        readNum(fields[3], -100, 100),
        readNum(fields[4], 0, 100),
        readNum(fields[5], -1),
      ];
      const v = [pct(overall), pct(net), hit, above, perfect, clap];
      split.forEach((x, i) => (values[prefix + x] = v[i]));
      measures.forEach((m, i) => (values[prefix + m] = pct(readNum(details[i]))));
      const duplicate = /^\*\*(\d+\.\d+)\*\*$/.exec(details[9]);
      expect(duplicate && readNum(duplicate[1]) === overall, 'per-case confidence');
    }
    const interval = /^(\d+\.\d+) \[(\d+\.\d+), (\d+\.\d+)\]$/.exec(cells[5][0]);
    expect(interval, 'F1 interval');
    const [f, lo, hi] = interval.slice(1).map((v) => readNum(v));
    expect(lo <= f && f <= hi, 'interval order');
    const singleValues = [
      pct(f),
      pct(lo),
      pct(hi),
      readNum(cells[5][1], 0, 1e7),
      readNum(cells[5][2], 0, 100),
      readNum(cells[5][3], 0, 100),
    ];
    single.forEach((k, i) => (values[k] = singleValues[i]));
    const checks = [
      pct(readNum(cells[0][0])),
      pct(readNum(cells[0][1], -1)),
      pct(readNum(cells[0][2])),
      readNum(cells[0][3], 0, 1e7),
    ];
    expect(
      checks.every(
        (n, i) => n === [values.verifiedConfidence, values.verifiedNet, values.hitF1, values.timing][i],
      ),
      'summary consistency',
    );
    const display = Object.hasOwn(aliases, item.model) ? item.model : item.model + ' (FlatSounds)';
    rows.push({
      model: display,
      setting: captions.get(item.caption) + ' · 10 seeds',
      trials: 10,
      score: values.verifiedConfidence,
      metrics: values,
      link: url,
    });
  }
  return rows;
}
const stats: Record<string, BoardStat> = {};
function stat(k: string, n: string, u = '%', lower = false) {
  stats[k] = { name: n, unit: u, better: lower ? 'lower' : 'higher' };
}
for (const prefix of ['verified', 'paper']) {
  const name = prefix === 'verified' ? 'Verified' : 'Paper';
  split.forEach((k, i) =>
    stat(
      prefix + k,
      name +
        ' · ' +
        ['confidence', 'net confidence', 'hit coverage', 'above chance', 'perfect alignment', 'CLAP'][i],
      i === 5 ? 'score' : '%',
    ),
  );
  measures.forEach((m, i) => stat(prefix + m, name + ' · ' + labels[i] + ' confidence'));
}
single.forEach((k, i) =>
  stat(
    k,
    'Single · ' +
      ['hit F1', 'hit F1 lower bound (95%)', 'hit F1 upper bound (95%)', 'timing error', 'precision', 'coverage'][
        i
      ],
    i === 3 ? 'ms' : '%',
    i === 3,
  ),
);
const board: Leaderboard = {
  benchmark: 'flatsounds',
  url,
  feed,
  aliases,
  stats,
  terms:
    'The authors publish these results in the project’s public leaderboard and define the measurements in docs/metrics.md.',
  headline:
    'The authors sort the joint leaderboard by confidence on the verified Physics split. We show it as a percentage. Single hit F1 and timing error stay separate. Each model uses ten seeds per video.',
  async fetch() {
    return readFlatSounds(await fetchText(feed));
  },
};
export default board;
