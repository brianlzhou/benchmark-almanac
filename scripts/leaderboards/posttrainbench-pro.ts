// Table 4 uses one Qwen3-4B checkpoint. Table 3 optimizes three specialists separately.
// The paper supplies the GPU hours and Appendix B.3 identifies each harness.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral, text } from '../lib/html.ts';
import { isDeepStrictEqual } from 'node:util';

const feed = 'https://posttrainbenchpro.github.io/';
// Check the four means and standard deviations against the same edition as the paper-only fields.
// The final block is an unranked reference. Its missing deviations are intentional.
const paper = [
  ['Claude Opus-5', 'Claude Code 2.1.245', 82.4, [[46.5, 8.7], [47.4, 3.1], [48.7, 2.2], [47.5, 3.7]]],
  ['GLM-5.3', 'Claude Code 2.1.245', 50.6, [[45.4, 8.9], [46.2, 2.2], [31, 6.7], [40.9, 3.9]]],
  ['DeepSeek V4 Pro', 'DSH 0.1.1-rc.2', 69.5, [[45.1, 1], [43.1, 4.4], [29.1, 5.3], [39.1, 3.6]]],
  ['GPT-5.6-sol', 'Codex 0.154.0', 80.7, [[39.8, 3.6], [43.8, 1.7], [22.1, 6.2], [35.3, 2.7]]],
  ['Human Baseline', null, null, [[56.2], [54.7], [48], [53]]],
] as const;

const board: Leaderboard = {
  benchmark: 'posttrainbench-pro',
  url: feed + 'PostTrainBench-Pro.pdf#page=8', feed, static: 'paper', harnesses: 'system',
  terms: 'The authors publish Table 4 and the Joint results on the public project site.',
  headline: 'Each run trains one Qwen3-4B checkpoint with 100 held GPU-hours. The Joint score averages Math, Code and Tool-use. Table 4 reports the mean across three runs.',
  parts: { math: 'Math', code: 'Code', toolUse: 'Tool-use' },
  preserveSpreadLabels: true,
  stats: {
    std: { name: 'Joint standard deviation', unit: '%', note: 'All standard deviations describe variation across runs in percentage points.' },
    mathStd: { name: 'Math standard deviation', unit: '%' },
    codeStd: { name: 'Code standard deviation', unit: '%' },
    toolUseStd: { name: 'Tool-use standard deviation', unit: '%' },
    gpuHours: { name: 'Mean held GPU-hours', unit: 'hours', note: 'The authors count time only while GPUs are allocated.' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const scope = text(html);
    const matches = [...html.matchAll(/\bconst\s+jointRows\s*=\s*(?=\[)/g)];
    if (matches.length !== 1 || !scope.includes('single Qwen3-4B checkpoint for all three domains') ||
        !scope.includes('A Joint run gets 100.') || !scope.includes('The Joint score averages the three domain scores.') ||
        !html.includes("['Math','Code','Tool-use',isJoint?'Joint':'Mean']") ||
        !html.includes('Joint · Qwen3-4B · 100') || !html.includes('Mean ± standard deviation (%)'))
      throw new Error('Review PostTrainBench-Pro Joint protocol');
    // Only normalize the quoted participant names in the data literal. Never execute the page script.
    const pos = matches[0].index! + matches[0][0].length;
    const source = html.slice(pos).replace(/\bname\s*:\s*'([^'\r\n]+)'/g, (_, name) => 'name:' + JSON.stringify(name));
    const result = jsLiteral<{ name: string; scores: number[][] }[]>(source, 0);
    if (!Array.isArray(result) || result.length !== paper.length)
      throw new Error('Review PostTrainBench-Pro Joint participants');
    const rows: LeaderboardRow[] = [];
    for (const [name, harness, gpuHours, scores] of paper) {
      const entry = result.find(r => r.name === name);
      if (!entry || !isDeepStrictEqual(entry.scores, scores))
        throw new Error('Review PostTrainBench-Pro Table 4 for ' + name);
      if (!harness) continue;
      const [[math, mathStd], [code, codeStd], [toolUse, toolUseStd], [score, std]] = entry.scores;
      rows.push({ model: name, harness, setting: 'max', trials: 3, score,
        metrics: { math, code, toolUse, mathStd, codeStd, toolUseStd, std, gpuHours } });
    }
    return rows;
  },
};
export default board;
