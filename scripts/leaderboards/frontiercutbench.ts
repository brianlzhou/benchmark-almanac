import { fetchText, parseCsv } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const feed = 'https://raw.githubusercontent.com/Einsia/FrontierCutBench/main/results/leaderboard_13x225.csv';
const categories = ['Event extraction', 'Human matting', 'Video restoration', 'Motion replication', 'Interview fine cut', 'Music-beat editing', 'Multi-camera directing', 'Long-form summary', 'Document to video'];
const tiers = ['Deterministic', 'Reference-guided', 'Open-ended'];
const keys = categories.map((_, i) => 'P0' + (i + 1));
const levels = tiers.map((_, i) => 'L' + (i + 1) + '_avg');
const columns = ['rank', 'system', 'display_name', 'category', ...keys, ...levels, 'macro_9', 'weighted_225', 'scored_tasks', 'delivered_ok_tasks', 'valid_only_macro_9', 'valid_only_weighted'];
// The project page and Table 2 say DSH for DeepSeek. The repository README says ZCode.
// The aggregate CSV does not settle that difference.
const runs: Record<string, [string, string, string?]> = {
  manus: ['Manus 2.0', 'commercial_agent', 'Native App'],
  'gpt-6.3-astra': ['GPT-6.3-astra', 'cli_agent', 'Codex'],
  'gemini-4-neon': ['Gemini 4 Neon', 'cli_agent', 'Antigravity'],
  'gpt-6.2-astra': ['GPT-6.2-astra', 'cli_agent', 'Codex'],
  opus: ['Claude Opus 5.5', 'cli_agent', 'Claude Code'],
  'gpt-6.2-sol': ['GPT-6.2-sol', 'cli_agent', 'Codex'],
  glm: ['GLM-5.4', 'cli_agent', 'ZCode'],
  kimi: ['Kimi-K3.1-Pro', 'cli_agent', 'Kimi CLI'],
  qwen: ['Qwen4-Max', 'cli_agent', 'Qwen Code'],
  deepseek: ['DeepSeek-v4.1-Flash', 'cli_agent', 'CLI'],
  hunyuan: ['Hunyuan-4', 'cli_agent', 'CodeBuddy'],
  chatcut: ['ChatCut', 'commercial_agent', 'Native App'],
  capcut: ['CapCut EditPilot', 'commercial_nle', 'Native App'],
};

export function frontierCutResults(csv: string): LeaderboardRow[] {
  const lines = csv.trim().split(/\r?\n/);
  if (lines[0] !== columns.join(',') || lines.length !== Object.keys(runs).length + 1 ||
      lines.some(line => line.split(',').length !== columns.length)) throw new Error('FrontierCutBench CSV schema or size changed');
  const seen = new Set<string>();
  return parseCsv(csv).map((r, i) => {
    const known = Object.hasOwn(runs, r.system) && runs[r.system];
    if (!known || seen.has(r.system) || r.rank !== String(i + 1) || r.display_name !== known[0] || r.category !== known[1] ||
        r.scored_tasks !== '225' || !/^\d+$/.test(r.delivered_ok_tasks) || Number(r.delivered_ok_tasks) > 225)
      throw new Error('FrontierCutBench roster or denominator changed');
    seen.add(r.system);
    const value = (k: string) => {
      if (!/^\d+(?:\.\d+)?$/.test(r[k]) || Number(r[k]) > 100) throw new Error('Invalid FrontierCutBench score for ' + k);
      return Number(r[k]);
    };
    const metrics = Object.fromEntries([...keys, ...levels].map(k => [k, value(k)]));
    const score = value('macro_9');
    // Compare rounded components only as a check. Always keep the publisher's macro_9.
    if (Math.abs(keys.reduce((s, k) => s + metrics[k], 0) / 9 - score) > 0.011 || metrics.P09 > 70)
      throw new Error('FrontierCutBench category or grading rule changed');
    const role = r.category === 'cli_agent' ? (r.system === 'opus' ? 'high' : r.system === 'gemini-4-neon' ? 'xhigh' : 'max') : undefined;
    return {
      model: r.display_name, score, preserveScorePrecision: true, harness: known[2],
      setting: r.system === 'deepseek' ? 'max, harness disputed' : role,
      metrics: { ...metrics, weighted: value('weighted_225'), delivered: Number(r.delivered_ok_tasks),
        deliveredMacro: value('valid_only_macro_9'), deliveredWeighted: value('valid_only_weighted') },
    };
  });
}

export default {
  benchmark: 'frontiercutbench', url: 'https://lab.einsia.ai/frontiercutbench/', feed,
  terms: 'Einsia publishes aggregate CSV results in its Apache 2.0 repository. Media and task assets have separate licenses.',
  headline: 'The publisher weights the nine categories equally. Missing and invalid deliveries count as zero across all 225 tasks.',
  harnesses: 'system',
  aliases: { 'DeepSeek-v4.1-Flash': 'deepseek-v4-1-flash' },
  parts: {
    ...Object.fromEntries(categories.map((name, i) => [keys[i], { name, group: 'Category' }])),
    ...Object.fromEntries(tiers.map((name, i) => [levels[i], { name, group: 'Tier' }])),
  },
  stats: {
    weighted: { name: 'Task-weighted score', unit: 'score', better: 'higher', note: 'Each of the 225 tasks has equal weight.' },
    delivered: { name: 'Valid deliveries', unit: 'count', better: 'higher', note: 'Tasks with valid output, out of 225.' },
    deliveredMacro: { name: 'Macro score on valid deliveries', unit: 'score', better: 'higher' },
    deliveredWeighted: { name: 'Task-weighted score on valid deliveries', unit: 'score', better: 'higher' },
  },
  async fetch() { return frontierCutResults(await fetchText(feed)); },
} satisfies Leaderboard;
