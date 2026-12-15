// BSC-LT publishes the complete galcola task as MCC. The Galician language
// average and the CoLA results for other languages evaluate different tasks.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const model = 'BSC-LT/ALIA-40b-instruct-2601';
const url = 'https://huggingface.co/' + model;
const gguf = model + '-GGUF';
const ggufUrl = url + '-GGUF';
const terms = 'BSC-LT publishes the evaluation results in its public ALIA model cards on Hugging Face.';

function reading(text: string, quantized: boolean) {
  const license = text.match(/^license: (apache-2[.]0)\s*$/m)?.[1];
  if (!license) throw new Error('Check the ALIA model license');
  const evaluation = text.split(/^## Evaluation\s*$/m)[1]?.split(/^## /m)[0] ?? '';
  if (!text.includes(model.split('/')[1]) || text.includes('base_model_relation: quantized') !== quantized ||
      !evaluation.includes('Language Model Evaluation Harness') ||
      !evaluation.includes('All results reported below correspond to a 0-shot evaluation setting.')) {
    throw new Error('Changed ALIA evaluation protocol');
  }
  const sections = evaluation.split(/^### Galician\s*$/m);
  if (sections.length !== 2) throw new Error('Missing or ambiguous Galician section');
  const tables = markdownTables(sections[1].split(/^### /m)[0]);
  if (tables.length !== 1 || tables[0][0]?.join('|') !== 'task|metric|result') {
    throw new Error('Changed Galician task table');
  }
  const entries = tables[0].filter(([task]) => task === 'galcola');
  if (entries.length !== 1 || entries[0].length !== 3 || entries[0][1] !== 'mcc' ||
      !/^-?(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(entries[0][2])) {
    throw new Error('Missing or invalid GalCoLA MCC');
  }
  const score = Number(entries[0][2]);
  if (quantized) return { score, license };
  const count = text.match(/^\| Total Parameters \| ([\d,]+) \|$/m)?.[1];
  if (!count || !/^\d{1,3}(,\d{3}){3}$/.test(count) || !text.includes('Along with the open weights')) {
    throw new Error('Changed ALIA weight metadata');
  }
  return { score, license, open: true, params: Number(count.replaceAll(',', '')) / 1e9 };
}
const board: Leaderboard = {
  benchmark: 'galcola',
  url: url + '#galician',
  feed: url + '/raw/main/README.md',
  sources: {
    gguf: { name: 'BSC-LT GGUF model card', url: ggufUrl + '#galician', feed: ggufUrl + '/raw/main/README.md', terms },
  },
  terms,
  headline: 'Matthews correlation coefficient on GalCoLA in the zero-shot GalicianBench evaluation, from −1 to 1.',
  async fetch() {
    const settings = { harness: 'lm-evaluation-harness', setting: '0-shot, GalicianBench' };
    const base = reading(await fetchText(this.feed), false);
    const quantized = reading(await fetchText(this.sources!.gguf.feed), true);
    return [
      { model, ...base, ...settings },
      { model: gguf, ...quantized, ...settings, source: 'gguf' },
    ];
  },
};
export default board;
