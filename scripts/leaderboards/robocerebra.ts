// The AllenAI board now lists only two whole-test results for RoboCerebra.
// Its authors also publish the full six-part scores in Tables 3, 4 and 7.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const url = 'https://allenai.github.io/vla-evaluation-harness/leaderboard/';
const feed = url + 'data.json';
const paper = '2506.06677';
const article = 'https://arxiv.org/html/' + paper;
const link = 'https://arxiv.org/abs/' + paper;
const suite = {
  ideal: 'ideal',
  randomDisturbance: 'random_disturbance',
  observationMismatching: 'observation_mismatching',
  memoryExploration: 'memory_exploration',
  memoryExecution: 'memory_execution',
  mix: 'mix',
};
type Metric = { median: number; papers: number; reports: Record<string, number> };
type Live = { name: string; paper: string; metrics: Record<string, Metric> };
type Payload = {
  benchmarks: { robocerebra?: { name: string; paper: string; range: number[]; metrics: string[]; external: boolean } };
  models: { robocerebra?: Record<string, Live> };
};

function complete(payload: Payload) {
  const definition = payload.benchmarks?.robocerebra;
  const entries = payload.models?.robocerebra;
  const expected = ['overall', ...Object.values(suite)].sort();
  if (!entries || definition?.name !== 'RoboCerebra' || definition.paper !== link ||
      definition.external !== false || JSON.stringify(definition.range) !== '[0,100]' ||
      JSON.stringify(definition.metrics?.slice().sort()) !== JSON.stringify(expected)) {
    throw new Error('RoboCerebra benchmark, units or metrics changed');
  }
  // Several models only report one or two parts. None supplies a whole-test score.
  const results = Object.entries(entries).filter(([, entry]) => Object.hasOwn(entry.metrics, 'overall'));
  const labels = Object.values(entries).filter(entry => ['OpenVLA', 'Hierarchical Framework'].includes(entry.name));
  if (labels.length !== 2 || results.length !== 2 || !entries.kim2024openvla?.metrics.overall || !entries.hierarchicalframework?.metrics.overall ||
      entries.kim2024openvla.name !== 'OpenVLA' || entries.kim2024openvla.paper !== '2406.09246' ||
      entries.hierarchicalframework.name !== 'Hierarchical Framework' || entries.hierarchicalframework.paper !== paper) {
    throw new Error('Review the RoboCerebra entries and their settings');
  }
  return new Map([
    ['OpenVLA', entries.kim2024openvla],
    ['HPE (Hierarchical Planning and Execution)', entries.hierarchicalframework],
  ]);
}

// A median can come from multiple papers. Check the original report in every cell.
// Both reports for the OpenVLA Ideal split give the same value.
function check(metric: Metric, expected: number) {
  const reports = Object.values(metric?.reports ?? {});
  if (metric?.median !== expected || !Number.isFinite(expected) || expected < 0 || expected > 100 ||
      metric.reports?.[paper] !== expected || reports.length !== metric.papers ||
      reports.some(n => n !== expected)) throw new Error('RoboCerebra report disagrees with its paper');
}

function paperRows(html: string) {
  if (!html.includes('arXiv:2506.06677v2') || !html.includes('License: CC BY 4.0')) {
    throw new Error('Review the RoboCerebra paper edition and license');
  }
  const parts = { ideal: 7, randomDisturbance: 2, observationMismatching: 3, memoryExploration: 4, memoryExecution: 5, mix: 6 };
  const tuning = 'Finetuned, from RoboCerebra';
  const planners = { anchor: 'A1.T7', digest: '44ffaeb0f7c3883973e0', figureDigest: 'ae46bee339635c8587a6', model: 0 };
  // The full figure hashes include the stars for fine-tuning, superscripts and captions.
  const rows = publishedRows(html, [
    {
      anchor: 'S5.T3', digest: '59ad39204bbe1f51aaa6', figureDigest: '1cace11da8ebb40bd549',
      // Planner + OpenVLA repeats the GPT-4o vector in Table 4. Keep that run once.
      rows: [2, 3, 5], model: 0, score: 1, metrics: parts, trialCount: 10,
      names: { 2: 'OpenVLA-Libero100', 3: 'OpenVLA', 5: 'HPE (Hierarchical Planning and Execution)' },
      settings: { 2: 'Shared weights, from RoboCerebra', 3: tuning, 5: 'Finetuned' },
    },
    {
      anchor: 'S5.T4', digest: '3642267ecc3ca6adbde7', figureDigest: 'c6ae3975c222ed45ba29',
      // Exclude the ground-truth plan. These three rows have the planner's visual input.
      rows: [6, 7, 8], model: 0, score: 1, metrics: parts, setting: tuning,
      names: { 6: 'Qwen2.5-VL+OpenVLA*', 7: 'LLaVA-Next-Video+OpenVLA*', 8: 'GPT-4o+OpenVLA*' },
      supplements: [
        {
          anchor: 'S5.T5', digest: '379978ca7e5d0a657b57', figureDigest: 'dc3d72769c4aa56c4acb',
          rows: [4, 3, 1], model: 0,
          labels: { 'Qwen2.5-VL': 'Qwen2.5-VL-7B', 'LLaVA-Next-Video': 'LLaVA-Next-Video-7B' },
          metrics: { planningAccuracy: 1, observationJudgment: 2, successCheck: 3, averagePlanLength: 4, planEfficiency: 5 },
        },
        {
          ...planners, rows: [4, 5, 7], labels: { 'LLaVA-Next-Video': 'LLaVA-N-Video' },
          metrics: { plannerParameters: [1, 1, 'billions'], plannerCheck: 2 },
        },
      ],
    },
    {
      ...planners, rows: [2, 3, 6], score: 2, setting: tuning,
      names: { 2: 'Cosmos-Reason1+OpenVLA*', 3: 'VeBrain+OpenVLA*', 6: 'RoboBrain-2.0+OpenVLA*' },
      metrics: {
        ideal: 8, randomDisturbance: 3, observationMismatching: 4, memoryExploration: 5, memoryExecution: 6, mix: 7,
        plannerParameters: [1, 1, 'billions'],
      },
    },
  ]);
  if (rows.length !== 9 || new Set(rows.map(r => r.model)).size !== rows.length) throw new Error('Unexpected RoboCerebra paper rows');
  for (const row of rows) {
    const m = row.metrics;
    if (!m || !row.setting || /GT-plan|oracle/i.test(row.model) ||
        ![row.score, ...Object.keys(suite).map(k => m[k])].every(v => Number.isFinite(v) && v >= 0 && v <= 100)) {
      throw new Error('Invalid RoboCerebra result');
    }
    if ('planningAccuracy' in m) {
      if (m.successCheck !== row.score || m.plannerCheck !== row.score) throw new Error('Planner comparison changed');
      delete m.successCheck;
      delete m.plannerCheck;
    }
    row.link = link;
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'robocerebra',
  url, feed,
  host: 'AllenAI VLA Evaluation Harness',
  terms: 'The AllenAI VLA Evaluation Harness publishes its benchmark leaderboard as a public JSON file in its open-source repository.',
  headline: 'Mean success rate across the six RoboCerebra evaluation dimensions.',
  notModels: /^GT-plan \+ OpenVLA\* \(RoboCerebra Oracle\)$/i,
  sources: { paper: { name: 'RoboCerebra paper, Tables 3–5 and 7', url: link, feed: article, terms: 'The RoboCerebra authors publish Tables 3–5 and 7 of arXiv:2506.06677v2 under CC BY 4.0.' } },
  parts: {
    ideal: 'Ideal', randomDisturbance: 'Random disturbance', observationMismatching: 'Observation mismatching',
    memoryExploration: 'Memory exploration', memoryExecution: 'Memory execution', mix: 'Mix',
  },
  stats: {
    papers: { name: 'Papers', unit: 'count', note: 'How many papers report the overall score on the AllenAI board.' },
    planningAccuracy: { name: 'Average planning accuracy', unit: '%' },
    observationJudgment: { name: 'Observation judgment', unit: '%' },
    averagePlanLength: { name: 'Average plan length', unit: 'count' },
    planEfficiency: { name: 'Plan efficiency', unit: 'index' },
    plannerParameters: { name: 'Planner parameters', unit: 'billions', note: 'Table 7 counts only the planner parameters. The controller has separate weights.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const live = complete(await fetchJson<Payload>(feed));
    const rows = paperRows(await paperHtml(article));
    for (const row of rows) {
      const entry = live.get(row.model);
      if (!entry) {
        row.source = 'paper';
        continue;
      }
      const head = entry.metrics.overall;
      if (head.papers !== 1) throw new Error('Review the RoboCerebra overall reports');
      check(head, row.score);
      for (const [key, name] of Object.entries(suite)) check(entry.metrics[name], row.metrics![key]);
      row.score = head.median;
      row.metrics!.papers = head.papers;
      live.delete(row.model);
    }
    if (live.size) throw new Error('Unmatched RoboCerebra results');
    return rows;
  },
};
export default board;
