// BSC's 2601 release publishes distinct standard and quantized model
// evaluations. The CatalanBench definition uses validation for this task,
// which has no public test split. A zero MCC is a real result.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const name = 'ALIA-40b-instruct-2601';
const url = 'https://huggingface.co/BSC-LT/' + name;
const path = '/raw/main/README.md';
const board: Leaderboard = {
  benchmark:'catcola',host:'Barcelona Supercomputing Center',url:url + '#catalan',feed:url + path,static:'paper',
  terms:'BSC-LT publishes both Apache-2.0 model cards and their Catalan evaluation tables on Hugging Face.',
  headline:'Zero-shot Matthews correlation coefficient on the CatCoLA validation split used by CatalanBench. Scores run from −1 to 1.',
  async fetch() {
    const rows: LeaderboardRow[] = [];
    const results: string[] = [];
    for (const suffix of ['', '-GGUF']) {
      const doc = await fetchText(url + suffix + path);
      const evaluation = doc.split('## Evaluation')[1]?.split('### Catalan')[0];
      const section = doc.split('### Catalan')[1]?.split('\n#')[0] ?? '';
      const entries = markdownTables(section).find(t => t[0].join('|') === 'task|metric|result');
      const matches = entries?.filter(t => t[0] === 'catcola');
      if (!doc.includes('BSC-LT/' + name + suffix) || !doc.includes('license: apache-2.0') ||
          (suffix && !doc.includes('base_model_relation: quantized')) ||
          !evaluation?.includes('Language Model Evaluation Harness') || !evaluation.includes('0-shot evaluation setting') ||
          matches?.length !== 1 || matches[0][1] !== 'mcc' || !/^-?(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(matches[0][2])) {
        throw new Error('Review ALIA CatCoLA evaluation ' + suffix);
      }
      results.push(JSON.stringify(entries));
      rows.push({model:name + suffix,score:Number(matches[0][2]),harness:'Language Model Evaluation Harness',
        setting:'0-shot, CatalanBench' + (suffix ? ', GGUF' : ''),submitter:'BSC-LT',open:true,license:'apache-2.0',
        link:url + suffix + '#catalan'});
    }
    if (results[0] === results[1]) throw new Error('Review identical ALIA evaluation tables');
    return rows;
  },
};
export default board;
