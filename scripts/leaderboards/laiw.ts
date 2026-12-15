// The authors' Total Score combines the three capability levels. Use the printed value,
// since averaging already rounded cells would change some totals.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://raw.githubusercontent.com/Dai-shen/LAiW/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'laiw',
  url: 'https://github.com/Dai-shen/LAiW#scores-for-llms',
  feed,
  terms: 'The authors state that LAiW is for academic and educational purposes in the project disclaimer.',
  headline: 'The authors average the three capability scores across 14 legal tasks that use F1, ROUGE and entity extraction accuracy.',
  parts: {
    bir: { name: 'Basic Information Retrieval', group: 'Capability' },
    lfi: { name: 'Legal Foundation Inference', group: 'Capability' },
    cla: { name: 'Complex Legal Application', group: 'Capability' },
  },
  async fetch() {
    const source = await fetchText(feed);
    const data = scoredTable(markdownTables(source), 'Model|Size|Model Domain|Total Score|BIR|LFI|CLA|Base Model');
    // Only read links from the Model cell. Base Model links elsewhere in the same row name different checkpoints.
    const checkpoints = new Map<string, string>();
    for (const m of source.matchAll(/^\|\s*\[([^\]]+)\]\(https:\/\/huggingface\.co\/[^/\s]+\/([\w.-]+)\)\s*\|\s*(\d+(?:\.\d+)?B)\s*\|/gm)) {
      const key = m[1] + '-' + m[3];
      if (checkpoints.has(key)) throw new Error('Duplicate LAiW model link');
      checkpoints.set(key, m[2]);
    }
    return checkedRows(data.map(([name, size, , total, bir, lfi, cla]) => {
      if (!name || !/^(?:-|\d+(?:\.\d+)?B)$/.test(size)) throw new Error('LAiW model or size changed');
      // Size distinguishes two pairs of labels. The base model is a parent checkpoint, not an ensemble member.
      const label = name + '-' + size;
      const model = size === '-' ? guardFrontierSnapshot(name) : checkpoints.get(label) ?? label;
      return {
        model, score: value(total, 100), params: size === '-' ? undefined : Number(size.slice(0, -1)),
        metrics: { bir: value(bir, 100), lfi: value(lfi, 100), cla: value(cla, 100) },
      };
    }), 18, 'LAiW');
  },
};
export default board;
