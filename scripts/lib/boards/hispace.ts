import { createHash } from 'node:crypto';
import type { LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureColumn, MeasureTable } from '../../../src/lib/measure-tables.ts';
import { jsonAt, text } from '../html.ts';

export const hispaceHome = 'https://hispace-bench.github.io';
export const hispaceFeed = hispaceHome + '/assets/data.js';
const families: Record<string, string> = {
  A: 'Person-relative relations', B: 'Object manipulation', C: 'Paths and scene structure',
  D: 'Gaze-conditioned relations', E: 'Future and counterfactual outcomes',
};
const tasks: Record<string, string> = {
  A1: 'Relative-direction change', A2: 'Remembered-target direction', A3: 'Distance trend',
  A4: 'Closest moment', A5: 'Person-view visibility', B1: 'Object–landmark distance',
  B2: 'Object displacement direction', C1: 'Approach order', C2: 'Turn sequence',
  C3: 'Passing side', C4: 'Start-point direction', D1: 'Gaze-delimited movement',
  D2: 'Gaze-selected target direction', E1: 'First collision under straight motion',
  E2: 'Next hand contact', E3: 'Straight-path clearance',
};
const ids = Object.keys(tasks);
export const hispaceParts = Object.fromEntries(ids.map(id => [id, { name: tasks[id], group: families[id[0]] }]));
const fp8 = new Set(['Qwen3.8-Flash-Next', 'Qwen3.5-397B-A17B', 'Qwen3.5-122B-A10B']);

type Entry = { model: string; group: string; think: boolean; variant: boolean; avg: number; tasks: number[] };

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('HiSpace: review ' + field);
}

export function hispaceResult(entry: Entry): LeaderboardRow {
  const { model, group, think, variant, avg, tasks: values } = entry;
  check(model && group && typeof think === 'boolean' && typeof variant === 'boolean', 'configuration');
  check(Array.isArray(values) && values.length === ids.length &&
    [avg, ...values].every(n => Number.isFinite(n) && n >= -100 && n <= 100 && Number(n.toFixed(1)) === n), model + ' results');
  // The task values and the average are rounded separately. Only the published average is a score.
  check(Math.abs(values.reduce((a, b) => a + b, 0) / ids.length - avg) <= 0.100001, model + ' average');
  const setting = !think ? 'Direct answer' : group === 'Proprietary' ? 'Thinking · high reasoning effort' :
    fp8.has(model) ? 'Thinking · FP8' : 'Thinking';
  return { model, setting, score: avg, metrics: Object.fromEntries(ids.map((k, i) => [k, values[i]])) };
}

function scope(html: string): [number, number] {
  const sections = html.match(/<section id="leaderboard">[\s\S]*?<\/section>/g) ?? [];
  check(sections.length === 1 && html.includes('<script src="assets/data.js"></script>') &&
    html.includes('Across 33 model configurations') && html.includes('showVariants = false') &&
    html.includes('PAGE_DATA.results.filter(r => showVariants || !r.variant)') &&
    html.includes('r.avg.toFixed(1)') && html.includes('const TASK_IDS = TASKS.map(t => t[0])'), 'board');
  const lead = text(sections[0]);
  check(lead.includes('Chance-normalized scores on all 6,000 questions: uniform guessing scores 0 and a perfect answer 100.') &&
    lead.includes('Avg is the unweighted mean over the 16 tasks.') &&
    lead.includes('Proprietary models run at high reasoning effort'), 'scoring');
  const block = /const TASKS = \[([\s\S]*?)\];/.exec(html)?.[1] ?? '';
  const names = [...block.matchAll(/^\s*\['([^']+)', '([^']+)',/gm)];
  check(names.length === ids.length && names.every(([, id, name], i) => id === ids[i] &&
    name.replace('\\u2013', '–').replace('\\u00a0', ' ') === tasks[id]) &&
    Object.entries(families).every(([k, v]) => html.includes(k + ": { name: '" + v + "'")), 'task order');
  const pair = /Human answers on a stratified 160-question subset reach (\d+\.\d)\s*, against (\d+\.\d) for Gemini-4-Argon on the same questions\./.exec(lead);
  check(pair && pair[1] === '83.6' && pair[2] === '62.6', 'human comparison');
  return [Number(pair[1]), Number(pair[2])];
}

type Snapshot = { rows: LeaderboardRow[]; direct: Entry; control: Entry; subset: [number, number] };

export async function readHispace(read: (url: string) => Promise<string>): Promise<Snapshot> {
  const subset = scope(await read(hispaceHome));
  const file = await read(hispaceFeed);
  // Read only the result array. The rest of this script contains examples.
  const start = /^window\.PAGE_DATA\s*=\s*\{\s*"results":\s*/.exec(file)?.[0].length;
  const end = file.indexOf(', "examples":');
  check(start && end > start && file[start] === '[' && file[end - 1] === ']', 'data wrapper');
  const results = file.slice(start, end);
  const entries = jsonAt<Entry[]>(results, 0);
  check(entries.length === 35 && new Set(entries.map(e => e.model)).size === entries.length, 'participants');
  const parsed = entries.map(hispaceResult);
  const rows = parsed.filter((_, i) => !entries[i].variant);
  const direct = entries.find(e => e.variant && e.model === 'SpaceR (direct)');
  const control = entries.find(e => e.variant && e.model === 'Qwen3.8-27B, text only');
  check(rows.length === 33 && direct && !direct.think && control && control.group === 'Control', 'variants');
  // Review changes against the paper and the release's model presets before replacing the 33 configurations.
  check(createHash('sha256').update(results).digest('hex') === '40bf9eafb0ac6b2a5eda50df71e43ed92aded7c4359f6d291af8faa320f6da01', 'published results');
  return { rows, direct, control, subset };
}

export function hispaceTables(data: Snapshot, resolve: (s: string) => string | undefined, retrieved: string): MeasureTable[] {
  const column = (name: string, definition: string): MeasureColumn => ({ name, definition, unit: 'score', better: 'higher', kind: 'score' });
  const columns = [column('Avg', 'Published mean of the 16 chance-normalized task scores.'),
    ...ids.map(id => column(id, tasks[id] + '.'))];
  const identity = (name: string) => {
    const model = resolve(name);
    return model ? { model } : {};
  };
  const variant = (key: string, title: string, condition: string, entry: Entry, name: string, setting: string): MeasureTable => ({
    key, title, condition, source: hispaceFeed, locator: 'PAGE_DATA.results · ' + entry.model, retrieved, columns,
    rows: [{ label: entry.model, ...identity(name), setting, values: [entry.avg, ...entry.tasks] }],
  });
  return [
    variant('prompt-variant', 'SpaceR with direct prompting',
      'SpaceR answers all 6,000 video questions directly. The default board uses its reasoning prompt.',
      data.direct, 'SpaceR', 'Direct answer'),
    variant('text-only', 'Text-only control',
      'Qwen3.8-27B receives no video. The project page and the published configuration disagree on reasoning mode.',
      data.control, 'Qwen3.8-27B', 'Text only'),
    {
      key: 'human-comparison', title: 'Humans and Gemini on the same questions',
      source: hispaceHome + '/#leaderboard', locator: 'Leaderboard · human comparison', retrieved,
      condition: 'The authors compare human answers and Gemini-4-Argon on a stratified subset of 160 questions.',
      columns: [column('Score', 'Chance-normalized score for the 160-question subset.')],
      rows: [{ label: 'Humans', values: [data.subset[0]] },
        { label: 'Gemini-4-Argon', ...identity('Gemini-4-Argon'), values: [data.subset[1]] }],
    },
  ];
}
