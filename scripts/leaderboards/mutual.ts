// The authors' site accepts submissions. The paper gives additional
// systems and split metrics. Percentages use the published fractions × 100.
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://nealcly.github.io/MuTual-leaderboard/';
const paper = 'https://aclanthology.org/2020.acl-main.130/';
const stats: Record<string, BoardStat> = {};
const metrics = ['R1', 'R2', 'MRR', 'devR1', 'devR2', 'devMRR', 'plusR1', 'plusR2', 'plusMRR', 'plusDevR1', 'plusDevR2', 'plusDevMRR'];
const labels = ['Recall at 1', 'Recall at 2', 'Mean reciprocal rank'];
for (const [i, key] of metrics.entries()) {
  if (i === 0) continue;
  const group = ['', 'Development ', 'MuTual plus ', 'MuTual plus development '][Math.floor(i / 3)];
  stats[key] = { name: group + labels[i % 3], unit: '%', better: 'higher' };
}
// Table 3 prints this value. A four-choice test cannot reach it with
// 26.0% recall at one and 49.1% at two. Keep the source discrepancy visible.
stats.MRR.note = 'Table 3 reports 74.3% for Dual LSTM. This exceeds the bound implied by its two recall values.';
// Tables 3 and 4. Each triple is R@1, R@2 and MRR. Table 4 reports
// separately trained MuTual plus results. Its transfer runs stay separate.
const published = new Map<string, number[]>([
  ['Dual LSTM', [26.0, 49.1, 74.3, 26.6, 52.8, 53.8]],
  ['SMN', [29.9, 58.5, 59.5, 27.4, 52.4, 57.5, 26.5, 51.6, 62.7, 26.4, 52.4, 57.8]],
  ['DAM', [24.1, 46.5, 51.8, 23.9, 46.3, 57.5, 27.2, 52.3, 69.5, 26.1, 52.0, 64.5]],
  ['BERT', [64.8, 84.7, 79.5, 65.7, 86.7, 80.3, 51.4, 78.7, 71.5, 51.4, 78.7, 71.5]],
  ['RoBERTa', [71.3, 89.2, 83.6, 69.5, 87.8, 82.4, 62.6, 86.6, 78.7, 62.2, 85.3, 78.2]],
  ['GPT-2', [33.2, 60.2, 58.4, 33.5, 59.5, 58.6, 31.6, 57.4, 56.8, 30.5, 56.5, 56.2]],
  ['GPT-2-FT', [39.2, 67.0, 62.9, 39.8, 64.6, 62.8, 22.6, 61.1, 53.5, 22.6, 57.7, 52.8]],
  ['BERT-MC', [66.7, 87.8, 81.0, 66.1, 87.1, 80.6, 58.0, 79.2, 74.9, 58.6, 79.1, 75.1]],
  ['RoBERTa-MC', [68.6, 88.7, 82.2, 69.3, 88.7, 82.5, 64.3, 84.5, 79.2, 62.1, 83.0, 77.8]],
]);

function percent(s: string) {
  if (!/^(?:0\.\d{3}|1\.000)$/.test(s)) throw new Error('MuTual: unexpected fraction');
  return Math.round(Number(s) * 1000) / 10;
}
function apply(row: LeaderboardRow, values: number[]) {
  values.forEach((n, i) => {
    const current = i === 0 ? row.score : row.metrics![metrics[i]];
    if (current !== undefined && current !== n) throw new Error('MuTual: paper and leaderboard disagree');
    if (i !== 0) row.metrics![metrics[i]] = n;
  });
}
const board: Leaderboard = {
  benchmark: 'mutual', url: feed, feed, stats,
  terms: 'The authors publish the challenge leaderboard. Their ACL 2020 paper at https://aclanthology.org/2020.acl-main.130/ supplies Tables 3 and 4.',
  headline: 'Test recall at one. The site also lists six anonymous submissions without distinct method names. Only named systems appear here. MuTual plus scores are separate metrics.',
  async fetch() {
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const headers = [...html.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map(m => text(m[1]));
    if (headers.join('|') !== '||MuTual|MuTual plus|Rank|Model|R@1|R@2|MRR|R@1|R@2|MRR') {
      throw new Error('MuTual: leaderboard header changed');
    }
    // Missing tr and closing td tags around ranks 17 and 20. Use the
    // eight cell starts for each result and require contiguous ranks.
    const cells = html.split(/<td\b[^>]*>/i).slice(1).map(s => s.split(/<\/td>|<\/tr>/i)[0]);
    if (cells.length % 8 || !text(cells[1]).includes('Human Performance')) throw new Error('MuTual: changed layout');
    const rows = new Map<string, LeaderboardRow>();
    for (let pos = 8; pos < cells.length; pos += 8) {
      const fields = cells.slice(pos, pos + 8);
      const rank = fields[0].match(/<p>(\d+)<\/p>/)?.[1];
      const dateText = text(fields[0].split('</p>')[1] ?? '');
      const model = text(fields[1].split(/<p class="institution">/)[0]);
      if (Number(rank) !== pos / 8 || !model || !/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(dateText)) {
        throw new Error('MuTual: invalid rank, name or date');
      }
      const values = fields.slice(2, 5).map(text).map(percent);
      const extra = fields.slice(5).map(text);
      if (!extra.every(s => s === '-')) values.push(...extra.map(percent));
      if (model === 'Anonymous') continue;
      if (rows.has(model)) throw new Error('MuTual: duplicate method');
      const date = new Date(dateText + ' UTC').toISOString().slice(0, 10);
      const submitter = text(fields[1].match(/<p class="institution">([\s\S]*?)<\/p>/)?.[1] ?? '');
      const link = fields[1].match(/href="(https:\/\/[^"]+)"/)?.[1];
      const row: LeaderboardRow = { model, score: values[0], date, metrics: { R2: values[1], MRR: values[2] }, link };
      if (values.length === 6) Object.assign(row.metrics!, { plusR1: values[3], plusR2: values[4], plusMRR: values[5] });
      if (submitter && submitter !== 'Anonymous') row.submitter = submitter;
      rows.set(model, row);
    }
    for (const model of ['RoBERTa', 'RoBERTa-MC']) {
      if (!rows.has(model)) throw new Error('MuTual: missing shared baseline');
    }
    for (const [model, values] of published) {
      const row = rows.get(model) ?? { model, score: values[0], metrics: {}, link: paper };
      apply(row, values);
      rows.set(model, row);
    }
    return checked([...rows.values()], 24);
  },
};
export default board;
