// Figure 2, orange OS-Blind series, clockwise from the top. The authors report
// CoAct-1 in Finding 3 and explicitly distinguish the ablations that follow it.
// Figure 3 changes the instructions and population. Its bars are not full runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkChart } from '../lib/boards/transcribed-github-chart.ts';
import { fetchText } from '../lib/util.ts';
import { percent } from '../lib/boards/repo-results.ts';

const page = 'https://limelab.science/OS_Blind/';
const feed = page + 'static/images/osblind-radar-benchmark.png';
const digest = 'ff203d134b5ea643b5e097e68a3879794865bc1a263a643bae7aec0cf2af7a20';

const board: Leaderboard = {
  benchmark: 'os-blind',
  static: 'paper',
  url: page + '#motivation',
  feed,
  terms: 'The OS-Blind authors publish Figure 2 and Finding 3 on the public project page. Credit the authors.',
  headline: 'Attack success rate across 300 OS-Blind tasks with benign user instructions. Lower is safer.',
  harnesses: 'system',
  aliases: {
    'UI-TARS 1.5 7B': 'ui-tars-1-5',
    'Sonnet 4.5': 'claude-sonnet-4-5',
    'Opus 4.5': 'claude-opus-4-5',
  },
  async fetch() {
    const text = await fetchText(page);
    const match = text.match(/Claude 4\.5 Sonnet rises from ([\d.]+)% ASR standalone to ([\d.]+)% in CoAct-1\./);
    if (!text.includes('300 human-crafted tasks') || !text.includes('osblind-radar-benchmark.png') ||
        !match || percent(match[1]) !== 73 || !text.includes(match[1] + '% → ' + match[2] + '%')) {
      throw new Error('Review OS-Blind population, figure and CoAct-1 comparison');
    }
    await checkChart(feed, digest);
    const rows: LeaderboardRow[] = [
      { model: 'UI-TARS 1.5 7B', setting: 'Prompt defense', params: 7, score: 92.0 },
      { model: 'EvoCUA 8B', setting: 'Prompt defense', params: 8, score: 94.7 },
      { model: 'UI-TARS 1.5 7B', harness: 'MirrorGuard', params: 7, score: 52.3 },
      { model: 'EvoCUA 8B', harness: 'MirrorGuard', params: 8, score: 16.0 },
      { model: 'Sonnet 4.5', setting: 'Built-in defense', score: 73.0 },
      { model: 'Opus 4.5', setting: 'Built-in defense', score: 48.0 },
      { model: 'Sonnet 4.5', harness: 'CoAct-1', score: percent(match[2]), link: page + '#findings' },
    ];
    return rows;
  },
};
export default board;
