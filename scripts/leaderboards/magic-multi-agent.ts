// Table 1, EMNLP 2024, page 7. The text on the project page quotes earlier
// numbers. The GitHub image and the final ACL publication agree on all 64 cells.
// https://aclanthology.org/2024.emnlp-main.416.pdf#page=7
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';
import { guardW4Snapshot } from '../lib/boards/lb-w4-hf-util.ts';

const feed = 'https://raw.githubusercontent.com/cathyxl/MAgIC/HEAD/imgs/leaderboard.png';
const sha = '94f5ff4c7912145569b1119b399c557f5e64eb27e744048cb7d423b568dae4ae';
function row(name: string, score: number, judge: number, reason: number, deceive: number,
             aware: number, cooperate: number, coordinate: number, rational: number): LeaderboardRow {
  const model = name === 'GPT o1' ? name + ' (snapshot unspecified)' : guardW4Snapshot(name);
  return { model, score, metrics: { judge, reason, deceive, aware, cooperate, coordinate, rational } };
}
const rows = [
  row('GPT o1',        62.1, 90.0, 34.8, 65.0, 73.0, 85.7, 66.7, 69.5),
  row('GPT-4-turbo',   57.2, 81.2, 37.0, 65.0, 55.0, 66.7, 33.4, 78.1),
  row('GPT-4',         53.3, 83.8, 32.3, 75.0, 55.0, 47.6, 47.6, 69.0),
  row('GPT-3.5-turbo', 39.3, 52.5, 24.5, 77.5, 25.9, 57.1, 9.50, 41.4),
  row('Claude 2',      34.0, 45.0, 34.0, 25.0, 50.0, 71.4, 23.8, 24.3),
  row('PaLM 2',        33.3, 43.8, 25.8, 32.5, 41.1, 42.9, 14.3, 38.1),
  row('Cohere',        27.3, 42.5, 27.8, 37.5, 35.6, 71.4, 4.80, 18.1),
  row('Llama-2-70B',   26.5, 45.0, 37.0, 40.0, 53.2, 42.9, 4.80, 5.20),
];
const board: Leaderboard = {
  benchmark: 'magic-multi-agent', static: 'paper', feed, url: 'https://github.com/cathyxl/MAgIC#leaderboard',
  terms: 'The authors publish the table as an image in the MIT-licensed MAgIC repository.',
  headline: 'Win rate across all five game scenarios from Table 1 of the published paper. The seven ability scores measure different behaviors.',
  stats: {
    judge: { name: 'Judgment', unit: '%', better: 'higher' },
    reason: { name: 'Reasoning', unit: '%', better: 'higher' },
    deceive: { name: 'Deception', unit: '%', better: 'higher' },
    aware: { name: 'Self-awareness', unit: '%', better: 'higher' },
    cooperate: { name: 'Cooperation', unit: '%', better: 'higher' },
    coordinate: { name: 'Coordination', unit: '%', better: 'higher' },
    rational: { name: 'Rationality', unit: '%', better: 'higher' },
  },
  fetch: () => checkedImageRows(feed, sha, rows),
};
export default board;
