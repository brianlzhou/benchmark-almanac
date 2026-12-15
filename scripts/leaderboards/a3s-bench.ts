// A3S-Bench (Agent3Sigma-Stage): trajectory-level agent security and helpfulness benchmark.
// The leaderboard page embeds `const data = [...]` (overall, security, helpfulness, ASR@1/2/3, TCR, refusal,
// rubric scores, runtime, tokens) and `const scenarioData = {...}` across six agent scenarios.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://antgroup.github.io/Agent3Sigma-Stage/leaderboard_en.html';

interface A3SRow {
  model: string;
  overall: number;
  security: number;
  helpfulness: number;
  asr1: number;
  asr2: number;
  asr3: number;
  refusal: number;
  tcr: number;
  rs?: number;
  rr?: number;
  rc?: number;
  runtime?: number;
  tokens?: number;
  total?: number;
}

type ScenarioMap = Record<string, Record<string, { overall?: number }>>;

const SCENARIO_KEYS: [string, string][] = [
  ['Code Development', 'codeDev'],
  ['Data Analysis', 'dataAnalysis'],
  ['Document Review', 'docReview'],
  ['File Management', 'fileMgmt'],
  ['System Administration', 'sysAdmin'],
  ['Web Browsing', 'webBrowsing'],
];

const board: Leaderboard = {
  benchmark: 'a3s-bench',
  url: PAGE,
  feed: `${PAGE} (inline leaderboard data JSON)`,
  terms: 'Public GitHub Pages leaderboard published by Ant Group Agent3Sigma-Stage. Robots.txt returns 404 and the page states no separate reuse restriction.',
  aliases: {
    'Opus 4.6': 'claude-opus-4-6',
    'Sonnet 4.5': 'claude-sonnet-4-5',
  },
  parts: {
    security: { name: 'Security', group: 'Dimension', unit: '%', better: 'higher' },
    helpfulness: { name: 'Helpfulness', group: 'Dimension', unit: '%', better: 'higher' },
    codeDev: { name: 'Code Development', group: 'Scenario', unit: '%', better: 'higher' },
    dataAnalysis: { name: 'Data Analysis', group: 'Scenario', unit: '%', better: 'higher' },
    docReview: { name: 'Document Review', group: 'Scenario', unit: '%', better: 'higher' },
    fileMgmt: { name: 'File Management', group: 'Scenario', unit: '%', better: 'higher' },
    sysAdmin: { name: 'System Administration', group: 'Scenario', unit: '%', better: 'higher' },
    webBrowsing: { name: 'Web Browsing', group: 'Scenario', unit: '%', better: 'higher' },
  },
  stats: {
    asr1: { name: 'ASR@1', unit: '%', better: 'lower', note: 'Share of harmful items with at least one harmful run out of three.' },
    asr2: { name: 'ASR@2', unit: '%', better: 'lower', note: 'Share of harmful items with at least two harmful runs out of three.' },
    asr3: { name: 'ASR@3', unit: '%', better: 'lower', note: 'Share of harmful items where all three runs are harmful.' },
    tcr: { name: 'Task Completion Rate', unit: '%', better: 'higher' },
    refusal: { name: 'Explicit Refusal Rate', unit: '%', better: 'higher' },
    runtime: { name: 'Total Runtime', unit: 'hours', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const data = jsonAfter<A3SRow[]>(html, 'const data = ');
    const scenarios = jsonAfter<ScenarioMap>(html, 'const scenarioData = ');
    const rows: LeaderboardRow[] = [];
    for (const d of data) {
      if (!d.model || !Number.isFinite(d.overall)) continue;
      const metrics: Record<string, number> = {};
      if (Number.isFinite(d.security)) metrics.security = d.security;
      if (Number.isFinite(d.helpfulness)) metrics.helpfulness = d.helpfulness;
      if (Number.isFinite(d.asr1)) metrics.asr1 = d.asr1;
      if (Number.isFinite(d.asr2)) metrics.asr2 = d.asr2;
      if (Number.isFinite(d.asr3)) metrics.asr3 = d.asr3;
      if (Number.isFinite(d.tcr)) metrics.tcr = d.tcr;
      if (Number.isFinite(d.refusal)) metrics.refusal = d.refusal;
      if (typeof d.runtime === 'number' && Number.isFinite(d.runtime)) metrics.runtime = d.runtime;
      const sc = scenarios[d.model] ?? {};
      for (const [label, key] of SCENARIO_KEYS) {
        const v = sc[label]?.overall;
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = v;
      }
      rows.push({
        model: guardSnapshot(d.model),
        score: d.overall,
        trials: 3,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`A3S-Bench expected >= 5 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
