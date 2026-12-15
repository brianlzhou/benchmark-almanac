// Haskell LLM Benchmark (Mercury): 112 Exercism Haskell code-editing tasks run with the Aider editing harness.
// Reads the live Markdown results table in README.md and merges older cached runs from benchmark/cached_results.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';

const PAGE = 'https://github.com/MercuryTechnologies/haskell_llm_benchmark';
const README_FEED = 'https://raw.githubusercontent.com/MercuryTechnologies/haskell_llm_benchmark/main/README.md';
const CACHE_FEED = 'https://raw.githubusercontent.com/MercuryTechnologies/haskell_llm_benchmark/main/benchmark/cached_results.json';

interface CachedRow {
  model: string;
  completed_tests?: number;
  pass_rate_2?: number;
  pass_rate_1?: number;
  percent_cases_well_formed?: number;
  seconds_per_case?: number;
  cost_per_case?: number;
}

const UNDATED_FAMILY = /^(?:gpt[- ]?4o|gpt[- ]?4(?:[- ]?turbo)?|gpt[- ]?3[.-]?5(?:[- ]?turbo)?|gemini[- ]?1[.]5[- ]?(?:pro|flash)|gemini[- ]?2[.]0[- ]?flash|gemini[- ]?2[.]5[- ]?(?:pro|flash)|claude[- ]?3[.]5[- ]?sonnet|deepseek[- ]?(?:v3|r1)|kimi[- ]?k2|mistral[- ]?large[- ]?2)$/i;

function splitModelSetting(raw: string): { model: string; setting?: string } {
  const m = raw.trim().match(/^(.+?)\s*\(([^)]+)\)$/);
  const base = (m ? m[1] : raw).trim();
  const setting = m ? m[2].replace(/^effort=/i, 'effort ').trim() : undefined;
  const model = UNDATED_FAMILY.test(base) ? `${base} (snapshot unspecified)` : base;
  return { model, setting };
}

const board: Leaderboard = {
  benchmark: 'haskell-llm-benchmark',
  url: PAGE,
  feed: `${README_FEED} and ${CACHE_FEED}`,
  terms: 'Public open-source benchmark repository published by Mercury Technologies on GitHub.',
  costPer: 'task',
  stats: {
    passFirstTry: { name: 'Pass 1st try', unit: '%', better: 'higher' },
    wellFormed: { name: 'Well-formed edits', unit: '%', better: 'higher' },
    secPerTest: { name: 'Seconds per test', unit: 'seconds', better: 'lower' },
  },
  chart: {
    title: 'Pass rate vs. cost per test',
    x: { key: 'cost', label: 'Cost per test', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' },
    note: 'Two-attempt pass rate across 112 Exercism Haskell exercises against average API cost per test.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [md, cached] = await Promise.all([
      fetchText(README_FEED),
      fetchJson<CachedRow[]>(CACHE_FEED).catch(() => [] as CachedRow[]),
    ]);
    const dateMatch = md.match(/Last updated:\s*(\d{4}-\d{2}-\d{2})/i);
    const updatedDate = dateMatch?.[1];
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];

    for (const line of md.split(/\r?\n/)) {
      if (!line.startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 11 || /^model$/i.test(cells[0]) || /^-+$/.test(cells[0])) continue;
      const tests = Number(cells[1]);
      const score = Number(cells[2]);
      if (!Number.isFinite(tests) || tests < 100 || !Number.isFinite(score)) continue;
      const { model, setting } = splitModelSetting(cells[0]);
      const k = `${model}||${setting ?? ''}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const passFirstTry = Number(cells[3]);
      const wellFormed = Number(cells[6]);
      const secPerTest = Number(cells[8]);
      const costPerTest = Number(cells[10]);
      const metrics: Record<string, number> = {};
      if (Number.isFinite(passFirstTry)) metrics.passFirstTry = passFirstTry;
      if (Number.isFinite(wellFormed)) metrics.wellFormed = wellFormed;
      if (Number.isFinite(secPerTest) && secPerTest > 0) metrics.secPerTest = secPerTest;
      rows.push({
        model,
        score,
        ...(setting ? { setting } : {}),
        ...(updatedDate ? { date: updatedDate } : {}),
        ...(Number.isFinite(costPerTest) && costPerTest > 0 ? { cost: costPerTest } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }

    for (const c of cached) {
      if (!c.model || typeof c.pass_rate_2 !== 'number' || !Number.isFinite(c.pass_rate_2)) continue;
      if (typeof c.completed_tests === 'number' && c.completed_tests < 100) continue;
      const { model, setting } = splitModelSetting(c.model);
      const k = `${model}||${setting ?? ''}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const metrics: Record<string, number> = {};
      if (typeof c.pass_rate_1 === 'number' && Number.isFinite(c.pass_rate_1)) metrics.passFirstTry = c.pass_rate_1;
      if (typeof c.percent_cases_well_formed === 'number' && Number.isFinite(c.percent_cases_well_formed)) metrics.wellFormed = c.percent_cases_well_formed;
      if (typeof c.seconds_per_case === 'number' && c.seconds_per_case > 0) metrics.secPerTest = c.seconds_per_case;
      rows.push({
        model,
        score: c.pass_rate_2,
        ...(setting ? { setting } : {}),
        ...(typeof c.cost_per_case === 'number' && c.cost_per_case > 0 ? { cost: c.cost_per_case } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }

    if (rows.length < 10) throw new Error(`Haskell LLM Benchmark returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
