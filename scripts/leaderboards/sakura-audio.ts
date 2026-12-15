// SAKURA tests multi-hop reasoning. Single-hop results measure attribute extraction separately.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { resultCells, scoreColumns } from '../lib/boards/project-score-columns.ts';

const feed = 'https://raw.githubusercontent.com/ckyang1124/SAKURA/HEAD/README.md';
const fields = ['singleGender', 'gender', 'singleLanguage', 'language', 'singleEmotion', 'emotion', 'singleAnimal', 'animal', 'single', 'score'];
const board: Leaderboard = {
  benchmark: 'sakura-audio',
  url: 'https://github.com/ckyang1124/SAKURA#leaderboard',
  feed,
  terms: 'The SAKURA authors accept leaderboard submissions in their public repository and give no separate license for scores.',
  headline: 'SAKURA uses a language model to judge answers. Average Multi covers multi-hop questions across all four tracks.',
  // As in MMAU. Keep the parameter total from the SAKURA column.
  aliases: { 'Qwen2-Audio-Instruct': 'qwen2-audio-7b-instruct' },
  parts: { gender: 'Gender', language: 'Language', emotion: 'Emotion', animal: 'Animal' },
  stats: {
    single: { name: 'Single-hop average', unit: '%', better: 'higher' },
    singleGender: { name: 'Single-hop gender', unit: '%', better: 'higher' },
    singleLanguage: { name: 'Single-hop language', unit: '%', better: 'higher' },
    singleEmotion: { name: 'Single-hop emotion', unit: '%', better: 'higher' },
    singleAnimal: { name: 'Single-hop animal', unit: '%', better: 'higher' },
  },
  async fetch() {
    const source = await fetchText(feed);
    if (!source.includes('SAKURA uses the LLM-as-a-judge approach for automatic evaluation') ||
        !source.includes('multi-hop reasoning')) throw new Error('Missing SAKURA benchmark or scoring protocol');
    const data = resultCells(markdownTables(source), [
      'Model|Size|Gender||Language||Emotion||Animal||Average|',
      '||Single|Multi|Single|Multi|Single|Multi|Single|Multi|Single|Multi',
    ], 'SAKURA');
    const rows: LeaderboardRow[] = [];
    for (const [name, size, ...columns] of data) {
      // The published GPT-4o Audio average omits Gender. A result must cover all four tracks.
      if (columns.length === fields.length && columns.slice(0, 8).some((v, i) => i % 2 && v === '-')) continue;
      const { score, ...metrics } = scoreColumns(fields, columns);
      if (size !== '-' && !/^\d+(?:\.\d+)?B$/.test(size)) throw new Error('Unexpected SAKURA model size');
      const model = name === 'GPT-4o Audio' ? name + ' (snapshot unspecified)' : guardFrontierSnapshot(name);
      rows.push({ model, score, metrics, ...(size === '-' ? {} : { params: Number(size.slice(0, -1)) }) });
    }
    return checkedRows(rows, 8, 'SAKURA');
  },
};
export default board;
