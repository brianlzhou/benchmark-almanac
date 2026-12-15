// FrozenBiLM README lines 103–115, Available checkpoints, MSRVTT-QA column. Lines 63 and 80 identify the Just Ask preprocessing.
import type { Leaderboard } from './types.ts';
import { grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { tables } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/antoyang/FrozenBiLM/main/README.md';

export default {
  benchmark: 'msrvtt-qa',
  url: 'https://github.com/antoyang/FrozenBiLM#available-checkpoints',
  feed,
  host: 'FrozenBiLM, Just Ask, Microsoft GIT and mPLUG authors',
  terms: 'The authors publish their checkpoint tables in public GitHub READMEs. The FrozenBiLM repository identifies Apache 2.0 for the code.',
  headline: 'The authors report MSRVTT-QA answer accuracy as a percentage. Settings distinguish zero-shot and fine-tuned evaluations where specified.',
  async fetch() {
    const md = await fetchText('https://raw.githubusercontent.com/X-PLUG/mPLUG/HEAD/README.md');
    const first = reviewedTable(tables(md).map(grid), 'e1249698b1d17e10793b');
    const firstSizes = reviewedTable(markdownTables(md), '38d2144c7eb028054206');
    const secondTables = markdownTables(await fetchText('https://raw.githubusercontent.com/X-PLUG/mPLUG-2/HEAD/README.md'));
    const second = reviewedTable(secondTables, '08e9044cd6c34e4128bb');
    const secondSizes = reviewedTable(secondTables, 'ef1ef7893d83b3a67737');
    // The first README points MSRVTT-QA to the base configuration. Only the
    // base checkpoint has the ViT-B-16 encoder used in that experiment.
    if (!md.includes('configs/videoqa_msrvtt_mplug_base.yaml') ||
        firstSizes[1][0] !== 'mplug.en.base' || firstSizes[1][5] !== '350M' ||
        secondSizes[1][0] !== second[1][0] || secondSizes[1][6] !== '0.9B') {
      throw Error('Review MSRVTT-QA checkpoint sizes');
    }
    const frozen = reviewedTable(markdownTables(await fetchText(feed)), '11062103107c04c52bd7');
    const link = 'https://github.com/antoyang/just-ask#available-checkpoints';
    const justAsk = reviewedTable(markdownTables(await fetchText('https://raw.githubusercontent.com/antoyang/just-ask/HEAD/README.md')), '7f23d4fca778888b7bad');
    function runs(table: string[][], model: string, page: string) {
      const col = table[0].indexOf('MSRVTT-QA');
      return table.slice(1).flatMap(row => row[col] ? [{
        model,
        setting: 'Training data ' + row[0].replace('HowToVA69M', 'HowToVQA69M'),
        score: numberIn(row[col]),
        link: page,
      }] : []);
    }
    const git = reviewedTable(markdownTables(await fetchText('https://raw.githubusercontent.com/microsoft/GenerativeImage2Text/HEAD/README.md')), '2235d86d3a2fc3418b52');
    const microsoft = git.filter(([name]) => name.endsWith('_MSRVTT_QA')).map(([model, setting, metric]) => ({
      model, setting, score: numberIn(metric.replace(/^acc: /, '')),
      link: 'https://github.com/microsoft/GenerativeImage2Text#inference',
    }));
    return checked([
      ...runs(frozen, 'FrozenBiLM', 'https://github.com/antoyang/FrozenBiLM#available-checkpoints'),
      ...runs(justAsk, 'VQA-T', link),
      ...microsoft,
      { model: first[4][0], params: 0.35, score: numberIn(first[4][2]), setting: 'Zero-shot, ViT-B-16, 480 px', link: 'https://github.com/X-PLUG/mPLUG' },
      { model: second[1][0], params: 0.9, score: numberIn(second[1][2]), setting: 'Fine-tuned for MSRVTT-QA, ViT-L-14, 16 frames at 224 px', link: 'https://github.com/X-PLUG/mPLUG-2' },
    ], 11);
  },
} satisfies Leaderboard;
