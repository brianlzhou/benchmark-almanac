// Table 2 reports three runs over 510 Test episodes. The live ranking uses Test-Mini.
import type { MeasureTable } from '../../src/lib/measure-tables.ts';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2606.18239';
const rate = (cell: string) => {
  // The accessible HTML repeats the deviation as TeX after its visual rendering.
  const pair = cell.match(/^(\d+(?:\.\d+)?)\s+±\s+(\d+(?:\.\d+)?)(?:\s+\\pm\s+\2)?$/);
  if (!pair || +pair[1] > 100 || +pair[2] > 100) throw new Error('Invalid EBench measurement');
  return [+pair[1], +pair[2]];
};
function retention(cell: string) {
  if (!/^\d+(?:\.\d+)?$/.test(cell)) throw new Error('Invalid EBench retention');
  return Number(cell);
}
export function parseEBenchHeadline(html: string) {
  const t = tables(html).find(t => t[0]?.some(c => c.text === 'Val-Train'));
  if (!t || t.length !== 6 || t[0].map(c => c.text).join('|') !== 'Model|Val-Train|Val-Unseen|Test|Retention'
    || t[1].map(c => c.text).join('|') !== 'SR|Score|SR|Score|SR|Score|SR|Score')
    throw new Error('Review EBench paper Test table');
  const expected = ['XVLA', 'InternVLA-A1', 'π0', 'π0.5'];
  return t.slice(2).map((r, i) => {
    const model = r[0].text.replace(/\s+(?:Zheng|Cai|Black|Intelligence).*$/, '').replace(/^π\s*([\d.]+)\s+\\pi_.+$/, 'π$1');
    if (r.length !== 9 || model !== expected[i]) throw new Error('Review EBench paper model');
    const [[valTrain, valTrainSD], [trainPartial, trainPartialSD], [valUnseen, valUnseenSD],
      [unseenPartial, unseenPartialSD], [score, testSD], [partialScore, partialSD]] = r.slice(1, 7).map(c => rate(c.text));
    return { model, score, trials: 3, metrics: { partialScore, testSD, partialSD, valTrain, valTrainSD,
      trainPartial, trainPartialSD, valUnseen, valUnseenSD, unseenPartial, unseenPartialSD,
      retention: retention(r[7].text), partialRetention: retention(r[8].text) } };
  });
}

// Table 3 gives one decimal place for both EBench rates and reports gains only for pretrained checkpoints.
// Parse tenths so a rounded or misplaced gain cannot silently change the comparison.
function comparisonCell(value: string, pretrained: boolean) {
  const m = /^(\d{1,3}\.\d)(?: \(\+(\d{1,3}\.\d)\))?$/.exec(value);
  if (!m || Number(m[1]) > 100 || Boolean(m[2]) !== pretrained) throw new Error('Review EBench Table 3 measurement');
  return { score: Number(m[1]), gain: m[2] ? Number(m[2]) : null };
}

function pretraining(html: string, resolve: (name: string) => string | undefined, retrieved: string): MeasureTable {
  const article = text(html);
  const figures = [...html.matchAll(/<figure\b[^>]*\bid="S7\.T3"[^>]*>[\s\S]*?<\/figure>/gi)];
  const study = figures.length === 1 ? tables(figures[0][0]) : [];
  const t = study[0];
  if (study.length !== 1 || t.length !== 8 ||
      t[0].map(c => c.text).join('|') !== 'Model|Pretrain|EBench- Test (SR)|EBench- Test (Score)|LIBERO-Avg|RoboTwin 2.0-Hard' ||
      !/one model checkpoint to solve all 26 tasks/.test(article) || !/The Test split comprises 510(?: 510)? episodes/.test(article) ||
      !article.includes('the released checkpoint fine-tuned on the benchmark') || !article.includes('initialize the same architecture randomly') ||
      !article.includes('Fast-WAM has no released pretrained checkpoint'))
    throw new Error('Review EBench Table 3 scope');

  const labels = ['XVLA', 'π0', 'π0.5', 'Fast-WAM', 'XVLA', 'π0', 'π0.5'];
  const rows: MeasureTable['rows'] = [];
  for (const [i, cells] of t.slice(1).entries()) {
    const pretrained = i >= 4;
    const label = cells[0]?.text.replace(/ \( \w+ et al\., \d{4} \)$/, '').replace(/^π ([\d.]+) \\pi_\{\1\}$/, 'π$1');
    if (cells.length !== 6 || label !== labels[i] || cells[1].text !== (pretrained ? '✓' : '× \\times'))
      throw new Error('Review EBench Table 3 architecture or training regime');
    // The other two columns cover different benchmarks, including a π0 variant with a different backbone.
    const measures = cells.slice(2, 4).map(c => comparisonCell(c.text, pretrained));
    if (pretrained) {
      const baseline = rows[i - 4];
      if (baseline.label !== label || measures.some(({ score, gain }, j) =>
        Math.round(score * 10) - Math.round(baseline.values[j]! * 10) !== Math.round(gain! * 10)))
        throw new Error('Review EBench Table 3 gain');
    }
    // A randomly initialized architecture is not the released model with that name.
    const model = pretrained ? resolve(label) : undefined;
    rows.push({ label, ...(model ? { model } : {}), setting: pretrained ? 'Fine-tuned pretrained checkpoint' : 'Trained from scratch',
      values: [measures[0].score, measures[1].score, measures[0].gain, measures[1].gain] });
  }
  return {
    key: 'pretraining', title: 'EBench Test scores with and without pretraining', source: feed + '#S7.T3', retrieved,
    locator: 'Section 7, Table 3, EBench-Test (SR) and EBench-Test (Score).',
    condition: 'The Test split has 510 episodes across 26 tasks. The authors trained each architecture on the EBench training split. Each gain compares two initializations of the same architecture.',
    note: 'Table 3 gives pretrained XVLA a partial score of 38.7%. Table 2 gives 37.5%. The authors do not explain the difference. Fast-WAM has no pretrained counterpart.',
    columns: [
      { name: 'Success rate', definition: 'Share of successful Test episodes.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Partial score', definition: 'Continuous task progress on Test, including partial credit.', unit: '%', better: 'higher', kind: 'score' },
      { name: 'Success rate gain', definition: 'Published increase in success rate over training from scratch.', unit: 'percentage points', better: null, kind: 'stat' },
      { name: 'Partial score gain', definition: 'Published increase in partial score over training from scratch.', unit: 'percentage points', better: null, kind: 'stat' },
    ],
    rows,
  };
}

export function parseEBench(html: string, resolve: (name: string) => string | undefined, retrieved: string) {
  const rows = parseEBenchHeadline(html);
  const study = pretraining(html, resolve, retrieved);
  // The paper reports different partial scores for XVLA. Keep the two datasets separate.
  if (rows[0].metrics.partialScore !== 37.5 || study.rows[4].values[1] !== 38.7)
    throw new Error('Review EBench XVLA partial scores in Tables 2 and 3');
  for (const [i, j] of [[0, 4], [2, 5], [3, 6]]) {
    const [success, partial] = study.rows[j].values;
    if (rows[i].score !== success || (i !== 0 && rows[i].metrics.partialScore !== partial))
      throw new Error('Review EBench checkpoint scores across Tables 2 and 3');
  }
  return { rows, tables: { ebench: [study] } };
}

const board: Leaderboard = {
  benchmark: 'ebench', static: 'paper', url: feed + '#S5.T2', feed,
  terms: 'Public results in Table 2 of the authors’ paper. The arXiv robots policy permits the HTML path.',
  headline: 'The paper reports mean success over three runs on the Test split. Retention divides Test performance by Val-Train performance.',
  aliases: { 'π0': 'pi0', 'π0.5': 'pi0-5' },
  stats: {
    partialScore: { name: 'Partial score', unit: '%', better: 'higher' },
    testSD: { name: 'Test success, standard deviation', unit: '%' },
    partialSD: { name: 'Test partial score, standard deviation', unit: '%' },
    valTrain: { name: 'Val-Train success', unit: '%', better: 'higher' },
    valTrainSD: { name: 'Val-Train success, standard deviation', unit: '%' },
    trainPartial: { name: 'Val-Train partial score', unit: '%', better: 'higher' },
    trainPartialSD: { name: 'Val-Train partial score, standard deviation', unit: '%' },
    valUnseen: { name: 'Val-Unseen success', unit: '%', better: 'higher' },
    valUnseenSD: { name: 'Val-Unseen success, standard deviation', unit: '%' },
    unseenPartial: { name: 'Val-Unseen partial score', unit: '%', better: 'higher' },
    unseenPartialSD: { name: 'Val-Unseen partial score, standard deviation', unit: '%' },
    retention: { name: 'Success retention ratio', unit: 'score' },
    partialRetention: { name: 'Partial score retention ratio', unit: 'score' },
  },
  async fetch() {
    return parseEBenchHeadline(await paperHtml(feed));
  },
  async fetchWithTables(resolve, retrieved) {
    return parseEBench(await paperHtml(feed), resolve, retrieved);
  },
};
export default board;
