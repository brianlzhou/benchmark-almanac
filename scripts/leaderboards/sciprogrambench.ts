// Table 2 reports all 25 products in each setting. Only the oracle-assisted main setting enters
// the ranking. The documentation-only table records one partially graded run (Appendix B.1).
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';

const url = 'https://arxiv.org/html/2612.26678v1';
const digest = '2f4086ffef75b62423b001215a1a2a64e4a677df050cf37384219c657baa23ab';
// Appendix B.1 gives the harness release and effort for every run. Names follow Table 2.
const setups: Record<string, [string, string]> = {
  'Claude Opus 5.5': ['Claude Code', '2.1.287, default effort'],
  'GPT-6 Astra': ['Codex', '0.155.1, medium effort'],
  'GPT-6 Sol': ['Codex', '0.155.1, high effort'],
  'Claude Sonnet 5.5': ['Claude Code', '2.1.287, default effort'],
  'GPT-6.1 Terra': ['Codex', '0.162.1, high effort'],
  'Gemini 4 Hydrogen': ['Antigravity CLI', '1.5.13, medium effort'],
  'GPT-6 Luna': ['Codex', '0.155.1, high effort'],
  'Claude Haiku 5.5': ['Claude Code', '2.1.309, default effort'],
  'Gemini 3.8 Flash': ['Antigravity CLI', '1.5.13, medium effort'],
  'GLM-5.3-Flash': ['Claude Code', '2.1.309, default effort'],
  'DeepSeek V4.1 Flash': ['DeepSeek Harness', '0.2.1-rc.2, high effort'],
  'Qwen3.8-27B': ['Qwen Code', '0.26.1, default effort'],
  'Nemotron 3.5 Super VL': ['Codex', '0.155.1, high effort, FP8'],
  'Nemotron 3.5 Lightning': ['Codex', '0.155.1, high effort'],
  'gpt-oss-120b': ['Codex', '0.155.1, high effort'],
};

function percent(raw: string) {
  // The publisher adds a phantom zero to align one-digit values.
  const text = raw.replace(/^0 (?=\d\.\d$)/, '');
  if (!/^\d{1,3}\.\d$/.test(text) || Number(text) > 100) throw new Error('Bad SciProgramBench percentage');
  return Number(text);
}

export function readSciProgramBench(html: string): LeaderboardRow[] {
  const grid = exactPaperGrid(html, 'S5.T2');
  if (createHash('sha256').update(JSON.stringify(grid)).digest('hex') !== digest) {
    throw new Error('SciProgramBench Table 2 changed. Check model versions, harnesses and both settings.');
  }
  const data = grid.filter((_, i) => i >= 4 && i !== 13);
  if (data.length !== 15 || new Set(data.map(r => r[0])).size !== 15) throw new Error('Incomplete SciProgramBench table');
  return data.map(([model, harness, ...cells]) => {
    const setup = setups[model];
    if (!setup || setup[0] !== harness || cells.length !== 14) throw new Error('Unknown SciProgramBench setup');
    const [leaf, programLeaf, scienceLeaf, score, program, science, wrong] = cells.map(percent);
    return {
      model, harness, setting: 'With oracle, ' + harness + ' ' + setup[1], score, trials: 1,
      metrics: { program, science, leaf, programLeaf, scienceLeaf, wrong },
      ...(model === 'Claude Opus 5.5' ? { low: 51.6, high: 72.9 } : {}),
    };
  });
}

const board: Leaderboard = {
  benchmark: 'sciprogrambench', static: 'paper', url: url + '#S5.T2', feed: url,
  terms: 'Yuyang Wu and colleagues publish Table 2, Section 5.2 and Appendix B.1 under CC BY 4.0.',
  harnesses: 'system',
  headline: 'The authors average case pass rates across 25 products with execute-only access to the original software. They pool wrong-answer rates over answered science cases.',
  parts: {
    program: { name: 'Program', group: 'Case type', note: 'Pass rate on program behavior cases.' },
    science: { name: 'Science', group: 'Case type', note: 'Pass rate on scientific correctness cases.' },
  },
  stats: {
    leaf: { name: 'Leaf resolution', unit: '%', better: 'higher', note: 'A capability counts as resolved when the rebuild passes all its cases.' },
    programLeaf: { name: 'Program leaf resolution', unit: '%', better: 'higher' },
    scienceLeaf: { name: 'Science leaf resolution', unit: '%', better: 'higher' },
    wrong: { name: 'Wrong science answers', unit: '%', better: 'lower', note: 'The authors exclude invalid inputs, format differences and unanswered cases.' },
  },
  measures: { wrong: 'wrong-science-answers', leaf: 'leaf-resolution' },
  async fetch() { return readSciProgramBench(await paperHtml(url)); },
};
export default board;
