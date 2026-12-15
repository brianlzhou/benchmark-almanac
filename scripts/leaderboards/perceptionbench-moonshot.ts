// The live Moonshot table reproduces the paper's Table 1. Attach publication
// details only when the model, overall score and all ten parts still match.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/MoonshotAI/PerceptionBench/HEAD/README.md';
export const paper = 'https://arxiv.org/html/2607.24957';
const keys = ['VRel', 'Count', 'Attr', 'Depth', 'Loc', 'Comp', 'FGR', 'Ctx', 'OCR', 'Hallu'];
const names = ['Visual relation', 'Counting', 'Attribute', 'Depth and 3D perception', 'Localization',
  'Comparison', 'Fine-grained recognition', 'Contextual integration', 'Optical character recognition', 'Perception-related hallucination'];
// Distribution of Tasks per Category, https://www.kimi.com/blog/perception-bench
const counts = [330, 330, 330, 330, 330, 279, 290, 255, 255, 271];
export const parts = Object.fromEntries(keys.map((k, i) => [k, {
  name: names[i], group: 'Task type', note: counts[i] + ' questions.',
}]));
const modes: Record<string, string> = {
  'GPT-5.5': 'xhigh', 'GPT-5.6-Sol': 'max', 'Claude-Fable-5': 'max', 'Claude-Opus-4.8': 'max', 'Kimi K3': 'max',
  'Gemini-3.5-Flash': 'high', 'Gemini-3.1-Pro': 'high', 'Seed-2.1-Pro': 'high', 'Gemma-4-31B': 'thinking',
};
const fable = 'Claude-Fable-5', opus = 'Claude-Opus-4.8';
const repeatKeys = ['run1', 'run2', 'run3', 'run4', 'repeatMean', 'repeatMeanStd', 'passAt4', 'passPow4'];

export const stats: NonNullable<Leaderboard['stats']> = {
  run1: { name: 'Accuracy in run 1', unit: '%', better: 'higher' },
  run2: { name: 'Accuracy in run 2', unit: '%', better: 'higher' },
  run3: { name: 'Accuracy in run 3', unit: '%', better: 'higher' },
  run4: { name: 'Accuracy in run 4', unit: '%', better: 'higher' },
  repeatMean: { name: 'Mean accuracy over four runs', unit: '%', better: 'higher' },
  repeatMeanStd: { name: 'Standard deviation over four runs', unit: '%', note: 'Standard deviation of accuracy in percentage points.' },
  passAt4: { name: 'Pass@4', unit: '%', better: 'higher', note: 'Share of questions answered correctly in at least one of four runs.' },
  passPow4: { name: 'Pass^4', unit: '%', better: 'higher', note: 'Share of questions answered correctly in all four runs.' },
  fallbackShare: { name: 'Answers from the fallback model', unit: '%', note: 'Opus 4.8 answered questions that Fable 5 declined.' },
};

function percent(value: string) {
  const n = numberCell(value);
  if (n < 0 || n > 100) throw new Error('PerceptionBench percentage out of range');
  return n;
}

function table(html: string, id: string, headings: string, count: number) {
  const [, body, extra] = html.split('id="' + id + '"');
  if (!body || extra !== undefined) throw new Error('PerceptionBench table missing or repeated');
  const [raw, more] = paperTables(body.split('</figure>')[0]);
  if (!raw || more) throw new Error('PerceptionBench table boundary changed');
  const [header, ...rows] = raw.map(r => r.map(c => c.text));
  if (header?.join('|') !== headings || rows.length !== count) throw new Error('PerceptionBench schema changed');
  return rows;
}

function parseRow([model, score, ...parts]: string[]): LeaderboardRow {
  if (!model || parts.length !== keys.length) throw new Error('PerceptionBench row changed');
  const metrics = Object.fromEntries(keys.map((k, i) => [k, percent(parts[i])]));
  const weighted = keys.reduce((sum, k, i) => sum + counts[i] * metrics[k], 0) / 3000;
  // Parts and the headline are each rounded to one decimal place.
  if (Math.abs(weighted - percent(score)) > 0.10001) throw new Error('PerceptionBench parts disagree with overall');
  return { model, score: percent(score), metrics };
}

// The authors name the reasoning mode for nine models and identify a fallback
// for one of them. Table 2 reports a separate reliability experiment on three.
export function perceptionPaper(html: string): LeaderboardRow[] {
  const protocol = text(html.split('id="S3.SS1.p1.1"')[1]?.split('</p>')[0] ?? '');
  if (!protocol.includes('GPT-5.5 uses “xhigh” mode, GPT-5.6-Sol, Claude-Fable-5, Claude-Opus-4.8 and Kimi K3 use “max” mode') ||
      !protocol.includes('the Gemini series and Seed-2.1-Pro use “high” effort, and Gemma-4-31B runs with thinking mode enabled') ||
      !protocol.includes('Claude-Fable-5 is evaluated with Claude-Opus-4.8 as a fallback') ||
      !protocol.includes('1.1% of its reported answers are produced by Claude-Opus-4.8') ||
      !protocol.includes('GPT-oss-120B as a unified judge model')) throw new Error('PerceptionBench protocol changed');
  const base = table(html, 'S3.T1', 'Model|Overall|VRel|Count|Attr|Depth|Loc|Comp|FGR|Context|OCR|Hallu', 18);
  if (base[0].join() !== 'Proprietary MLLMs' || base[11].join() !== 'Open-source MLLMs') throw new Error('PerceptionBench groups changed');
  const rows = new Map<string, LeaderboardRow>();
  for (const [i, fields] of base.entries()) {
    if (i === 0 || i === 11) continue;
    const r = parseRow(fields);
    if (rows.has(r.model)) throw new Error('Duplicate PerceptionBench model');
    r.open = i > 11;
    if (modes[r.model]) r.setting = modes[r.model];
    if (r.model === fable) {
      r.models = [fable, opus];
      r.metrics!.fallbackShare = 1.1;
    }
    rows.set(r.model, r);
  }
  const groupNames = protocol.match(/ten proprietary models \(([^()]+)\) and six open-source models \(([^()]+)\)/);
  const listed = (s: string) => s.replace(', and ', ', ').split(', ');
  if (!groupNames || Object.keys(modes).some(n => !rows.has(n)) ||
      listed(groupNames[1]).some(n => rows.get(n)?.open !== false) ||
      listed(groupNames[2]).some(n => rows.get(n)?.open !== true)) {
    throw new Error('PerceptionBench modes changed');
  }
  const runs = table(html, 'S3.T2', 'Model|Run1|Run2|Run3|Run4|Mean|Std|pass@4|pass 4', 3);
  const expected = new Set(['GPT-5.6-Sol', 'Gemini-3.5-Flash', 'Kimi K3']);
  for (const [model, ...cells] of runs) {
    const row = rows.get(model);
    if (!row || !expected.delete(model) || cells.length !== repeatKeys.length) throw new Error('PerceptionBench repeated run changed');
    const values = cells.map(percent);
    const [a, b, c, d, mean, sd, any, all] = values;
    // Four displayed run scores and the displayed mean each round separately.
    const avg = (a + b + c + d) / 4;
    const sampleSd = Math.sqrt([a,b,c,d].reduce((s, v) => s + (v - avg) ** 2, 0) / 3);
    if (row.score !== mean || Math.abs(mean - avg) > 0.10001 || Math.abs(sd - sampleSd) > 0.063 ||
        any < Math.max(a, b, c, d) || all > Math.min(a, b, c, d)) throw new Error('Inconsistent PerceptionBench repeat summary');
    for (const [i, key] of repeatKeys.entries()) row.metrics![key] = values[i];
  }
  return checked([...rows.values()], 16);
}

export function perceptionLive(markdown: string, html: string): LeaderboardRow[] {
  if (!markdown.includes('[Paper](https://arxiv.org/abs/2607.24957)') || !markdown.includes('GPT-oss-120B')) {
    throw new Error('PerceptionBench README cites a different evaluation');
  }
  const published = new Map(perceptionPaper(html).map(r => [r.model, r]));
  const [data, extra] = markdownTables(markdown).filter(t => t[0].includes('Overall'));
  if (!data || extra || data[0].join('|') !== '#|Model|Overall|' + keys.join('|')) throw new Error('PerceptionBench leaderboard changed');
  const rows: LeaderboardRow[] = [];
  for (const [rank, ...fields] of data.slice(1)) {
    const live = parseRow(fields);
    const original = published.get(live.model);
    const same = original && original.score === live.score && keys.every(k => live.metrics![k] === original.metrics![k]);
    // A new Fable score requires review before crediting one or both models.
    if (!same && /fable/i.test(live.model)) throw new Error('Review PerceptionBench fallback attribution');
    const r = same ? original : live;
    if (rows.some(item => item.model === r.model)) throw new Error('Duplicate PerceptionBench live name');
    if (!/^[1-9]\d*$/.test(rank) || Number(rank) > data.length - 1) throw new Error('Invalid PerceptionBench rank');
    r.metrics!.rank = Number(rank);
    rows.push(r);
  }
  return checked(rows, 16);
}

export default {
  benchmark: 'perceptionbench-moonshot', url: 'https://github.com/MoonshotAI/PerceptionBench#leaderboard',
  feed, terms: 'The authors maintain the public README leaderboard. ' + PAPER_TERMS,
  parts, stats: { ...stats, rank: { name: 'Leaderboard rank', unit: 'count', better: 'lower' } },
  async fetch() { return perceptionLive(await fetchText(feed), await paperHtml(paper)); },
} satisfies Leaderboard;
