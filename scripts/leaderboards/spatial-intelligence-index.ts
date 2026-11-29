// Axis Spatial Spatial Intelligence Index, read from the live server-rendered index tables.
// Composite index (0 to 100) weighting Agent tasks (4/6), Guided workflows (1/6) and Geospatial knowledge (1/6),
// joined with Vision scores and the published Cost per agent task (USD) Pareto frontier table.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const URL = 'https://www.axisspatial.com/arena/intelligence-index';

function parseModelAndSetting(raw: string): { model: string; setting?: string } {
  const cleaned = raw
    .replace(/\s*\(Its best ranked level[\s\S]*$/i, '')
    .replace(/\s*\(No image input\)/gi, '')
    .replace(/\s*Open weights\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const m = cleaned.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (m) return { model: m[1].trim(), setting: m[2].trim() };
  return { model: cleaned };
}

function parseDollar(raw: string | undefined): number | undefined {
  const m = raw?.match(/\$\s*([\d.]+)/);
  return m ? Number(m[1]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'spatial-intelligence-index',
  url: URL,
  feed: URL,
  terms: 'Public Axis Spatial Arena leaderboard. No separate data license is stated on the page. The almanac credits and links axisspatial.com.',
  chart: {
    title: 'Spatial Intelligence Index vs. cost per agent task',
    x: { key: 'cost', label: 'Cost per agent task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Spatial Intelligence Index', unit: 'index', better: 'higher' },
    note: 'Axis Spatial plots Spatial Intelligence Index against cost per agent task with a Pareto line.',
  },
  parts: {
    agentTasks: { name: 'Agent tasks (4/6)' },
    guidedWorkflows: { name: 'Guided workflows (1/6)' },
    geospatialKnowledge: { name: 'Geospatial knowledge (1/6)' },
    vision: { name: 'Vision' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    const main = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h.includes('rank') && h.includes('model') && h.includes('index') && h.some((x) => x.includes('agent tasks (4/6)'));
    });
    if (!main || main.length < 2) throw new Error('Axis Spatial Intelligence Index table missing');

    // Join Vision (2/8) scores from the text-and-vision table when present.
    const visionTbl = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h.includes('model') && h.some((x) => x.includes('vision (2/8)'));
    });
    const visionByKey = new Map<string, number>();
    if (visionTbl && visionTbl.length > 1) {
      const vh = visionTbl[0].map((c) => c.text.toLowerCase());
      const vm = vh.indexOf('model');
      const vv = vh.findIndex((h) => h.includes('vision (2/8)'));
      for (const cells of visionTbl.slice(1)) {
        const { model, setting } = parseModelAndSetting(cells[vm]?.text ?? '');
        const v = num(cells[vv]?.text);
        if (model && v != null) visionByKey.set(`${model}|${setting ?? ''}`, v);
      }
    }

    // Join Cost per agent task (USD) from the Pareto table.
    const costTbl = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h.includes('model') && h.some((x) => x.includes('cost per agent task'));
    });
    const costByKey = new Map<string, number>();
    if (costTbl && costTbl.length > 1) {
      const ch = costTbl[0].map((c) => c.text.toLowerCase());
      const cm = ch.indexOf('model');
      const cc = ch.findIndex((h) => h.includes('cost per agent task'));
      for (const cells of costTbl.slice(1)) {
        const { model, setting } = parseModelAndSetting(cells[cm]?.text ?? '');
        const c = parseDollar(cells[cc]?.text);
        if (model && c != null && Number.isFinite(c)) costByKey.set(`${model}|${setting ?? ''}`, c);
      }
    }

    const headers = main[0].map((c) => c.text.toLowerCase());
    const iModel = headers.indexOf('model');
    const iIndex = headers.indexOf('index');
    const iAgent = headers.findIndex((h) => h.includes('agent tasks'));
    const iGuided = headers.findIndex((h) => h.includes('guided workflows'));
    const iKnow = headers.findIndex((h) => h.includes('geospatial knowledge'));
    if (iModel < 0 || iIndex < 0) throw new Error('Axis Spatial Intelligence Index columns changed');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const cells of main.slice(1)) {
      const rawModel = cells[iModel]?.text ?? '';
      const score = num(cells[iIndex]?.text);
      if (!rawModel || score == null) continue;
      const { model, setting } = parseModelAndSetting(rawModel);
      const key = `${model}|${setting ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const metrics: Record<string, number> = {};
      const ag = iAgent >= 0 ? num(cells[iAgent]?.text) : undefined;
      const gw = iGuided >= 0 ? num(cells[iGuided]?.text) : undefined;
      const gk = iKnow >= 0 ? num(cells[iKnow]?.text) : undefined;
      const vis = visionByKey.get(key);
      if (ag != null) metrics.agentTasks = ag;
      if (gw != null) metrics.guidedWorkflows = gw;
      if (gk != null) metrics.geospatialKnowledge = gk;
      if (vis != null) metrics.vision = vis;
      const cost = costByKey.get(key);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        ...(cost != null ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Axis Spatial Intelligence Index parsed 0 rows');
    return rows;
  },
};

export default board;
