// BRIDGE publishes a separate Average Performance and 87 task scores for each prompting mode.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://huggingface.co/spaces/YLab-Open/BRIDGE-Medical-Leaderboard/raw/main/leaderboards/Zero-Shot_leaderboard.json';

function check(value: unknown, why: string): asserts value {
  if (!value) throw new Error('BRIDGE: ' + why);
}

export function bridgeRows(raw: string, mode: string) {
  // The publisher prints bare NaN in two Sage-Med license cells. Match only
  // complete lines inside that column. Leave quoted strings and scores alone.
  const body = raw.replace(/^    "Model: License": \{\r?\n[^{}]*^    \},/m, column =>
    column.replace(/^(        "\d+": )NaN(?=,?\r?$)/gm, '$1null'));
  const data = JSON.parse(body) as Record<string, Record<string, unknown>>;
  const columns = Object.keys(data);
  const header = ['T', 'Model', 'Model: Domain', 'Model: License', 'Model: Accessibility', 'Size (B)',
    'Model: Size Range', 'Average Performance'];
  check(header.every((field, i) => columns[i] === field), 'changed table header');
  const tasks = columns.slice(header.length);
  const keys = Object.keys(data.Model);
  check(tasks.length === 87, 'changed task coverage');
  check(keys.length >= 125 && new Set(Object.values(data.Model)).size === keys.length, 'missing or duplicate model');
  check(columns.every(c => Object.keys(data[c]).length === keys.length && keys.every(k => Object.hasOwn(data[c], k))),
    'incomplete columns');
  const rows = keys.map((key): LeaderboardRow => {
    const model = data.Model[key], average = data['Average Performance'][key];
    const license = data['Model: License'][key], access = data['Model: Accessibility'][key], params = data['Size (B)'][key];
    check(typeof model === 'string' && model && model.trim() === model, 'missing model name');
    check(typeof average === 'string' && /^\d+(?:\.\d+)?$/.test(average) && Number(average) <= 100, 'invalid average');
    check(license === null ? /^Sage-Med-Preview-(?:Non-)?Thinking$/.test(model) :
      typeof license === 'string' && license.trim() && license.trim() !== 'NaN', 'invalid license');
    check(access === 'Open Source' || access === 'Proprietary', 'invalid accessibility');
    check(params === 'Unknown' || typeof params === 'number' && Number.isFinite(params) && params > 0, 'invalid size');
    const metrics: Record<string, number> = {};
    for (const task of tasks) {
      const value = data[task][key];
      check(typeof value === 'number' && value >= 0 && value <= 100, 'invalid task performance');
      metrics[task] = value;
    }
    const thinking = /Non-Thinking$/i.test(model) ? 'non-thinking' : /Thinking$/i.test(model) ? 'thinking' : '';
    return { model, score: Number(average), metrics, setting: [mode, thinking].filter(Boolean).join(', '),
      license: typeof license === 'string' ? license : undefined, open: access === 'Open Source',
      params: typeof params === 'number' ? params : undefined };
  });
  return { rows, tasks };
}

const board: Leaderboard = {
  benchmark: 'bridge-clinical-text',
  url: FEED, feed: FEED,
  terms: 'Public maker-published results. Robots rules checked on 2026-11-08. Scores remain credited to the source.',
  async fetch() {
    const out: LeaderboardRow[] = [];
    const parts: Record<string, string> = {};
    let roster: string | undefined;
    for (const mode of ['Zero-Shot', 'Few-Shot', 'CoT']) {
      if (out.length) await new Promise(r => setTimeout(r, 2100));
      const { rows, tasks } = bridgeRows(await fetchText(FEED.replace('Zero-Shot', mode)), mode);
      // Require the same 87 published labels in all three files.
      check(createHash('sha256').update(JSON.stringify(tasks)).digest('hex') ===
        '910ce6452e73e2cab69414987f64dec6ae7e47ad89efa5e20c5203a6d00f8add', 'changed task labels');
      const models = JSON.stringify(rows.map(r => [r.model, r.license, r.open, r.params]));
      roster ??= models;
      check(models === roster, 'model metadata disagrees across modes');
      for (const task of tasks) parts[task] = task;
      out.push(...rows);
    }
    board.parts = parts;
    return out;
  },
};

// The shared resolver otherwise guesses the newest snapshot for an undated family name.
// Preserve these board labels as unlisted entries until the source identifies a snapshot.
const readRows = board.fetch;
board.fetch = async () => (await readRows()).map(r => {
  const name = r.model.replace(/^[\w.-]+\//, '').replace(/[ _]/g, '-');
  const ambiguous = /^(?:gpt-4o|gpt-4|gpt-4-turbo|gpt-3[.-]5-turbo|claude-3[.-]5-sonnet|claude-sonnet-3[.-]5|deepseek-v3|deepseek-r1|gemini-(?:1[.-]5|2[.-]0|2[.-]5)-(?:pro|flash)(?:-preview|-exp|-thinking|-thinking-exp)?)$/i.test(name);
  return ambiguous ? {...r, model: `${r.model} (snapshot unspecified)`} : r;
});

export default board;
