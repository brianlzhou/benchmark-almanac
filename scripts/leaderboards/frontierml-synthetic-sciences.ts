// FrontierML ranks models by mean normalized score across 25 empirical ML tasks (15 public + 10 private).
// The default SSR HTML now shows the 15-task public view; the page's Vite bundle embeds the full 15 public tasks,
// all 10 private task scores, and the model score tables used for the "All 25 tasks" view.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://frontierml.ai';

/** Parse a JS array literal with unquoted keys and leading-dot decimals into JSON without eval. */
function parseJsArray<T>(src: string, start: number): T {
  let depth = 0;
  let quoted = false;
  let end = -1;
  for (let i = start; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '\\') i++;
      else if (c === '"') quoted = false;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) throw new Error('Unterminated FrontierML JS array');
  const slice = src.slice(start, end);
  // Quote unquoted keys and pad leading-dot decimals (outside string literals).
  let out = '';
  let inStr = false;
  for (let i = 0; i < slice.length; i++) {
    const c = slice[i];
    if (inStr) {
      out += c;
      if (c === '\\' && i + 1 < slice.length) out += slice[++i];
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') {
      inStr = true;
      out += c;
      continue;
    }
    out += c;
  }
  // Safe structural transforms only on non-string tokens by splitting on double-quoted strings.
  const parts = out.split(/("(?:\\.|[^"\\])*")/g);
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = parts[i]
      .replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":')
      .replace(/([:,\[]\s*)(-?)\.(\d)/g, '$1$20.$3')
      .replace(/,(\s*[}\]])/g, '$1');
  }
  return JSON.parse(parts.join('')) as T;
}

const clip = (v: number) => Math.max(0, Math.min(1, v));
const r3 = (v: number) => Math.round(v * 1000) / 1000;

interface PublicTask { id: string; source: string; short: string }
interface InlineModel { id: string; model: string; full: string; scores: Record<string, number> }
interface ReportModel { id: string; model: string; full: string }
interface ReportCell { task: string; model: string; clipped_mean?: number; raw_mean?: number }

const board: Leaderboard = {
  benchmark: 'frontierml-synthetic-sciences',
  url,
  feed: `${url} (Vite bundle: All 25 tasks)`,
  terms: 'Public benchmark results credited to Synthetic Sciences.',
  async fetch() {
    const html = await fetchText(url);
    const scriptPath = html.match(/<script[^>]+src="(\/assets\/index-[^"]+\.js)"/)?.[1];
    if (!scriptPath) throw new Error('Missing FrontierML page bundle');
    const js = await fetchText(new URL(scriptPath, url).href);

    const tasksIdx = js.indexOf('[{id:"pokemon",source:"pokemon"');
    if (tasksIdx < 0) throw new Error('Missing FrontierML public task list');
    const publicTasks = parseJsArray<PublicTask[]>(js, tasksIdx);
    if (publicTasks.length < 15) throw new Error('Incomplete FrontierML public task list');

    const privMatch = js.match(/\[\{[^}\]]*\bfable52:-?\d*\.\d+[^}\]]*\bopus55:-?\d*\.\d+/);
    if (!privMatch || privMatch.index === undefined) throw new Error('Missing FrontierML private tasks');
    const privateTasks = parseJsArray<Record<string, number>[]>(js, privMatch.index);
    if (privateTasks.length < 10) throw new Error('Incomplete FrontierML private tasks');

    const inlineMatch = js.match(/\[\{id:"[^"]+",model:"[^"]+",full:"[^"]+",maker:"[^"]+",color:"[^"]+",scores:\{/);
    const inlineModels = inlineMatch && inlineMatch.index !== undefined
      ? parseJsArray<InlineModel[]>(js, inlineMatch.index)
      : [];

    const reportModelsMatch = js.match(/\[\{id:"fable52",model:"[^"]+",full:"[^"]+",maker:"[^"]+",color:"[^"]+"\}/);
    if (!reportModelsMatch || reportModelsMatch.index === undefined) throw new Error('Missing FrontierML report models');
    const reportModels = parseJsArray<ReportModel[]>(js, reportModelsMatch.index);

    const cellsIdx = js.indexOf('[{task:"pokemon",model:');
    if (cellsIdx < 0) throw new Error('Missing FrontierML report cells');
    const cells = parseJsArray<ReportCell[]>(js, cellsIdx);

    const sourceToId = new Map(publicTasks.map((t) => [t.source, t.id]));
    const modelPublicScores = new Map<string, { full: string; tasks: Record<string, { score: number; raw: number }> }>();
    for (const m of reportModels) {
      modelPublicScores.set(m.id, { full: m.full, tasks: {} });
    }
    const idByFull = new Map(reportModels.map((m) => [m.full.toLowerCase(), m.id]));
    for (const c of cells) {
      const mid = idByFull.get(c.model.toLowerCase());
      const tid = sourceToId.get(c.task);
      if (!mid || !tid || c.clipped_mean == null) continue;
      modelPublicScores.get(mid)!.tasks[tid] = { score: c.clipped_mean, raw: c.raw_mean ?? c.clipped_mean };
    }
    for (const m of inlineModels) {
      const tasks: Record<string, { score: number; raw: number }> = {};
      for (const [tid, raw] of Object.entries(m.scores)) {
        tasks[tid] = { score: clip(raw), raw };
      }
      modelPublicScores.set(m.id, { full: m.full, tasks });
    }

    const parts: Record<string, string> = {};
    for (const t of publicTasks) parts[t.source] = t.short;

    const rows: LeaderboardRow[] = [];
    for (const [mid, entry] of modelPublicScores) {
      // Only include models evaluated on all 15 public tasks AND all 10 private tasks.
      const pubVals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const t of publicTasks) {
        const cell = entry.tasks[t.id];
        if (!cell || !Number.isFinite(cell.score)) continue;
        pubVals.push(clip(cell.score));
        metrics[t.source] = r3(cell.raw);
      }
      const privVals = privateTasks
        .map((pt) => pt[mid])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
        .map(clip);
      if (pubVals.length !== publicTasks.length || privVals.length !== privateTasks.length) continue;

      const allVals = [...pubVals, ...privVals];
      const mean = allVals.reduce((sum, v) => sum + r3(v), 0) / allVals.length;
      rows.push({ model: entry.full, score: r3(mean), metrics });
    }
    if (rows.length < 4) throw new Error('Missing complete FrontierML runs');
    board.parts = parts;
    return rows;
  },
};
export default board;
