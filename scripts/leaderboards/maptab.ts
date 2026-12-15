// MapTab: official leaderboard tables on ziqiao-shang.github.io/MapTab-Leaderboard/.
// Headline score is mean Exact Match Accuracy (EMA, %) across all five route-planning input settings and both
// MetroMap and TravelMap scenarios, with per-scenario and per-modality EMAs plus Table 2 QA accuracy as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://ziqiao-shang.github.io/MapTab-Leaderboard/';

const board: Leaderboard = {
  benchmark: 'maptab',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published by the MapTab authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  headline: 'Mean Exact Match Accuracy across all five route-planning input configurations and both MetroMap and TravelMap scenarios.',
  aliases: {
    GPT4_1: 'gpt-4-1',
    'GPT4.1': 'gpt-4-1',
  },
  parts: {
    metro_ema: { name: 'MetroMap route EMA', group: 'Scenario' },
    travel_ema: { name: 'TravelMap route EMA', group: 'Scenario' },
    map_only: { name: 'Map-only EMA', group: 'Modality' },
    edge_only: { name: 'Edge-only EMA', group: 'Modality' },
    map_edge: { name: 'Map+Edge EMA', group: 'Modality' },
    map_edge_vertex: { name: 'Map+Edge+Vertex EMA', group: 'Modality' },
    map_mix: { name: 'Map+Mix EMA', group: 'Modality' },
    qa_avg: { name: 'Map QA average', group: 'Task' },
  },
  stats: {
    pma: { name: 'Partial match accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const ts = tables(html);
    if (ts.length < 2) throw new Error(`MapTab: expected 2 tables, found ${ts.length}`);

    interface Acc {
      model: string;
      setting?: string;
      metroEma: number[];
      travelEma: number[];
      byMod: number[][];
      pma: number[];
      qa: number[];
    }
    const map = new Map<string, Acc>();
    const get = (model: string, setting?: string) => {
      const k = `${model}||${setting ?? ''}`;
      let a = map.get(k);
      if (!a) {
        a = { model, setting, metroEma: [], travelEma: [], byMod: [[], [], [], [], []], pma: [], qa: [] };
        map.set(k, a);
      }
      return a;
    };

    const normModel = (raw: string) => guardSnapshot(raw.replace(/-w\/o-?Thinking$/i, '').trim());

    // Table 0: Route Planning (cols: Model, Type, 5 x [EMA, PMA, DS])
    let scenario = '';
    for (const r of ts[0].slice(2)) {
      if (r.length === 1) {
        const m = r[0].text.match(/Scenario:\s*(MetroMap|TravelMap)/i);
        if (m) scenario = m[1].toLowerCase();
        continue;
      }
      if (r.length < 17 || !scenario) continue;
      const rawModel = r[0].text.trim();
      const type = r[1].text.trim();
      if (!rawModel) continue;
      const acc = get(normModel(rawModel), type || undefined);
      for (let i = 0; i < 5; i++) {
        const ema = num(r[2 + i * 3]?.text);
        const pma = num(r[3 + i * 3]?.text);
        if (ema !== undefined) {
          acc.byMod[i].push(ema);
          if (scenario === 'metromap') acc.metroEma.push(ema);
          else acc.travelEma.push(ema);
        }
        if (pma !== undefined) acc.pma.push(pma);
      }
    }

    // Table 1: Map QA (cols: Model, Type, 4 x [GP, LP, SR])
    for (const r of ts[1].slice(2)) {
      if (r.length < 14) continue;
      const rawModel = r[0].text.trim();
      const type = r[1].text.trim();
      if (!rawModel) continue;
      const acc = map.get(`${normModel(rawModel)}||${type || ''}`);
      if (!acc) continue;
      for (let i = 2; i < 14; i++) {
        const v = num(r[i]?.text);
        if (v !== undefined) acc.qa.push(v);
      }
    }

    const avg = (xs: number[]) => round(xs.reduce((a, b) => a + b, 0) / xs.length);
    const modKeys = ['map_only', 'edge_only', 'map_edge', 'map_edge_vertex', 'map_mix'] as const;
    const rows: LeaderboardRow[] = [];
    for (const acc of map.values()) {
      const allEma = [...acc.metroEma, ...acc.travelEma];
      if (!allEma.length) continue;
      const metrics: Record<string, number> = {};
      if (acc.metroEma.length) metrics.metro_ema = avg(acc.metroEma);
      if (acc.travelEma.length) metrics.travel_ema = avg(acc.travelEma);
      for (let i = 0; i < 5; i++) if (acc.byMod[i].length) metrics[modKeys[i]] = avg(acc.byMod[i]);
      if (acc.qa.length) metrics.qa_avg = avg(acc.qa);
      if (acc.pma.length) metrics.pma = avg(acc.pma);
      rows.push({
        model: acc.model,
        ...(acc.setting ? { setting: acc.setting } : {}),
        score: avg(allEma),
        metrics,
      });
    }
    if (!rows.length) throw new Error('MapTab: no valid rows');
    return rows;
  },
};

export default board;
