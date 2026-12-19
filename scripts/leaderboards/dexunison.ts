import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { literalRows, percent, publishedJSON, readPublicFiles, requireField, requireText } from '../lib/boards/published-values.ts';

const site = 'https://dexunison.github.io/';
const feed = site + 'app.js?v=20261128-preview-control';
const policies = new Set(['Diffusion Policy', 'π₀.₅', 'Motus', 'LingBot-VLA', 'Fast-WAM', 'OpenWAM']);

function checkTasks(catalog: string) {
  const tasks = publishedJSON(catalog);
  requireField(Array.isArray(tasks) && tasks.length === 100, 'DexUnison task count');
  const scope = tasks.map((task, i) => {
    requireField(task && task.id === String(i + 1).padStart(2, '0') &&
      typeof task.title === 'string' && typeof task.instruction === 'string', 'DexUnison task');
    return [task.id, task.title, task.instruction].join('|');
  }).join('\n');
  // A changed task list could still contain 100 tasks. Ignore preview image paths.
  requireField(createHash('sha256').update(scope).digest('hex') ===
    '75b888e898a1b4b2cacc3f07253121bb5193c749b3a97dbfbe3d2a10296644da', 'DexUnison task list');
}

export function dexUnisonRows(page: string, script: string): LeaderboardRow[] {
  requireText(page, ['src="app.js?v=20261128-preview-control"', 'Overall results on DexUnison',
    '300 episodes per policy.', 'All policies are evaluated in Isaac Sim with three seeds per task',
    'Task coverage counts tasks solved on at least one seed.', 'counts tasks solved on all three seeds.']);
  requireText(script, ['fetch("catalog.json")', 'Successful episodes out of 300 per policy (%)',
    'Tasks successful under all 3 evaluation seeds (out of 100 tasks)', 'p.sr.toFixed(2)', 'p.successes} / 300']);
  const rows = literalRows(script, 'policies');
  requireField(rows.length === policies.size, 'DexUnison coverage');
  const seen = new Set<string>();
  return rows.map(line => {
    const m = /^\{ name: "([^"\\]+)", successes: (\d+), sr: ([\d.]+), coverage: (\d+), all: (\d+) \},$/.exec(line);
    requireField(m, 'DexUnison fields');
    const model = m[1];
    requireField(policies.has(model) && !seen.has(model), 'DexUnison policy');
    seen.add(model);
    const [successes, score, coverage, all] = m.slice(2).map(raw => Number(publishedJSON(raw)));
    percent(score);
    // A covered task contributes one or two successes, unless the policy passed all three seeds.
    requireField(all <= coverage && coverage <= 100 && coverage + 2 * all <= successes &&
      successes <= 2 * coverage + all && Math.abs(score * 300 - successes * 100) <= 1.5, 'DexUnison counts');
    return { model, score, preserveSourceNumbers: true, metrics: { successes, episodes: 300, coverage, all } };
  });
}

const board: Leaderboard = {
  benchmark: 'dexunison', url: site + '#results', feed,
  terms: 'The authors publish policy results and a task catalog on the public project site.',
  headline: 'Each policy attempts 100 Isaac Sim tasks with three seeds per task. The success rate counts successful episodes out of 300.',
  stats: {
    successes: { name: 'Successful episodes', unit: 'count', better: 'higher' },
    episodes: { name: 'Evaluation episodes', unit: 'count' },
    coverage: { name: 'Task coverage', unit: 'count', better: 'higher', note: 'Tasks solved on at least one seed.' },
    all: { name: 'All seeds', unit: 'count', better: 'higher', note: 'Tasks solved on all three seeds.' },
  },
  async fetch() {
    const [page, script, catalog] = await readPublicFiles(site, feed, site + 'catalog.json');
    checkTasks(catalog);
    return dexUnisonRows(page, script);
  },
};
export default board;
