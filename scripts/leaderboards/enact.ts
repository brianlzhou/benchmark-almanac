// ENACT evaluates embodied cognition through forward and inverse egocentric world modeling across step lengths 3 to 10.
// Reads the official leaderboard dataset from enact-embodied-cognition.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://enact-embodied-cognition.github.io/';

interface EnactModel {
  name: string;
  forward: number[];
  inverse: number[];
}

interface EnactData {
  pairwise: { proprietary: EnactModel[]; openweight: EnactModel[] };
  task: { proprietary: EnactModel[]; openweight: EnactModel[] };
}

function parseEnactObject(js: string): EnactData {
  const start = js.indexOf('const w={pairwise:');
  if (start < 0) throw new Error('Missing ENACT leaderboard data object');
  let i = start + 'const w='.length;
  let depth = 0;
  let inStr = false;
  let esc = false;
  let end = -1;
  for (let p = i; p < js.length; p++) {
    const ch = js[p];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
    } else {
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          end = p + 1;
          break;
        }
      }
    }
  }
  if (end < 0) throw new Error('Unterminated ENACT leaderboard object');
  const literal = js.slice(i, end);
  // Quote unquoted JS identifier keys cleanly outside strings so JSON.parse handles it without eval.
  let out = '';
  inStr = false;
  esc = false;
  for (let p = 0; p < literal.length; p++) {
    const ch = literal[p];
    if (inStr) {
      out += ch;
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      out += ch;
      continue;
    }
    if (ch === '{' || ch === ',') {
      out += ch;
      let q = p + 1;
      while (q < literal.length && /\s/.test(literal[q])) q++;
      const m = literal.slice(q).match(/^([A-Za-z_][A-Za-z0-9_]*)\s*:/);
      if (m) {
        out += `"${m[1]}":`;
        p = q + m[0].length - 1;
      }
      continue;
    }
    if (ch === '.' && (p === 0 || !/[0-9]/.test(literal[p - 1])) && p + 1 < literal.length && /[0-9]/.test(literal[p + 1])) {
      out += '0.';
      continue;
    }
    out += ch;
  }
  return JSON.parse(out) as EnactData;
}

const STEPS = [3, 4, 5, 6, 7, 8, 9, 10] as const;

const board: Leaderboard = {
  benchmark: 'enact',
  url: URL,
  feed: URL,
  terms: 'The ENACT authors publish the official benchmark leaderboard publicly on GitHub Pages at https://enact-embodied-cognition.github.io/.',
  headline: 'Mean pairwise accuracy (%) across forward and inverse world-modeling tasks at step lengths 3 through 10.',
  // ENACT paper Table 11 pins exact releases and API identifiers for every model on the site.
  aliases: {
    'Gemini 2.5 Pro (Jun 2025)': 'gemini-2-5-pro-jun-2025',
    'Gemini 2.5 Flash (Jun 2025)': 'gemini-2-5-flash-jun-2025',
    'Gemini 2.5 Flash-Lite (Jun 2025)': 'gemini-2-5-flash-lite-jun-2025',
    'Llama-4-Scout-17B-16E-Ins': 'llama-4-scout',
    'Llama-4-Mav-17B-128E-Ins': 'llama-4-maverick',
    'Qwen2.5-VL-72B-Ins': 'qwen2-5-vl-72b',
    'Qwen2.5-VL-32B-Ins': 'qwen2-5-vl-32b',
    'Qwen2.5-VL-7B-Ins': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-3B-Ins': 'qwen2-5-vl-3b',
    'Cosmos-Reason1': 'cosmos-reason1-7b',
  },
  parts: {
    forwardAvg: { name: 'Forward mean', group: 'Task' },
    inverseAvg: { name: 'Inverse mean', group: 'Task' },
    ...Object.fromEntries(STEPS.map((s) => [`fwd${s}`, { name: `Forward ${s} steps`, group: 'Forward horizon' }])),
    ...Object.fromEntries(STEPS.map((s) => [`inv${s}`, { name: `Inverse ${s} steps`, group: 'Inverse horizon' }])),
  },
  stats: {
    taskAccuracy: { name: 'Mean task accuracy', unit: '%', better: 'higher' },
    taskForwardAvg: { name: 'Forward task accuracy', unit: '%', better: 'higher' },
    taskInverseAvg: { name: 'Inverse task accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const scriptPath = html.match(/\/_astro\/Algorithm\.[^"\\]+\.js/)?.[0];
    if (!scriptPath) throw new Error('Missing ENACT leaderboard script path');
    const js = await fetchText(new globalThis.URL(scriptPath, URL).href);
    const data = parseEnactObject(js);

    const taskByName = new Map<string, EnactModel>();
    for (const m of [...(data.task?.proprietary ?? []), ...(data.task?.openweight ?? [])]) {
      taskByName.set(m.name, m);
    }

    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const all: [EnactModel, boolean][] = [
      ...(data.pairwise?.proprietary ?? []).map((m): [EnactModel, boolean] => [m, false]),
      ...(data.pairwise?.openweight ?? []).map((m): [EnactModel, boolean] => [m, true]),
    ];

    const rows: LeaderboardRow[] = all.map(([m, open]) => {
      if (m.forward?.length !== 8 || m.inverse?.length !== 8) {
        throw new Error(`Incomplete ENACT scores for ${m.name}`);
      }
      const forwardAvg = avg(m.forward);
      const inverseAvg = avg(m.inverse);
      const score = (forwardAvg + inverseAvg) / 2;
      const metrics: Record<string, number> = { forwardAvg, inverseAvg };
      STEPS.forEach((step, idx) => {
        metrics[`fwd${step}`] = m.forward[idx];
        metrics[`inv${step}`] = m.inverse[idx];
      });
      const t = taskByName.get(m.name);
      if (t && t.forward?.length === 8 && t.inverse?.length === 8) {
        metrics.taskForwardAvg = avg(t.forward);
        metrics.taskInverseAvg = avg(t.inverse);
        metrics.taskAccuracy = (metrics.taskForwardAvg + metrics.taskInverseAvg) / 2;
      }
      const model =
        m.name === 'Gemini 2.5 Pro'
          ? 'Gemini 2.5 Pro (Jun 2025)'
          : m.name === 'Gemini 2.5 Flash'
            ? 'Gemini 2.5 Flash (Jun 2025)'
            : m.name === 'Gemini 2.5 Flash-Lite'
              ? 'Gemini 2.5 Flash-Lite (Jun 2025)'
              : m.name === 'GLM-4.1V-Thinking'
                ? 'GLM-4.1V-Thinking-FlashX'
                : m.name;
      return {
        model,
        score,
        open,
        metrics,
      };
    });
    return checked(rows, 15);
  },
};

export default board;
