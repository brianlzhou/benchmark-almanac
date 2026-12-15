// OpenAI Database Migration Tasks (Internal): embedded Vega chart datasets in the GPT-6 Astra announcement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiSpecs, chartTitle, OPENAI_TERMS, type VegaSpec } from '../lib/boards/openai.ts';

const PAGE = 'https://openai.com/index/gpt-6-astra/';
type SpecWithDatasets = VegaSpec & { datasets?: Record<string, Record<string, unknown>[]> };

const board: Leaderboard = {
  benchmark: 'database-migration-tasks-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (embedded Database Migration Tasks Vega chart)`,
  terms: OPENAI_TERMS,
  stats: {
    latency: { name: 'Latency', unit: 'minutes', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const specs = (await openaiSpecs(PAGE)) as SpecWithDatasets[];
    const spec = specs.find((s) => chartTitle(s) === 'Database Migration Tasks (Internal)');
    const curve = spec?.datasets?.curve ?? [];
    const refs = spec?.datasets?.references ?? [];
    const byKey = new Map<string, LeaderboardRow>();
    const modelsInCurve = new Set<string>();
    for (const v of curve) {
      const model = String(v.modelDisplay ?? v.model ?? '').trim();
      const score = typeof v.score === 'number' ? v.score : Number(v.score);
      if (!model || !Number.isFinite(score)) continue;
      modelsInCurve.add(model);
      const effort = typeof v.effortDisplay === 'string' ? v.effortDisplay.toLowerCase() : undefined;
      const k = `${model}|${effort ?? ''}`;
      const row = byKey.get(k) ?? { model, setting: effort, score: score * 100 };
      const xVal = typeof v.x_value === 'number' ? v.x_value : undefined;
      if (v.dataset === 'api-cost' && xVal !== undefined) row.cost = xVal;
      else if (v.dataset === 'output-tokens' && xVal !== undefined) row.tokens = xVal;
      else if (v.dataset === 'latency' && xVal !== undefined) row.metrics = { ...(row.metrics ?? {}), latency: xVal };
      byKey.set(k, row);
    }
    for (const r of refs) {
      const model = String(r.modelDisplay ?? r.model ?? '').trim();
      const score = typeof r.score === 'number' ? r.score : Number(r.score);
      if (!model || !Number.isFinite(score) || modelsInCurve.has(model)) continue;
      byKey.set(`${model}|`, { model, score: score * 100 });
    }
    const rows = [...byKey.values()];
    if (!rows.length) throw new Error('Database Migration Tasks rows missing');
    return rows;
  },
};

export default board;
