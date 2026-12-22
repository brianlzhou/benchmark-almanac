// Table 1 of arXiv:2612.33947v1 confirms the 21 configurations. Use the site's unsimplified
// sort values, not the rounded cells or a new mean of categories of unequal sizes.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const PAGE = 'https://lab.einsia.ai/programbench-pro/';
// Table 6 gives the runners for this cohort. A future release might change them.
const efforts = ['low', 'high', 'max'];
const systems = new Map<string, [string, string[]]>([
  ['GPT-6 Astra', ['Codex CLI', efforts]], ['GPT-6.1 Sol', ['Codex CLI', efforts]], ['GPT-6 Luna', ['Codex CLI', efforts]],
  ['Claude Opus 5.5', ['Claude Code', efforts]], ['Claude Sonnet 5.5', ['Claude Code', efforts]],
  ['Kimi K3.1 Pro', ['Claude Code', ['max']]], ['DeepSeek-V4.1-Flash-1017', ['Claude Code', ['max']]],
  ['HY4', ['Claude Code', ['max']]], ['Doubao-Seed-Evolving-1105', ['Claude Code', ['high']]],
  ['Qwen3.8 Max', ['Claude Code', ['xhigh']]], ['GLM 5.3 Flash', ['Claude Code', ['max']]],
]);
const columns = ['overall', 'fullstack-web-app', 'browser-frontend-app', 'desktop-document-app', 'desktop-media-app', 'terminal-tui-app'];
const header = ['#', 'Model', 'Effort', 'Overall 37 tasks', 'Full-stack web 7 tasks',
  'Browser front-end 7 tasks', 'Desktop document 8 tasks', 'Desktop media 7 tasks', 'Terminal TUI 8 tasks'];
const parts = {
  fullStackWeb: 'Full-stack web', browserFrontEnd: 'Browser front-end', desktopDocument: 'Desktop document',
  desktopMedia: 'Desktop media', terminalTui: 'Terminal TUI',
};

// Figure 4 in the paper identifies the four tool-action profiles as max-effort runs.
// These are action counts. The paper separately discusses raw tool calls.
function actionProfiles(html: string) {
  const profiles = new Map<string, Record<string, number>>();
  const labels = /aria-label="([^"]+): exploration ([\d.]+)%, implementation ([\d.]+)%, testing ([\d.]+)%, other ([\d.]+)%; ([\d,]+) actions per task"/g;
  for (const [, model, explore, implement, test, other, count] of html.matchAll(labels)) {
    const actions = Number(count.replaceAll(',', ''));
    if (profiles.has(model) || !Number.isSafeInteger(actions) || actions <= 0 ||
        ![explore, implement, test, other].every(v => /^\d+\.\d$/.test(v) && +v <= 100))
      throw new Error('ProgramBench Pro action profile changed');
    profiles.set(model, { actions, exploration: +explore, implementation: +implement, testing: +test, other: +other });
  }
  if (profiles.size !== 4 || !['Claude Opus 5.5', 'Claude Sonnet 5.5', 'GPT-6 Astra', 'GPT-6.1 Sol'].every(m => profiles.has(m)))
    throw new Error('ProgramBench Pro action profiles changed');
  return profiles;
}

export function programBenchPro(html: string): LeaderboardRow[] {
  const page = text(html);
  if (!page.includes('8 h per task, from scratch') ||
      !page.includes('GPT-family models run in Codex CLI, all others in Claude Code') ||
      !page.includes('Episodes passed over episodes per task, averaged over the 37 tasks.'))
    throw new Error('ProgramBench Pro protocol changed');
  const sections = [...html.matchAll(/<section\b[^>]*\bid="leaderboard"[^>]*>([\s\S]*?)<\/section>/g)];
  const raw = sections[0]?.[1] ?? '';
  const all = tables(raw);
  const [head, ...rows] = all[0] ?? [];
  const tags = [...raw.matchAll(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/g)];
  const attrs = [...(tags[0]?.[1] ?? '').matchAll(/<tr\b([^>]*)>/g)];
  if (sections.length !== 1 || all.length !== 1 || tags.length !== 1 || attrs.length !== rows.length ||
      head?.map(c => c.text.replaceAll('‑', '-')).join('|') !== header.join('|') || rows.length < 21)
    throw new Error('ProgramBench Pro leaderboard changed');

  // The cost graph prints an accessible price on each point. Never estimate it from coordinates.
  const points = new Map<string, { display: string; cost: number }>();
  for (const [tag] of html.matchAll(/<g\b[^>]*class="pbp-sc-point"[^>]*>/g)) {
    const m = tag.match(/\baria-label="([^"]+) · (\w+)\. Score (\d+\.\d) · \$(\d+\.\d{1,2}) per task"/);
    if (!m || !Number.isFinite(+m[4]) || +m[4] <= 0) throw new Error('ProgramBench Pro price changed');
    const key = m[1] + ' · ' + m[2];
    const tip = tag.match(/\bdata-tip="([^"]+)"/)?.[1];
    if (tip !== key + '\nScore ' + m[3] + ' · $' + m[4] + ' per task')
      throw new Error('ProgramBench Pro cost tooltip disagrees: ' + key);
    if (points.has(key)) throw new Error('ProgramBench Pro duplicate cost point');
    points.set(key, { display: m[3], cost: +m[4] });
  }
  if (points.size !== rows.length || !page.includes('Overall score against mean model cost per task for ' + rows.length + ' configurations'))
    throw new Error('ProgramBench Pro missing costs');

  // The "best" tab reuses some ranks. Only model and effort identify a configuration.
  const profiles = actionProfiles(html);
  const results = rows.map((cells, i): LeaderboardRow => {
    const [, model, setting, ...printed] = cells.map(c => c.text);
    const key = model + ' · ' + setting;
    const point = points.get(key);
    if (cells.length !== header.length || !model || !/^(?:low|high|max|xhigh)$/.test(setting) ||
        !point || printed[0] !== point.display) throw new Error('ProgramBench Pro score and price disagree: ' + key);
    points.delete(key);
    const values = [...attrs[i][1].matchAll(/\bdata-([\w-]+)="([^"]*)"/g)];
    if (values.length !== columns.length) throw new Error('ProgramBench Pro sort columns changed');
    const [score, ...scores] = columns.map((id, j) => {
      const value = values.find(m => m[1] === id)?.[2] ?? '';
      if (!/^\d+(?:\.\d+)?$/.test(value) || +value > 100 || (+value).toFixed(1) !== printed[j])
        throw new Error('ProgramBench Pro sort and display disagree: ' + key + ' ' + id);
      return +value;
    });
    const metrics = Object.fromEntries(Object.keys(parts).map((id, j) => [id, scores[j]]));
    if (setting === 'max' && profiles.has(model)) {
      Object.assign(metrics, profiles.get(model));
      profiles.delete(model);
    }
    const harness = systems.get(model)?.[0];
    if (!harness) throw new Error('ProgramBench Pro runner needs review for ' + model);
    return { model, setting, harness, score, metrics,
      cost: point.cost, preserveSourceNumbers: true };
  });
  const present = new Set(results.map(r => r.model + ' · ' + r.setting));
  const original = [...systems].flatMap(([model, [, settings]]) => settings.map(effort => model + ' · ' + effort));
  if (profiles.size || points.size || original.some(key => !present.has(key)))
    throw new Error('ProgramBench Pro configuration coverage changed');
  return results;
}

const board: Leaderboard = {
  benchmark: 'programbench-pro', url: PAGE, feed: PAGE,
  terms: 'Einsia publishes model scores and costs in the public project page’s leaderboard and score–cost chart.',
  // The paper specifies the default runner by family for all 37 tasks (Table 6).
  reference: ['Codex CLI', 'Claude Code'], parts,
  stats: {
    actions: { name: 'Mean tool actions per task', unit: 'count', note: 'Includes the main agent and subagents at max effort.' },
    exploration: { name: 'Exploration share', unit: '%' }, implementation: { name: 'Implementation share', unit: '%' },
    testing: { name: 'Testing share', unit: '%' }, other: { name: 'Other action share', unit: '%' },
  },
  async fetch() { return programBenchPro(await fetchText(PAGE)); },
};
export default board;
