// Music table, MagnaTagATune Micro F1 row including the MuQ specialist cell.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { guardFrontierSnapshot, checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Instruct";

const board: Leaderboard = {
  benchmark: "magnatagatune",
  url: feed,
  feed,
  host: "Qwen",
  static: 'paper',
  terms: "Qwen publishes numerical model comparisons on the Apache-2.0 Qwen3-Omni-30B-A3B-Instruct model card.",
  headline: "Micro F1 for music tagging across MagnaTagATune, expressed as a percentage.",
  async fetch(): Promise<LeaderboardRow[]> {
    const grids = tables(await fetchText(feed));
    const table = grids.find(t => t[0]?.[1]?.text === 'Best Specialist Models' &&
      t.some(r => r[0]?.text === 'MagnaTagATune Micro F1'));
    const row = table?.find(r => r[0]?.text === 'MagnaTagATune Micro F1');
    if (!table || !row || table[0].length !== row.length) throw Error('Missing MagnaTagATune micro F1 results');
    const rows = row.slice(1).map(({text}, i) => {
      const cell = text.match(/^(\d+(?:\.\d+)?)(?: \(([^)]+)\))?$/);
      if (!cell || Boolean(cell[2]) !== (i === 0)) throw Error('Specialist or score cell changed');
      const name = cell[2] || table[0][i+1].text;
      const model = name === 'GPT-4o-Audio' ? name + ' (snapshot unspecified)' : guardFrontierSnapshot(name);
      return { model, score: Number(cell[1]) };
    });
    return checkedRows(rows, 6, 'MagnaTagATune');
  },
};
export default board;
