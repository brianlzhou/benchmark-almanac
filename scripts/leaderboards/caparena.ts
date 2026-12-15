// CapArena Figures 1 and 3. The figure labels give the Elo point estimates,
// not the endpoints of the plotted intervals. Only the human-vote results
// appear here. CapArena Auto is a separate evaluation.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const url = 'https://caparena.github.io/';
const feed = url + 'figures/Elo_rating.PNG';
const matrix = url + 'figures/win_rate_mat.PNG';
const eloHash = '7cdab3e270b9e3fff1f4bc34587ff1aa851e81aa49b5dbff73f08dea0d234334';
const winHash = '72fbe7b615594e5a246ddc6a31bbbda3836fa1f70b94866bf9f1a2a90fd6d202';
const names = [
  'GPT-4o-0806', 'Human', 'Gemini-2.0-flash-exp', 'InternVL2-26B', 'Gemini-1.5-pro-002',
  'Claude-3.5-Sonnet-0620', 'GPT-4o-mini-0718', 'Llama-3.2-90B', 'Qwen2-VL-72B-Instruct', 'CogVLM2-llama3-chat-19B',
  'MiniCPM-V2.6-8B', 'Qwen2-VL-7B-Instruct', 'Qwen2-VL-2B-Instruct', 'LLaVA-1.6-34B', 'LLaVA-1.5-7B',
];
const elo = [1171, 1142, 1141, 1139, 1130, 1105, 1037, 1016, 1015, 1001, 886, 864, 863, 851, 638];
// The authors label every ordered pair in the matrix. Values below are
// exact percentages from those labels. -1 marks the empty diagonal.
const wins = [
  [-1,49,64,58,45,46,77,79,62,77,88,77,84,80,91],
  [51,-1,55,45,56,47,64,64,69,66,84,73,83,79,99],
  [36,45,-1,52,50,64,59,78,71,76,77,86,85,82,86],
  [42,55,48,-1,56,52,68,58,67,72,81,79,75,80,91],
  [55,44,50,44,-1,61,75,58,66,79,69,67,78,81,88],
  [54,53,36,48,39,-1,52,66,53,66,81,79,76,80,94],
  [23,36,41,32,25,48,-1,49,50,55,69,77,73,80,96],
  [21,36,22,42,42,34,51,-1,52,48,75,75,67,72,85],
  [38,31,29,33,34,47,50,48,-1,37,75,74,75,59,87],
  [23,34,24,28,21,34,45,52,63,-1,79,72,67,70,88],
  [12,16,23,19,31,19,31,25,25,21,-1,61,59,58,89],
  [23,27,14,21,33,21,23,25,26,28,39,-1,49,61,82],
  [16,17,15,25,22,24,27,33,25,33,41,51,-1,45,81],
  [20,21,18,20,19,20,20,28,41,30,42,39,55,-1,74],
  [ 9, 1,14, 9,12, 6, 4,15,13,12,11,18,19,26,-1],
];
// Figure 3, page 5 of https://arxiv.org/pdf/2503.12329, in the same
// order as the published win rates. Count each unordered pair only once.
const battles = [
  [-1,83,68,83,92,54,65,59,75,62,43,73,57,62,76],
  [83,-1,61,76,82,60,60,66,61,63,59,70,56,58,68],
  [68,61,-1,61,60,60,63,58,59,63,66,44,46,73,57],
  [83,76,61,-1,75,63,79,62,58,60,62,56,57,69,70],
  [92,82,60,75,-1,66,63,59,67,57,60,57,59,54,72],
  [54,60,60,63,66,-1,63,66,70,68,61,54,60,64,55],
  [65,60,63,79,63,63,-1,66,76,64,57,71,56,71,40],
  [59,66,58,62,59,66,66,-1,62,70,53,55,61,54,49],
  [75,61,59,58,67,70,76,62,-1,70,56,63,55,59,53],
  [62,63,63,60,57,68,64,70,70,-1,56,43,58,53,45],
  [43,59,66,62,60,61,57,53,56,56,-1,62,69,63,58],
  [73,70,44,56,57,54,71,55,63,43,62,-1,76,52,57],
  [57,56,46,57,59,60,56,61,55,58,69,76,-1,66,53],
  [62,58,73,69,54,64,71,54,59,53,63,52,66,-1,62],
  [76,68,57,70,72,55,40,49,53,45,58,57,53,62,-1],
];
let total = 0;
const stats: Record<string, BoardStat> = {};
const rows: LeaderboardRow[] = [];
for (const [i, model] of names.entries()) {
  stats['vs' + i] = { name: 'Win rate vs. ' + model, unit: '%', better: 'higher' };
  stats['battlesVs' + i] = { name: 'Battles vs. ' + model, unit: 'count' };
  for (let j = i + 1; j < names.length; j++) {
    if (!Number.isInteger(battles[i][j]) || battles[i][j] <= 0 || battles[i][j] !== battles[j][i]) {
      throw new Error('CapArena: inconsistent battle count');
    }
    total += battles[i][j];
  }
  if (model === 'Human') continue;
  const metrics: Record<string, number> = {};
  for (let j = 0; j < names.length; j++) {
    if (i === j) continue;
    if (wins[i][j] + wins[j][i] !== 100) throw new Error('CapArena: noncomplementary pair');
    metrics['vs' + j] = wins[i][j];
    metrics['battlesVs' + j] = battles[i][j];
  }
  rows.push({ model, score: elo[i], metrics });
}
if (total !== 6522) throw new Error('CapArena: battle total changed');
const board: Leaderboard = {
  benchmark: 'caparena', url, feed, static: 'paper', stats,
  terms: 'The authors publish the charts on their public project page and the paper under CC BY 4.0.',
  headline: 'Elo from human votes on pairs of detailed captions. The human baseline scored 1,142. Figure 3 gives each pair’s battle count across 6,522 battles.',
  aliases: {
    'GPT-4o-0806': 'gpt-4o-aug-2024', 'GPT-4o-mini-0718': 'gpt-4o-mini',
    'Gemini-2.0-flash-exp': 'gemini-2-0-flash-dec-2024', 'Gemini-1.5-pro-002': 'gemini-1-5-pro-sept-2024',
    'Claude-3.5-Sonnet-0620': 'claude-3-5-sonnet', 'CogVLM2-llama3-chat-19B': 'cogvlm2-llama3-chat-19b',
    'MiniCPM-V2.6-8B': 'minicpm-v-2-6', 'LLaVA-1.6-34B': 'llava-v1-6-34b', 'LLaVA-1.5-7B': 'llava-v1-5-7b',
  },
  async fetch() {
    await checkedImageRows(matrix, winHash, []);
    return checkedImageRows(feed, eloHash, rows);
  },
};
export default board;
