// IndustrialBench (Axilon): simulated factory-line diagnostics and PLC repair across a 101-task core track
// (12 closed and open-weight models) and a 137-task frontier track (6 closed models). Reads the published page
// and its embedded Astro data bundle so both tracks, 95% bootstrap intervals, costs and sub-track counts stay live.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://axilon.com/research/industrialbench/';
const CORE_TOTAL = 101;
const FRONTIER_TOTAL = 137;

type CoreTuple = [
  model: string,
  passed: number,
  ciLow: number,
  ciHigh: number,
  errors: number,
  cost: number,
  note: string,
  isOpen: number,
  mean: number,
  rca: number,
  pdm: number,
  plc: number,
];

interface FrontierEntry {
  m: string;
  p: number;
  lo: number;
  hi: number;
  cost: number;
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

function parseCoreArray(js: string): CoreTuple[] {
  const m = js.match(/=\s*(\[\s*\["GPT-6\.1 Sol"[\s\S]*?\]\s*\])\s*,/);
  if (!m) throw new Error('IndustrialBench core track array missing in bundle');
  const parsed = new Function(`return (${m[1]});`)() as unknown;
  if (!Array.isArray(parsed) || !parsed.length) throw new Error('IndustrialBench core track array empty');
  return parsed as CoreTuple[];
}

function parseFrontierArray(js: string): FrontierEntry[] {
  const m = js.match(/=\s*(\[\s*\{\s*m\s*:\s*"GPT-6\.1 Sol"[\s\S]*?\}\s*\])\s*;/);
  if (!m) return [];
  const parsed = new Function(`return (${m[1]});`)() as unknown;
  return Array.isArray(parsed) ? (parsed as FrontierEntry[]) : [];
}

const board: Leaderboard = {
  benchmark: 'industrialbench',
  url: PAGE,
  feed: PAGE,
  costPer: 'run',
  terms: 'Public research report on axilon.com. Axilon states no robots.txt restriction on the page.',
  aliases: {
    'Kimi K2 (K2.5)': 'kimi-k2-5',
  },
  parts: {
    rca: { name: 'RCA (40 tasks)', group: 'Core track', note: 'Root-cause analysis pass rate on 40 core tasks.' },
    pdm: { name: 'PdM (40 tasks)', group: 'Core track', note: 'Predictive maintenance pass rate on 40 core tasks.' },
    plc: { name: 'PLC (21 tasks)', group: 'Core track', note: 'PLC logic repair pass rate on 21 core tasks.' },
    frontier: { name: 'Frontier track (137 tasks)', group: 'Track', note: 'Pass rate on the 137-task frontier track.' },
  },
  stats: {
    meanCredit: {
      name: 'Mean partial credit',
      unit: '%',
      better: 'higher',
      note: 'Core track mean score including partial credit such as 0.5 for right station and wrong part.',
    },
    errors: {
      name: 'Run errors',
      unit: 'count',
      better: 'lower',
      note: 'Core track runs that ended without a gradable answer.',
    },
  },
  chart: {
    title: 'Core track pass rate vs. full run cost',
    x: { key: 'cost', label: 'Cost per full run', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const scriptMatch = html.match(/<script[^>]+src="([^"]*industrialbench[^"]*\.js)"/i);
    if (!scriptMatch) throw new Error('IndustrialBench script URL missing');
    const scriptUrl = new URL(scriptMatch[1], PAGE).href;
    const js = await fetchText(scriptUrl);

    const core = parseCoreArray(js);
    const frontier = new Map(parseFrontierArray(js).map((r) => [r.m, r]));

    return core.map(([model, passed, ciLow, ciHigh, errors, cost, , isOpen, mean, rca, pdm, plc]) => {
      const f = frontier.get(model);
      const metrics: Record<string, number> = {
        rca: round1((rca / 40) * 100),
        pdm: round1((pdm / 40) * 100),
        plc: round1((plc / 21) * 100),
        meanCredit: round1(mean * 100),
        errors,
      };
      if (f) metrics.frontier = round1((f.p / FRONTIER_TOTAL) * 100);
      return {
        model,
        score: round1((passed / CORE_TOTAL) * 100),
        low: ciLow,
        high: ciHigh,
        trials: 1,
        open: Boolean(isOpen),
        cost,
        metrics,
      };
    });
  },
};
export default board;
