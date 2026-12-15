import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, checked } from '../lib/boards/project-site-tables.ts';
import { jsonAfter, text } from '../lib/html.ts';
import { parseHumanDate } from '../lib/boards/lb-sa-html-util.ts';

const feed = 'https://adversarialglue.github.io/';
const tasks = ['SST-2', 'QQP', 'QNLI', 'RTE', 'MNLI-m', 'MNLI-mm'];
const groups = ['GLUE Dev', 'AdvGLUE Word', 'AdvGLUE Sentence', 'AdvGLUE Human', 'AdvGLUE Overall'];
const codes = ['dev', 'word', 'sentence', 'human', 'overall'];
const taskKeys = ['sst2', 'qqp', 'qnli', 'rte', 'mnliM', 'mnliMM'];
// The six detailed plots put both MNLI splits before QNLI and RTE.
const detailed = [
  'The Stanford Sentiment Treebank (SST-2)', 'Quora Question Pairs (QQP)', 'MultiNLI (MNLI) matched',
  'MultiNLI (MNLI) mismatched', 'Question NLI (QNLI)', 'Recognizing Textual Entailment (RTE)',
];
const order = [0, 1, 4, 5, 2, 3];

interface Trace {
  type: string; xaxis: string; x: (number | null)[]; y: string[]; text?: string[];
}

// Plotly draws each value alongside a second bar for the remainder to 100.
// Read only the labeled values. The site encodes missing values as null with a “nan” label.
function details(page: string, name: string, parts: Record<string, BoardPart>, stats: Record<string, BoardStat>) {
  if (!page.includes('<h1>Performance of ' + name + ' on AdvGLUE</h1>')) throw new Error('Wrong AdvGLUE submission');
  const plots = page.split('Plotly.newPlot(').slice(1);
  if (plots.length !== 7) throw new Error('AdvGLUE plots changed');
  const metrics: Record<string, number> = {};
  const record = (key: string, v: number | null, label: string, group: string, dev = false) => {
    if (v === null) return;
    if (!Number.isFinite(v) || v < 0 || v > 100 || key in metrics) throw new Error('Invalid AdvGLUE metric ' + key);
    metrics[key] = v;
    if (dev) stats[key] = { name: group + ' · ' + label, unit: '%', better: 'higher' };
    else parts[key] = { name: label, group };
  };
  for (const [j, plot] of plots.entries()) {
    const traces = jsonAfter<Trace[]>(plot, '",');
    const annotations = jsonAfter<{ text: string }[]>(plot, '"annotations":').map((a) => a.text);
    if (j === 0) {
      if (annotations.join('|') !== [...groups, ...tasks].join('|') || traces.length !== 60)
        throw new Error('Changed AdvGLUE overview');
    } else {
      const heading = plots[j - 1].match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
      const task = tasks[order[j - 1]];
      const expected = ['Adversarial Acc'];
      if (task === 'QQP') expected.push('Adversarial F1');
      expected.push('Word', 'Sentence');
      if (task !== 'RTE' && task !== 'MNLI-m') expected.push('Human');
      if (!heading || text(heading[1]) !== detailed[j - 1] || annotations.join('|') !== expected.join('|'))
        throw new Error('Changed AdvGLUE task order');
    }
    const bars = traces.filter((t) => t.text);
    if (bars.length * 2 !== traces.length) throw new Error('Check AdvGLUE bar pairs');
    for (const [k, bar] of bars.entries()) {
      if (bar.type !== 'bar' || bar.xaxis !== (k ? 'x' + (k + 1) : 'x') ||
          bar.x.length !== bar.y.length || bar.x.length !== bar.text!.length) throw new Error('Changed AdvGLUE bars');
      const remainder = traces[k * 2 + 1];
      if (traces[k * 2] !== bar || remainder.type !== 'bar' || remainder.xaxis !== bar.xaxis ||
          remainder.x.length !== bar.x.length || remainder.y.join('|') !== bar.y.join('|'))
        throw new Error('Changed AdvGLUE bar pairs');
      const index = j ? order[j - 1] : Math.floor(k / groups.length);
      const task = tasks[index];
      for (const [p, v] of bar.x.entries()) {
        const axis = bar.y[p].trim();
        const f1 = j ? task === 'QQP' && k % 2 === 1 : p === 1;
        const key = taskKeys[index] + (f1 ? 'F1' : '');
        const label = task + (f1 ? ' F1' : ' accuracy');
        if ((v === null) !== (bar.text![p] === 'nan')) throw new Error('Check AdvGLUE nulls');
        if (v !== null) {
          const caption = Number(bar.text![p]);
          const rest = remainder.x[p];
          if (!Number.isFinite(caption) || Math.abs(v - caption) > 0.050000001 ||
              rest === null || Math.abs(v + rest - 100) > 1e-8)
            throw new Error('Inconsistent AdvGLUE bar value');
        }
        if (!j) {
          if (axis !== (f1 ? 'F1' : 'Accuracy') || bar.x.length !== (task === 'QQP' ? 2 : 1))
            throw new Error('Changed AdvGLUE metric labels');
          const g = k % groups.length;
          record(key + '_' + codes[g], v, label, groups[g], g === 0);
        } else {
          if (!/^[A-Za-z]+$/.test(axis) || (f1 && annotations[1] !== 'Adversarial F1'))
            throw new Error('Changed AdvGLUE detail labels');
          record(key + '_' + axis, v, axis, label);
        }
      }
    }
  }
  if (Object.keys(metrics).length !== 87) throw new Error('Incomplete AdvGLUE submission');
  return metrics;
}

const board: Leaderboard = {
  benchmark: 'advglue', url: feed, feed,
  terms: 'The authors publish this results table and the per-submission plots on their public project site. The site terms apply.',
  headline: 'The AdvGLUE leaderboard reports the adversarial score as a fraction. The table shows it as a percentage.',
  async fetch() {
    const data = siteTable(await fetchText(feed), 'Rank|Model|Score');
    const rows: LeaderboardRow[] = [];
    const parts: Record<string, BoardPart> = {}, stats: Record<string, BoardStat> = {};
    for (const [rank, entry, result] of data) {
      const name = text(entry.html.split(/<p\b/i)[0]);
      const href = entry.html.match(/href="([^"]+)"/i)?.[1];
      const submitter = text(entry.html.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '');
      const mode = name.match(/\s+\((single(?: model)?|ensemble)\)$/i);
      if (!href || !/^\/models\/[^/?#\\]+\.html$/.test(href)) throw new Error('Check AdvGLUE submission link');
      const link = new URL(href, feed).href;
      if (link !== feed + 'models/' + encodeURIComponent(name) + '.html') throw new Error('Unexpected AdvGLUE result URL');
      // Read one result page at a time, with a pause between pages on this host.
      await new Promise((resolve) => setTimeout(resolve, 500));
      const metrics = details(await fetchText(link), name, parts, stats);
      rows.push({
        model: name.slice(0, mode?.index), setting: mode?.[1], score: Number((value(result.text) * 100).toPrecision(12)),
        submitter, date: parseHumanDate(rank.text.replace(/^\d+\s+/, '')), link, metrics,
      });
    }
    board.parts = parts;
    board.stats = stats;
    return checked(rows, 0, 100);
  },
};
export default board;
