// The README separates QA correctness from the independent retrieval MRR experiment.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { readScore, resultCells, scoreColumns } from '../lib/boards/project-score-columns.ts';

const feed = 'https://raw.githubusercontent.com/kenchan0226/multimodal-docs-public/HEAD/README.md';
const parts = { text: 'Text', figure: 'Figure', table: 'Table' };

const board: Leaderboard = {
  benchmark: 'm-longdoc',
  url: 'https://github.com/kenchan0226/multimodal-docs-public#key-results-from-paper',
  feed,
  static: 'paper',
  terms: 'The authors reproduce the paper results in their public M-LongDoc README without separate score reuse terms.',
  headline: 'The authors report answer correctness on a 1 to 5 scale across all 851 validated test questions.',
  parts,
  async fetch() {
    const source = await fetchText(feed);
    const section = source.split('**QA Correctness (1-5, 851 validated test questions)**:')[1]?.split('## Citation')[0];
    if (!section || !source.includes('Our automated evaluation framework') || source.split('**QA Correctness').length !== 2) throw new Error('M-LongDoc validated QA table missing');
    const data = resultCells(markdownTables(section), ['Model|Text|Figure|Table|All'], 'M-LongDoc');
    // Read the exact checkpoints from the identification note immediately following the table.
    const note = section.split('*Model identifiers: ')[1] ?? '';
    const models = new Map([...note.matchAll(/(?:^|, )([^,]+?) \(\x60([^\x60]+)\x60\)/g)].map(m => [m[1], m[2]]));
    if (models.size !== 3 || !note.includes('Qwen2-VL-7B fine-tuned with LoRA rank 64 on 10,070 training QA pairs'))
      throw new Error('M-LongDoc model identifiers changed');
    for (const [name, checkpoint] of [
      ['GPT-4o', 'gpt-4o-2024-05-13'], ['Claude 3.5 Sonnet', 'claude-3-5-sonnet-20240620'],
      ['Gemini 1.5 Pro', 'gemini-1.5-pro-002'],
    ]) {
      if (models.get(name) !== checkpoint || !data.some(r => r[0] === name))
        throw new Error('Check M-LongDoc checkpoint for ' + name);
    }
    return checkedRows(data.map(([name, ...values]) => ({
      model: models.get(name) ?? guardFrontierSnapshot(name),
      ...(name === 'Qwen2-VL-7B (fine-tuned)' ? { setting: 'LoRA rank 64 on 10,070 training QA pairs' } : {}),
      score: readScore(values[3], 5, 1),
      metrics: scoreColumns(Object.keys(parts), values.slice(0, -1), 5, 1),
    })), 7, 'M-LongDoc');
  },
};
export default board;
