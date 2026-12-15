// VisAidMath: the Codabench leaderboard URL (codabench.org/competitions/7634/) is gated by Anubis
// proof-of-work anti-bot verification, so this importer reads the benchmark authors' official
// experimental results tables published on GitHub Pages (VisAidMathHomepage).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://nlp2ct.github.io/VisAidMathHomepage/';
const FEED = 'https://nlp2ct.github.io/VisAidMathHomepage/';

function normalizeVisAidModel(name: string): string {
  if (/^GPT3\.5$/i.test(name)) return 'GPT-3.5 (snapshot unspecified)';
  if (/^GPT4$/i.test(name)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT4V$/i.test(name)) return 'GPT-4V';
  return guardSnapshot(name);
}

function readTaskAll(table: ReturnType<typeof tables>[number]): Map<string, number> {
  const out = new Map<string, number>();
  let setting = '';
  for (const r of table.slice(1)) {
    if (r.length === 1) {
      const h = r[0].text;
      if (/Text-Only/i.test(h)) setting = 'text-only';
      else if (/Multimodal Input/i.test(h)) setting = 'multimodal';
      else setting = '';
      continue;
    }
    if (r.length < 12 || !setting) continue;
    const name = cleanModelName(r[0].text);
    const all = num(r[1]?.text);
    if (name && all !== undefined) out.set(`${name}||${setting}`, all);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'visaidmath',
  static: 'paper',
  url: URL,
  feed: FEED,
  headline: 'Multimodal input overall accuracy on Task 1 ((p)CQ2(p)VA Visual-aided Mathematical Reasoning), with Task 2 and Task 3 multimodal accuracies in parts and text-only Task 1 accuracy in stats.',
  terms: 'The benchmark authors publish these experimental results tables on their public GitHub Pages site.',
  notModels: /^(?:Random Answer|Frequent Answer)$/i,
  aliases: {
    'Gemini-Pro-Vision': 'gemini-1-0-pro-vision',
  },
  parts: {
    branch_plg: { name: 'Plane Geometry', group: 'Math Branch' },
    branch_sdg: { name: 'Solid Geometry', group: 'Math Branch' },
    branch_ayg: { name: 'Analytic Geometry', group: 'Math Branch' },
    branch_cal: { name: 'Calculus and Functions', group: 'Math Branch' },
    aid_axl: { name: 'Auxiliary Lines', group: 'Visual Aid Type' },
    aid_rtc: { name: 'Rectangular Coordinates', group: 'Visual Aid Type' },
    aid_thc: { name: 'Three-Dimensional Coordinates', group: 'Visual Aid Type' },
    aid_plg: { name: 'Plane Geometry Figures', group: 'Visual Aid Type' },
    aid_sdg: { name: 'Solid Geometry Figures', group: 'Visual Aid Type' },
    aid_fug: { name: 'Function Graphs', group: 'Visual Aid Type' },
    task2: { name: 'Task 2 (Visual Context)', group: 'Task' },
    task3: { name: 'Task 3 (Provided Visual Aids)', group: 'Task' },
  },
  stats: {
    textOnly: { name: 'Text-only input (Task 1)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const allTables = tables(html).filter((t) => t[0]?.some((c) => /^ALL$/i.test(c.text)));
    if (allTables.length < 3) throw new Error(`Expected 3 VisAidMath task tables, found ${allTables.length}`);

    const t1TextOnly = readTaskAll(allTables[0]);
    const t2Map = readTaskAll(allTables[1]);
    const t3Map = readTaskAll(allTables[2]);

    const rows: LeaderboardRow[] = [];
    let setting = '';
    const metricKeys = [
      'branch_plg', 'branch_sdg', 'branch_ayg', 'branch_cal',
      'aid_axl', 'aid_rtc', 'aid_thc', 'aid_plg', 'aid_sdg', 'aid_fug',
    ];

    for (const r of allTables[0].slice(1)) {
      if (r.length === 1) {
        const h = r[0].text;
        if (/Text-Only/i.test(h)) setting = 'text-only';
        else if (/Multimodal Input/i.test(h)) setting = 'multimodal';
        else setting = '';
        continue;
      }
      if (r.length < 12 || setting !== 'multimodal') continue;
      const rawName = cleanModelName(r[0].text);
      const score = num(r[1]?.text);
      if (!rawName || score === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < metricKeys.length; i++) {
        const v = num(r[2 + i]?.text);
        if (v !== undefined) metrics[metricKeys[i]] = v;
      }
      const key = `${rawName}||multimodal`;
      if (t2Map.has(key)) metrics.task2 = t2Map.get(key)!;
      if (t3Map.has(key)) metrics.task3 = t3Map.get(key)!;
      const textOnlyScore = t1TextOnly.get(`${rawName}||text-only`);
      if (textOnlyScore !== undefined) metrics.textOnly = textOnlyScore;

      rows.push({
        model: normalizeVisAidModel(rawName),
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No VisAidMath rows parsed');
    return rows;
  },
};

export default board;
