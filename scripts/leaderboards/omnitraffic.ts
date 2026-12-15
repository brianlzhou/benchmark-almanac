import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.15749';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Full identifiers verified in Table 7 of arXiv:2606.15749
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Gemini-3-Pro': { model: 'Gemini 3 Pro', setting: 'thinking' },
  'Claude-Sonnet-4.5': { model: 'Claude Sonnet 4.5', setting: 'thinking' },
  'Doubao-1.5': { model: 'Doubao-1.5-Thinking-Vision-Pro-250428' },
  'Qwen-VL-Max': { model: 'Qwen-VL-Max (April 2025 snapshot)' },
  'Qwen3-VL-235B': { model: 'Qwen3-VL-235B-A22B-Thinking' },
  'InternVL': { model: 'InternVL 3.5 (size unspecified)' },
};

const REAL_ALIAS: Record<string, string> = {
  'claude-4.5': 'claude-sonnet-4.5',
  'qwen3-235b': 'qwen3-vl-235b',
};

const board: Leaderboard = {
  benchmark: 'omnitraffic',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Overall accuracy (%) across 11 traffic VQA tasks in Table 3 of arXiv:2606.15749. Full model checkpoints and thinking modes follow Table 7. Per-task accuracies, real-world transfer accuracy (Table 4), and invalid-response rates (Table 10) are in stats.',
  headline: 'Overall accuracy across 11 spatio-temporal traffic VQA tasks (Table 3)',
  stats: {
    vehCount: { name: 'Vehicle Counting', unit: '%', better: 'higher' },
    speVeh: { name: 'Special Vehicle', unit: '%', better: 'higher' },
    speEvt: { name: 'Special Event', unit: '%', better: 'higher' },
    roadInfra: { name: 'Road Infrastructure', unit: '%', better: 'higher' },
    sceneAttr: { name: 'Scene Attribute', unit: '%', better: 'higher' },
    viewComp: { name: 'Multi-view Comparison', unit: '%', better: 'higher' },
    viewLoc: { name: 'Multi-view Localization', unit: '%', better: 'higher' },
    viewBev: { name: 'View-BEV Mapping', unit: '%', better: 'higher' },
    tempReas: { name: 'Temporal Reasoning', unit: '%', better: 'higher' },
    phaseAna: { name: 'Signal Phase Analysis', unit: '%', better: 'higher' },
    phaseDec: { name: 'Signal Phase Decision', unit: '%', better: 'higher' },
    realWorldAll: { name: 'Real-world transfer', unit: '%', better: 'higher', note: 'Combined Korea and Tianjin real-world surveillance accuracy (Table 4)' },
    simInvalidRate: { name: 'Simulated invalid', unit: '%', better: 'lower', note: 'Invalid-response rate on simulated scenes after up to 3 attempts (Table 10)' },
    realInvalidRate: { name: 'Real-world invalid', unit: '%', better: 'lower', note: 'Invalid-response rate on real-world scenes after up to 3 attempts (Table 10)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /OmniTraffic/i.test(t.caption));
    if (!t3) throw new Error('omnitraffic: Table 3 not found');

    const t4 = tables.find((t) => /Table\s*4\b/i.test(t.caption) && /real-world/i.test(t.caption));
    const realMap = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const all = firstNum(r[3]);
        if (name && all !== undefined) {
          const lk = name.toLowerCase();
          realMap.set(REAL_ALIAS[lk] ?? lk, round(all));
        }
      }
    }

    const t10 = tables.find((t) => /Table\s*10\b/i.test(t.caption) && /invalid/i.test(t.caption));
    const invMap = new Map<string, { sim: number; real: number }>();
    if (t10) {
      for (const r of t10.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const sim = firstNum(r[1]);
        const real = firstNum(r[2]);
        if (name && sim !== undefined && real !== undefined) {
          invMap.set(name.toLowerCase(), { sim: round(sim), real: round(real) });
        }
      }
    }

    const statKeys = [
      'vehCount', 'speVeh', 'speEvt', 'roadInfra', 'sceneAttr',
      'viewComp', 'viewLoc', 'viewBev', 'tempReas', 'phaseAna', 'phaseDec',
    ] as const;

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t3.rows.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-source Models') { open = true; continue; }
      if (groupLabel === 'Proprietary Models') { open = false; continue; }
      if (groupLabel === 'Human Level') { open = undefined; continue; }
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw) || /human|proprietary|open-source/i.test(raw)) continue;
      const overall = firstNum(r[12]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < statKeys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[statKeys[i]] = round(v);
      }
      const lk = raw.toLowerCase();
      if (realMap.has(lk)) metrics.realWorldAll = realMap.get(lk)!;
      const inv = invMap.get(lk);
      if (inv) {
        metrics.simInvalidRate = inv.sim;
        metrics.realInvalidRate = inv.real;
      }

      const mapped = MODEL_MAP[raw];
      rows.push({
        model: mapped ? mapped.model : guardSnapshot(raw),
        setting: mapped?.setting,
        score: round(overall),
        ...(open !== undefined ? { open } : {}),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
