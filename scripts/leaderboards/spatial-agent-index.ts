// Axis Spatial Spatial Agent Index, read from the live server-rendered agent index tables.
// Keeps every model and coding-harness pair (Claude Code, Codex, Kimi Code, etc.) with component scores,
// Cost per task (USD), Output tokens per task, and the published score-vs-cost Pareto frontier.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const URL = 'https://www.axisspatial.com/arena/agent-index';

function parseEntry(raw: string): { model: string; setting?: string; harness?: string } {
  const cleaned = raw
    .replace(/\s*\(Its best ranked level[\s\S]*$/i, '')
    .replace(/\s*\(No image input\)/gi, '')
    .replace(/\s*Open weights\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const comma = cleaned.lastIndexOf(',');
  const modelPart = (comma > 0 ? cleaned.slice(0, comma) : cleaned).trim();
  const harness = comma > 0 ? cleaned.slice(comma + 1).trim() : undefined;
  const m = modelPart.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (m) return { model: m[1].trim(), setting: m[2].trim(), ...(harness ? { harness } : {}) };
  return { model: modelPart, ...(harness ? { harness } : {}) };
}

function parseDollar(raw: string | undefined): number | undefined {
  const m = raw?.match(/\$\s*([\d.]+)/);
  return m ? Number(m[1]) : undefined;
}

function parseTokens(raw: string | undefined): number | undefined {
  const m = raw?.replace(/,/g, '').match(/([\d.]+)\s*([kKmM])?/);
  if (!m) return undefined;
  const v = Number(m[1]);
  if (!Number.isFinite(v)) return undefined;
  const u = m[2]?.toLowerCase();
  return Math.round(u === 'm' ? v * 1_000_000 : u === 'k' ? v * 1_000 : v);
}

const entryKey = (e: { model: string; setting?: string; harness?: string }) =>
  `${e.model}|${e.setting ?? ''}|${e.harness ?? ''}`;

const board: Leaderboard = {
  benchmark: 'spatial-agent-index',
  url: URL,
  feed: URL,
  harnesses: 'system',
  terms: 'Public Axis Spatial Arena agent leaderboard. No separate data license is stated on the page. The almanac credits and links axisspatial.com.',
  chart: {
    title: 'Spatial Agent Index vs. cost per task',
    x: { key: 'cost', label: 'Cost per task', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Spatial Agent Index', unit: 'index', better: 'higher' },
    note: 'Axis Spatial plots Spatial Agent Index against cost per task with a Pareto line.',
  },
  parts: {
    earthBenchV2: { name: 'Earth-Bench V2' },
    geoBenchX: { name: 'GeoBenchX' },
    gsQa2: { name: 'GS-QA2' },
    visionAgents: { name: 'Vision agents' },
    textAndVision: { name: 'Spatial Agent Index (text and vision)' },
  },
  stats: {
    turns: { name: 'Average turns', unit: 'count', better: 'lower', note: 'Average agent turns per task.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const allTables = tables(html);
    const main = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h.includes('model') && h.some((x) => x.includes('spatial agent index: text only'));
    });
    if (!main || main.length < 2) throw new Error('Axis Spatial Agent Index table missing');

    const costByKey = new Map<string, number>();
    const costTbl = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h.includes('model') && h.some((x) => x.includes('cost per task (usd)'));
    });
    if (costTbl && costTbl.length > 1) {
      const ch = costTbl[0].map((c) => c.text.toLowerCase());
      const cm = ch.indexOf('model');
      const cc = ch.findIndex((h) => h.includes('cost per task'));
      for (const cells of costTbl.slice(1)) {
        const e = parseEntry(cells[cm]?.text ?? '');
        const c = parseDollar(cells[cc]?.text);
        if (e.model && c != null && Number.isFinite(c)) costByKey.set(entryKey(e), c);
      }
    }

    const tokensByKey = new Map<string, number>();
    const tokTbl = allTables.find((t) => {
      const h = (t[0] ?? []).map((c) => c.text.toLowerCase());
      return h.includes('model') && h.some((x) => x.includes('output tokens per task')) && h.some((x) => x.includes('pareto'));
    });
    if (tokTbl && tokTbl.length > 1) {
      const th = tokTbl[0].map((c) => c.text.toLowerCase());
      const tm = th.indexOf('model');
      const tt = th.findIndex((h) => h.includes('output tokens per task'));
      for (const cells of tokTbl.slice(1)) {
        const e = parseEntry(cells[tm]?.text ?? '');
        const tok = parseTokens(cells[tt]?.text);
        if (e.model && tok != null && tok > 0) tokensByKey.set(entryKey(e), tok);
      }
    }

    const turnsByKey = new Map<string, number>();
    const turnsTable = allTables.find(([header]) =>
      header?.some((c) => c.text === 'Model') && header.some((c) => c.text === 'Turns'));
    if (turnsTable) {
      const modelColumn = turnsTable[0].findIndex((c) => c.text === 'Model');
      const turnsColumn = turnsTable[0].findIndex((c) => c.text === 'Turns');
      for (const cells of turnsTable.slice(1)) {
        const entry = parseEntry(cells[modelColumn]?.text ?? '');
        const turns = num(cells[turnsColumn]?.text);
        if (entry.model && turns !== undefined) turnsByKey.set(entryKey(entry), turns);
      }
    }

    const headers = main[0].map((c) => c.text.toLowerCase());
    const iModel = headers.indexOf('model');
    const iTextOnly = headers.findIndex((h) => h.includes('spatial agent index: text only'));
    const iTextVision = headers.findIndex((h) => h.includes('spatial agent index: text + vision'));
    const iEarth = headers.findIndex((h) => h.includes('earth-bench'));
    const iGeo = headers.findIndex((h) => h.includes('geobenchx'));
    const iGs = headers.findIndex((h) => h.includes('gs-qa2'));
    const iVis = headers.findIndex((h) => h.includes('vision agents'));
    if (iModel < 0 || iTextOnly < 0) throw new Error('Axis Spatial Agent Index columns changed');

    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const cells of main.slice(1)) {
      const rawModel = cells[iModel]?.text ?? '';
      const score = num(cells[iTextOnly]?.text);
      if (!rawModel || score == null) continue;
      const e = parseEntry(rawModel);
      const key = entryKey(e);
      if (seen.has(key)) continue;
      seen.add(key);
      const metrics: Record<string, number> = {};
      const pairs: [string, number][] = [
        ['earthBenchV2', iEarth],
        ['geoBenchX', iGeo],
        ['gsQa2', iGs],
        ['visionAgents', iVis],
        ['textAndVision', iTextVision],
      ];
      for (const [k, idx] of pairs) {
        if (idx < 0) continue;
        const v = num(cells[idx]?.text);
        if (v != null) metrics[k] = v;
      }
      const cost = costByKey.get(key);
      const turns = turnsByKey.get(key);
      if (turns !== undefined) metrics.turns = turns;
      const tokens = tokensByKey.get(key);
      rows.push({
        model: e.model,
        ...(e.setting ? { setting: e.setting } : {}),
        ...(e.harness ? { harness: e.harness } : {}),
        score,
        ...(cost != null ? { cost } : {}),
        ...(tokens != null ? { tokens } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (!rows.length) throw new Error('Axis Spatial Agent Index parsed 0 rows');
    return rows;
  },
};

export default board;
