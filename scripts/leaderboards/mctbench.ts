import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { billions, checkModel, percentage, readmeBoard } from '../lib/boards/indexed-project-tables-w51.ts';

const feed = 'https://raw.githubusercontent.com/xfey/MCTBench/HEAD/README.md';

const board: Leaderboard = {
  benchmark: 'mctbench',
  url: 'https://github.com/xfey/MCTBench#leaderboard',
  feed,
  terms: 'The MCTBench authors publish the table in their public README and cite CC BY-NC 4.0 under License.',
  headline: 'The authors report the All score across perception, reasoning and content creation on 8.5k question-answer pairs.',
  parts: {
    perception: { name: 'Perception', group: 'Task' },
    reasoning: { name: 'Reasoning', group: 'Task' },
    creation: { name: 'Content-Creation', group: 'Task' },
    choice: { name: 'Multiple-Choice', group: 'Question format' },
    cognition: { name: 'Cognition (R+C)', group: 'Task combination' },
  },
  async fetch() {
    const md = await fetchText(feed);
    if (!/^# MCTBench\s*$/m.test(md) || !md.includes('MCTBench: Multimodal Cognition towards Text-Rich Visual Scenes Benchmark') ||
        !md.includes('5.3k text-rich images and 8.5k rigorously annotated question-answer pairs')) {
      throw new Error('Unexpected MCTBench edition');
    }
    const data = readmeBoard(md, 'Leaderboard', 'Model|Params|Perception|Reasoning|Content-Creation|Multiple-Choice|Cognition (R+C)|All');
    if (data.length !== 18) throw new Error('Check MCTBench model roster');
    const rows = data.map(([name, size, ...cells]) => {
      const params = billions(size);
      checkModel(name);
      if ((params === undefined) !== ['GPT-4V', 'Gemini-Pro'].includes(name)) throw new Error('Unexpected MCTBench model size');
      // Use the authors' size column to distinguish checkpoints. The table does not
      // specify a Chat variant for CogVLM or Deepseek-VL, or a dated Gemini release.
      let model = guardFrontierSnapshot(name);
      if (name === 'Gemini-Pro') model += ' (snapshot unspecified)';
      if (name === 'Deepseek-VL' || name === 'CogVLM') model += ' (variant unspecified)';
      // In particular, CogAgent is labeled 34B here, unlike the 18B catalog entry.
      if (params && ['LLaVA-NeXT', 'LLaVA-1.5', 'Yi-VL', 'Mini-Gemini', 'Sharegpt4V', 'CogAgent'].includes(name)) model += '-' + size;
      const [perception, reasoning, creation, choice, cognition, score] = cells.map(percentage);
      return { model, params, score, metrics: { perception, reasoning, creation, choice, cognition } };
    });
    return checkedRows(rows, 18, 'MCTBench');
  },
};
export default board;
