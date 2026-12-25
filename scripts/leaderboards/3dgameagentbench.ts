// The three suites have separate fits. The overall Module Score is published directly.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = 'https://3dgameagentbench.github.io/assets/data/leaderboard-1.0.json';

// The live page revised 12 harness labels after Table 5. In particular, the
// current MiMo row says Mimo Desktop. Retain the paper label in its own table.
// Keep preview checkpoints separate from later releases.
export const originalBuilds: [string, string, string, string | null][] = [
  ['GPT-6.3-Astra', 'Codex Cli', 'openai', 'gpt-6-3-astra'],
  ['GPT-6.2-Astra', 'Codex Cli', 'openai', 'gpt-6-2-astra'],
  ['GPT-6.2-Sol', 'Codex Cli', 'openai', 'gpt-6-2-sol'],
  ['Gemini-4-Neon', 'Antigravity', 'google', 'gemini-4-neon'],
  ['GPT-6-Astra', 'Codex Cli', 'openai', 'gpt-6-astra'],
  ['DeepSeek-V4.1-Flash-1214', 'DeepSeek Harness', 'deepseek', 'deepseek-v4-1-flash-1214'],
  ['Claude-Opus-5.5', 'Claude Code', 'claude', 'claude-opus-5-5'],
  ['Kimi-K3.1-Pro', 'Kimi Cli', 'kimi', 'kimi-k3-1-pro'],
  ['MiniMax-M4', 'MiniMax Code Cli', 'minimax', 'minimax-m4'],
  ['GLM-5.4', 'ZCode', 'glm', 'glm-5-4'],
  ['Step-5', 'StepCode', 'stepfun', 'step-5'],
  ['DeepSeek-V4.1-Flash-1017', 'DeepSeek Harness', 'deepseek', 'deepseek-v4-1-flash-1017'],
  ['GLM-5.3', 'ZCode', 'glm', 'glm-5-3'],
  ['Step-5-Preview', 'OpenCode', 'stepfun', 'step-5-preview'],
  ['Qwen4-Max', 'Qoder Cli', 'qwen', 'qwen4-max'],
  ['Qwen3.8-Max-0902', 'Qoder Cli', 'qwen', 'qwen3-8-max-0902'],
  ['GPT-5.6-Sol', 'Codex Cli', 'openai', 'gpt-5-6-sol'],
  ['Hy4', 'WorkBuddy', 'tencent', 'tencent-hy4'],
  ['GLM-5.3-Flash', 'ZCode', 'glm', 'glm-5-3-flash'],
  ['DeepSeek-V4-Flash-Vision-Exp', 'DeepSeek Harness', 'deepseek', 'deepseek-v4-flash-vision-exp'],
  ['DeepSeek-V4-Pro', 'DeepSeek Harness', 'deepseek', 'deepseek-v4-pro'],
  ['MiniMax-M3.1-Flash-Preview', 'MiniMax Code Cli', 'minimax', null],
  ['MiMo-V2.6-Pro', 'Mimo Desktop', 'mimo', 'mimo-v2-6-pro'],
  ['Kimi-K3', 'Kimi Cli', 'kimi', 'kimi-k3'],
  ['LongCat-2.5-Preview', 'Claude Code', 'longcat', null],
];

const scores = ['overall', 'atom', 'game', 'earlierModule', 'earlierAtom', 'finalModule', 'finalAtom'];
const judges = ['step5', 'terra', 'deepseek'];
const subsystems = ['core', 'physics', 'controls', 'rendering', 'ui'];
type Values = Record<string, number>;
type Results = {
  version: string;
  games: number;
  requests: number;
  tests: { overall: number; earlier: number; final: number };
  models: {
    model: string; harness: string; vendor: string;
    scores: Values; judgeModule: Values; subsystemAtomPass: Values;
  }[];
  average: Values;
};
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review 3DGameAgentBench ' + field);
}

function percentages(object: Values, keys: string[]) {
  check(object && Object.keys(object).length === keys.length &&
    keys.every(k => Number.isFinite(object[k]) && object[k] >= 0 && object[k] <= 100), 'score columns');
}

export function gameBuilds(data: Results): LeaderboardRow[] {
  check(data.version === '1.0' && data.games === 65 && data.requests === 529 &&
    data.tests?.overall === 1071 && data.tests.earlier === 491 && data.tests.final === 580, 'edition');
  check(Array.isArray(data.models) && data.models.length >= originalBuilds.length, 'participants');
  const seen = new Set<string>();
  const expected = new Map(originalBuilds.map(([name, agent, vendor]) => [JSON.stringify([name, agent]), vendor]));
  const rows = data.models.map(({ model, harness, vendor, scores: s, judgeModule, subsystemAtomPass }) => {
    const key = JSON.stringify([model, harness]);
    check([model, harness, vendor].every(v => typeof v === 'string' && v.length > 0 && v.trim() === v) &&
      !seen.has(key) && (!expected.has(key) || expected.get(key) === vendor), 'model and harness');
    seen.add(key);
    percentages(s, scores);
    percentages(judgeModule, judges);
    percentages(subsystemAtomPass, subsystems);
    const { overall, ...details } = s;
    return { model, harness, score: overall, metrics: { ...details, ...subsystemAtomPass, ...judgeModule },
      preserveSourceNumbers: true as const };
  });
  check([...expected.keys()].every(k => seen.has(k)), 'missing configuration');
  percentages(data.average, scores);
  // The board rounds each configuration and the overall average separately.
  for (const name of scores) {
    const mean = data.models.reduce((sum, row) => sum + row.scores[name], 0) / rows.length;
    check(Math.abs(mean - data.average[name]) <= 0.010001, 'published average');
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: '3dgameagentbench',
  url: 'https://3dgameagentbench.github.io/#leaderboard',
  feed,
  terms: 'The project links the results JSON on its public leaderboard. Its robots.txt allows all paths. The page lists no separate reuse terms.',
  harnesses: 'system',
  showUnlistedHarness: true,
  aliasesOnly: true,
  aliases: Object.fromEntries(originalBuilds.flatMap(([name, , , id]) => id ? [[name, id]] : [])),
  headline: 'Module Score across 1,071 tests on the final builds of 65 games. The authors fit separate scores for earlier requirements and the last request.',
  parts: {
    earlierModule: { name: 'Earlier turns', group: 'Module Score', note: '491 tests for earlier requirements that still apply.' },
    finalModule: { name: 'Final turn', group: 'Module Score', note: '580 tests for the last request.' },
    core: { name: 'Core', group: 'Atom Pass' },
    physics: { name: 'Physics', group: 'Atom Pass' },
    controls: { name: 'Controls', group: 'Atom Pass' },
    rendering: { name: '3D rendering', group: 'Atom Pass' },
    ui: { name: '2D interface', group: 'Atom Pass' },
  },
  stats: {
    atom: { name: 'Overall Atom Pass', unit: '%', better: 'higher' },
    game: { name: 'Overall Game Score', unit: '%', better: 'higher' },
    earlierAtom: { name: 'Earlier turns Atom Pass', unit: '%', better: 'higher' },
    finalAtom: { name: 'Final turn Atom Pass', unit: '%', better: 'higher' },
    step5: { name: 'Initial Step-5 Module Score', unit: '%', better: 'higher' },
    terra: { name: 'Initial GPT-6.1 Terra Module Score', unit: '%', better: 'higher' },
    deepseek: { name: 'Initial DeepSeek V4.1 Flash Module Score', unit: '%', better: 'higher' },
  },
  async fetch() { return gameBuilds(await fetchJson<Results>(feed)); },
};
export default board;
