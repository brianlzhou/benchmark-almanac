// The post-December 2019 data use a 70/30 split. Each entry links to a named training system.
// Imagewoof and Imagewang share the page but use different data.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const extended = 'https://raw.githubusercontent.com/fastai/imagenette/HEAD/noisy_labels/extended_lb.csv';
const baseline = 'https://github.com/tmabraham/noisy_imagenette/blob/main/baseline/baseline-01-18-2021.md';

const board: Leaderboard = {
  benchmark: 'imagenette',
  url: 'https://github.com/fastai/imagenette#imagenette-leaderboard',
  feed: 'https://raw.githubusercontent.com/fastai/imagenette/HEAD/README.md',
  terms: 'fast.ai publishes entries and links to the training recipes in its public Imagenette repository.',
  headline: 'Top-1 validation accuracy for Imagenette on the 70/30 split. Each entry gives its image size and training budget.',
  stats: {
    std: { name: 'Standard deviation', unit: '%', note: 'Variation in accuracy across SESEMI runs, in percentage points.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await fetchText(this.feed);
    if (!text.includes('70/30 train/valid')) throw new Error('Check the Imagenette release');
    const section = text.split(/^### Imagenette Leaderboard\s*$/m)[1]?.split(/^### /m)[0] ?? '';
    const [table] = markdownTables(section);
    const lines = section.split(/\r?\n/).filter(l => /^\|\s*\d/.test(l));
    if (table?.[0]?.join('|') !== 'Size (px)|Epochs|URL|Accuracy|# Runs' || table.length < 13 ||
        lines.length !== table.length - 1) throw new Error('Missing Imagenette leaderboard');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = table.slice(1).map(([size, epochs, model, accuracy, runs], index) => {
      const link = lines[index].match(/\]\((https:\/\/[^\s)]+)\)/)?.[1];
      const trials = runs?.match(/^(\d+)(?:,\s*mean)?$/);
      const score = accuracy?.match(/^(\d+(?:\.\d+)?)%$/);
      if (!link || !model || !score || Number(score[1]) > 100 || !trials || Number(trials[1]) < 1 ||
          !/^\d+$/.test(size) || !/^\d+$/.test(epochs)) throw new Error('Changed Imagenette entry');
      const setting = size + ' px, ' + epochs + ' epochs';
      if (seen.has(setting + model)) throw new Error('Duplicate Imagenette entry');
      seen.add(setting + model);
      return { model, score: Number(score[1]), setting, link, trials: Number(trials[1]) };
    });

    // Only training labels change. The expanded table also includes Imagewoof.
    const baselines = new Map<string, number>();
    for (const r of parseCsv(await fetchText(extended))) {
      if (r.imagewoof === '1') continue;
      if (r.imagewoof !== '0' || !/^(1|5|25|50)$/.test(r.pct_noise) ||
          !/^(128|192|256)$/.test(r.size) || !/^(5|20|80|200)$/.test(r.epochs) ||
          !/^0\.\d{1,6}$/.test(r.accuracy)) throw new Error('Changed noisy Imagenette baseline');
      const key = [r.pct_noise, r.size, r.epochs].join('/');
      if (baselines.has(key)) throw new Error('Duplicate noisy Imagenette baseline');
      const score = Math.round(Number(r.accuracy) * 1e6) / 1e4;
      baselines.set(key, score);
      rows.push({ model: 'xse_resnext50 (noisy Imagenette baseline)', score, trials: 1, link: baseline,
        setting: r.size + ' px, ' + r.epochs + ' epochs, ' + r.pct_noise + '% training label noise, Ranger, FP16, seed 999' });
    }
    if (baselines.size !== 48) throw new Error('Incomplete extended Imagenette scores');

    // Cross-check the rounded baseline entries in the README and add only distinct systems.
    for (const noise of ['5', '50']) {
      const heading = '### Imagenette w/Label Noise = ' + noise + '%';
      const body = text.split(heading)[1]?.split(/^### /m)[0] ?? '';
      const entries = body.split(/\r?\n/).filter(line => /^\d+\s*\|/.test(line));
      const variants = new Set<string>();
      for (const line of entries) {
        const [size, epochs, url, acc, runs] = line.split('|').map(c => c.trim());
        const key = [noise, size, epochs].join('/');
        const link = url?.match(/^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/);
        const score = acc?.match(/^(\d+\.\d+)%\s*(?:&pm;\s*(\d+\.\d+))?$/);
        if (variants.has(key) || !baselines.has(key) || !link || !score || +score[1] > 100) {
          throw new Error('Changed Imagenette noise results');
        }
        variants.add(key);
        if (link[1] === 'baseline') {
          if (link[2] !== baseline || runs !== '1' || score[2] || Math.abs(baselines.get(key)! - +score[1]) > 0.005001) {
            throw new Error('Imagenette baseline conflict');
          }
          continue;
        }
        const count = runs.match(/^(\d+),mean&pm;std$/);
        if (link[1] !== 'SESEMI' || !count || !score[2] || +count[1] < 2) throw new Error('Changed SESEMI result');
        rows.push({ model: link[1], link: link[2], score: +score[1], trials: +count[1], metrics: { std: +score[2] },
          setting: size + ' px, ' + epochs + ' epochs, ' + noise + '% training label noise' });
      }
      if (variants.size !== 12) throw new Error('Incomplete Imagenette noise table');
    }
    return rows;
  },
};
export default board;
