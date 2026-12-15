// Hasan and Adnan, Interspeech 2026 code release, Results (speaker-independent), SUBESCO column, all four rows.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://raw.githubusercontent.com/kreyazulh/BanglaSER-DNN_KAN/HEAD/README.md";

const board: Leaderboard = {
  benchmark: "subesco",
  url: "https://github.com/kreyazulh/BanglaSER-DNN_KAN#results-speaker-independent",
  feed,
  host: "Hasan and Adnan",
  static: 'paper',
  terms: "The authors post their speaker-independent scores in the public code repository. No recordings are retrieved.",
  headline: "Speaker-independent emotion classification accuracy on SUBESCO. Training and test speakers are disjoint. The study uses no augmentation.",
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await fetchText(feed);
    const table = text.match(/## Results \(speaker-independent\)([\s\S]+?)No augmentation used/)?.[1];
    if (!table || !table.includes('| Model | Params | SUBESCO | BanglaSER |') ||
        !text.includes('speaker-independent accuracy on SUBESCO')) throw Error('Missing SUBESCO table or metric');
    const rows: LeaderboardRow[] = [];
    for (const line of table.split('\n')) {
      const cells = line.replaceAll('**','').split('|').slice(1,-1).map(v => v.trim());
      if (!cells.length || cells[0] === 'Model' || cells[0].startsWith('---')) continue;
      const [label,size,score] = cells;
      if (cells.length !== 4 || !/^\d+(?:\.\d+)?M$/.test(size) || !/^\d+(?:\.\d+)?$/.test(score)) {
        throw Error('Invalid SUBESCO result');
      }
      const model = label === 'Ours (DNN-KAN)' ? 'DNN-KAN' : label;
      rows.push({ model, score: Number(score), params: Number(size.slice(0,-1) + 'e-3') });
    }
    if (rows.length !== 4) throw Error('Unexpected SUBESCO model count');
    return checkedRows(rows, 4, 'SUBESCO');
  },
};
export default board;
