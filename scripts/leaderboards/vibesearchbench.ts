// The project leaderboard adds two ReAct settings to Tables 3 and 4 of
// arXiv:2605.27882. The site reports triplet F1 on a 0–100 scale.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const base = 'https://vibebench.github.io/VibeSearchBench.github.io/';
const feed = base + 'data/leaderboard.json';
type Measure = { p: number; r: number; f1: number };
type Result = { avg: Measure; daily: Measure; pro: Measure };
type Behavior = { asst: number; user: number; ratio: number; compact: number };
type Frame = 'react' | 'openclaw';
type Data = {
  metric: string; frameworks: { id: Frame; label: string }[];
  models: ({ name: string } & Partial<Record<Frame, Result>>)[];
  interaction_stats: ({ model: string } & Partial<Record<Frame, Behavior>>)[];
};
// The site omits the appendix. Join only the paper's original model and
// harness pairs after checking all thirteen values shared by Tables 3 and 4.
// Preserve dashes as missing data. Never add these metrics to newer runs.
const shared = new Map<string, number[]>([
  ['Claude Opus 4.6::ReAct', [28.15, 33.47, 29.79, 21.6, 39.2, 25.95, 24.88, 36.34, 27.87, 109.8, 13.3, 8.26, 0.68]],
  ['Claude Opus 4.6::OpenClaw', [29.24, 38.13, 32.55, 24.51, 35.9, 28.04, 26.88, 37.02, 30.3, 93.6, 12.8, 7.31, 0.46]],
  ['DeepSeek-V4-Pro::ReAct', [29.81, 29.54, 28.7, 21.81, 35.41, 25.37, 25.81, 32.48, 27.04, 74.0, 13.9, 5.3, 0.16]],
  ['DeepSeek-V4-Pro::OpenClaw', [28.68, 31.43, 29.11, 22.13, 35.13, 26.16, 25.41, 33.28, 27.64, 82.6, 15.7, 5.28, 0.29]],
  ['Gemini-3.1 Pro::ReAct', [40.88, 16.0, 22.41, 28.33, 25.25, 24.66, 34.61, 20.63, 23.54, 41.0, 14.4, 2.84, 0.0]],
  ['Gemini-3.1 Pro::OpenClaw', [39.48, 15.48, 21.69, 29.37, 24.95, 25.54, 34.43, 20.22, 23.62, 51.2, 14.9, 3.43, 0.01]],
  ['GPT-5.4::ReAct', [19.54, 19.42, 18.94, 18.02, 30.06, 21.13, 18.78, 24.74, 20.04, 99.6, 15.3, 6.51, 1.27]],
  ['GPT-5.4::OpenClaw', [23.52, 22.99, 22.78, 19.22, 25.64, 21.05, 21.37, 24.32, 21.92, 86.5, 19.9, 4.34, 1.36]],
  ['Kimi K2.6::ReAct', [33.11, 23.8, 27.12, 23.47, 31.24, 25.05, 28.29, 27.52, 26.09, 72.0, 15.1, 4.77, 0.07]],
  ['Kimi K2.6::OpenClaw', [32.41, 24.8, 27.4, 23.99, 28.32, 24.93, 28.2, 26.56, 26.17, 55.4, 14.8, 3.73, 0.08]],
  ['Qwen3.5-397B-A17B::ReAct', [23.9, 25.4, 23.65, 20.09, 29.19, 22.02, 22.0, 27.3, 22.84, 67.2, 13.6, 4.96, 0.17]],
  ['Qwen3.5-397B-A17B::OpenClaw', [26.19, 24.03, 24.42, 19.8, 26.72, 21.77, 23.0, 25.38, 23.1, 54.7, 13.9, 3.93, 0.15]],
  ['Seed2.0 Pro::ReAct', [30.25, 23.61, 25.86, 18.16, 28.95, 20.58, 24.21, 26.28, 23.22, 73.0, 14.9, 4.88, 0.01]],
  ['Seed2.0 Pro::OpenClaw', [33.22, 22.12, 25.81, 23.73, 27.53, 24.64, 28.48, 24.83, 25.23, 84.8, 15.9, 5.31, 0.09]],
]);
const pairedFields = [
  'proBestPrecision', 'proBestRecall', 'proBestF1', 'dailyBestPrecision', 'dailyBestRecall', 'dailyBestF1',
  'proSearch', 'proVisit', 'proScholar', 'proPython', 'proInput', 'proOutput',
  'dailySearch', 'dailyVisit', 'dailyScholar', 'dailyPython', 'dailyInput', 'dailyOutput',
];
// Tables 12 and 13. Token counts are in thousands.
const paired = new Map<string, number[]>([
  ['Claude Opus 4.6::ReAct', [31.76, 37.76, 34.5, 25.7, 41.45, 30.04, 115.68, 48.63, 23.13, 6.72, 11976, 107, 141.29, 37.11, 0.41, 11.67, 10969, 89]],
  ['Claude Opus 4.6::OpenClaw', [33.13, 43.2, 37.5, 27.6, 40.42, 32.8, 120.78, 30.14, 20.47, 0.12, 9989, 88, 120.11, 27.36, 0.16, 2.73, 8815, 67]],
  ['DeepSeek-V4-Pro::ReAct', [35.59, 35.36, 34.63, 25.55, 39.26, 29.58, 110.68, 28.87, 8.48, 0.35, 8584, 75, 93.26, 16.99, 0.24, 1.69, 4100, 54]],
  ['DeepSeek-V4-Pro::OpenClaw', [36.45, 38.35, 36.23, 26.41, 40.06, 30.79, 110.6, 20.05, 10.31, 0.73, 7526, 91, 94.14, 15.38, 0.24, 0.9, 5009, 76]],
  ['Gemini-3.1 Pro::ReAct', [48.05, 19.19, 26.73, 32.63, 29.54, 29.49, 30.76, 0.05, 6.65, 2.59, 1446, 46, 35.95, 0.46, 0.1, 7.23, 1340, 45]],
  ['Gemini-3.1 Pro::OpenClaw', [47.06, 18.45, 26.5, 33.2, 28.2, 30.5, 33.14, 0.08, 9.03, 0.79, 2191, 44, 43.9, 1.05, 0.02, 4.57, 2476, 48]],
  ['GPT-5.4::ReAct', [23.58, 23.43, 23.5, 18.02, 30.06, 21.13, 235.84, 56.38, 27.23, 4.45, 10833, 171, 325.32, 51.34, 0.6, 9.92, 10722, 186]],
  ['GPT-5.4::OpenClaw', [27.82, 27.19, 27.5, 22.57, 30.11, 25.8, 156.57, 50.47, 39.94, 0.34, 7537, 145, 197.43, 44.14, 0.56, 1.1, 8376, 119]],
  ['Kimi K2.6::ReAct', [38.28, 27.24, 31.27, 27.94, 34.75, 29.45, 104.75, 16.98, 4.26, 0.3, 5732, 59, 98.22, 15.17, 0.14, 1.47, 4164, 59]],
  ['Kimi K2.6::OpenClaw', [37.16, 29.29, 32.02, 29.68, 33.18, 30.13, 77.71, 8.25, 3.23, 0.46, 3775, 51, 76.05, 9.67, 0.14, 1.28, 3023, 40]],
  ['Qwen3.5-397B-A17B::ReAct', [28.69, 28.95, 27.97, 24.36, 32.67, 26.51, 81.62, 24.01, 10.44, 0.08, 6051, 73, 78.54, 13.13, 0.09, 0.39, 4198, 54]],
  ['Qwen3.5-397B-A17B::OpenClaw', [31.48, 29.58, 29.85, 24.09, 31.38, 26.4, 79.71, 12.58, 16.31, 0.01, 4711, 62, 80.93, 11.07, 0.13, 0.21, 3470, 45]],
  ['Seed2.0 Pro::ReAct', [36.68, 29.03, 31.7, 22.42, 32.79, 25.0, 35.14, 11.25, 1.86, 0.0, 2979, 92, 57.77, 10.32, 0.03, 0.02, 4532, 76]],
  ['Seed2.0 Pro::OpenClaw', [40.99, 27.28, 31.71, 28.32, 32.88, 29.66, 53.09, 11.59, 1.38, 0.0, 5621, 128, 64.14, 7.82, 0.04, 0.02, 6102, 99]],
]);
const errorFields = [
  'compressedPct', 'compressedF1', 'uncompressedF1', 'compressionDelta', 'zeroF1Count', 'overPct', 'underPct',
  'proTurnCorr', 'proShortF1', 'proMidF1', 'proLongF1', 'proRatio', 'dailyRatio',
  'proDismissPct', 'dailyDismissPct', 'proRedirectPct', 'dailyRedirectPct',
];
// Tables 5, 15 and 16. Appendix E specifies ReAct.
const errors = new Map<string, (number | null)[]>([
  ['Claude Opus 4.6::ReAct', [62.0, 0.183, 0.275, -0.092, 6, 54.0, 0.8, -0.304, 0.203, 0.193, 0.148, 8.68, 8.09, 1.8, 3.3, 6.3, 5.6]],
  ['GPT-5.4::ReAct', [72.0, 0.175, 0.259, -0.084, 3, 28.7, 2.0, -0.152, 0.192, 0.197, 0.164, 6.88, 7.42, 1.0, 3.0, 6.0, 4.9]],
  ['DeepSeek-V4-Pro::ReAct', [16.0, 0.15, 0.256, -0.106, 4, 35.2, 3.4, -0.381, 0.251, 0.245, 0.179, 6.24, 4.57, 0.8, 3.3, 5.1, 4.0]],
  ['Kimi K2.6::ReAct', [6.8, 0.151, 0.273, -0.122, 5, 12.3, 8.7, -0.337, 0.281, 0.274, 0.222, 5.52, 4.62, 1.6, 4.3, 5.8, 5.1]],
  ['Qwen3.5-397B-A17B::ReAct', [16.0, 0.135, 0.247, -0.112, 7, 24.7, 4.5, -0.403, 0.249, 0.242, 0.158, 5.16, 5.08, 1.1, 3.6, 5.6, 4.3]],
  ['Seed2.0 Pro::ReAct', [0.8, null, 0.205, null, 28, 28.7, 4.7, -0.303, 0.229, 0.232, 0.167, 4.62, 6.24, 0.6, 2.1, 4.9, 3.4]],
  ['Gemini-3.1 Pro::ReAct', [0.0, null, 0.231, null, 6, 4.2, 46.0, -0.197, 0.218, 0.227, 0.21, 2.88, 3.06, 1.5, 7.9, 5.5, 5.2]],
]);
function assign(metrics: Record<string, number>, fields: string[], values: (number | null)[]) {
  if (values.length !== fields.length) throw new Error('VibeSearchBench: wrong paper table length');
  values.forEach((n, i) => {
    if (n !== null) metrics[fields[i]] = n;
  });
}
const board: Leaderboard = {
  benchmark: 'vibesearchbench', url: base + 'leaderboard.html', feed,
  terms: 'The authors publish this JSON with their public leaderboard and report the original results in arXiv:2605.27882, Tables 3 to 5 and 12 to 16.',
  headline: 'Average triplet F1 across VibeSearch-Pro and VibeSearch-Daily on a 0–100 scale. The leaderboard reports each harness separately.',
  parts: {
    proPrecision: { name: 'Pro precision', group: 'VibeSearch-Pro', unit: 'score', better: 'higher' },
    proRecall: { name: 'Pro recall', group: 'VibeSearch-Pro', unit: 'score', better: 'higher' },
    proBestPrecision: { name: 'Pro best precision', group: 'VibeSearch-Pro', unit: 'score', better: 'higher' },
    proBestRecall: { name: 'Pro best recall', group: 'VibeSearch-Pro', unit: 'score', better: 'higher' },
    proBestF1: { name: 'Pro best F1', group: 'VibeSearch-Pro', unit: 'score', better: 'higher' },
    dailyPrecision: { name: 'Daily precision', group: 'VibeSearch-Daily', unit: 'score', better: 'higher' },
    dailyRecall: { name: 'Daily recall', group: 'VibeSearch-Daily', unit: 'score', better: 'higher' },
    dailyBestPrecision: { name: 'Daily best precision', group: 'VibeSearch-Daily', unit: 'score', better: 'higher' },
    dailyBestRecall: { name: 'Daily best recall', group: 'VibeSearch-Daily', unit: 'score', better: 'higher' },
    dailyBestF1: { name: 'Daily best F1', group: 'VibeSearch-Daily', unit: 'score', better: 'higher' },
    proF1: { name: 'VibeSearch-Pro F1', unit: 'score', better: 'higher' },
    dailyF1: { name: 'VibeSearch-Daily F1', unit: 'score', better: 'higher' },
  },
  stats: {
    ratio: { name: 'Assistant turns per user turn', unit: 'score' },
    compressedPct: { name: 'Trajectories with compression', unit: '%', note: 'Table 5, Pro and Daily under ReAct.' },
    compressedF1: { name: 'Mean F1 with compression', unit: 'score', note: 'Table 5, zero to one scale under ReAct.' },
    uncompressedF1: { name: 'Mean F1 without compression', unit: 'score', note: 'Table 5, zero to one scale under ReAct.' },
    compressionDelta: { name: 'F1 with compression minus F1 without', unit: 'score', note: 'Table 5, zero to one scale under ReAct.' },
    zeroF1Count: { name: 'Trajectories with zero F1', unit: 'count', note: 'Table 5, Pro and Daily under ReAct.' },
    overPct: { name: 'Over-generation', unit: '%', note: 'Table 5, share of ReAct trajectories.' },
    underPct: { name: 'Under-generation', unit: '%', note: 'Table 5, share of ReAct trajectories.' },
    proTurnCorr: { name: 'Pro user turns and F1 correlation', unit: 'score', note: 'Table 15, Pearson correlation under ReAct.' },
    proShortF1: { name: 'Pro F1 with up to 10 turns', unit: 'score', note: 'Table 15, zero to one scale under ReAct.' },
    proMidF1: { name: 'Pro F1 with 11 to 15 turns', unit: 'score', note: 'Table 15, zero to one scale under ReAct.' },
    proLongF1: { name: 'Pro F1 with more than 15 turns', unit: 'score', note: 'Table 15, zero to one scale under ReAct.' },
    proRatio: { name: 'Pro assistant turns per user turn', unit: 'score', note: 'Table 16, ReAct.' },
    dailyRatio: { name: 'Daily assistant turns per user turn', unit: 'score', note: 'Table 16, ReAct.' },
    proDismissPct: { name: 'Pro dismissive user messages', unit: '%', note: 'Table 16, ReAct.' },
    dailyDismissPct: { name: 'Daily dismissive user messages', unit: '%', note: 'Table 16, ReAct.' },
    proRedirectPct: { name: 'Pro redirecting user messages', unit: '%', note: 'Table 16, ReAct.' },
    dailyRedirectPct: { name: 'Daily redirecting user messages', unit: '%', note: 'Table 16, ReAct.' },
    proZeroTrajectories: { name: 'Pro trajectories, no compressions', unit: 'count', note: 'Trajectory count for GPT-5.4 under ReAct in Table 14.' },
    proZeroF1: { name: 'Pro mean triplet F1, no compressions', unit: 'score', note: 'Mean F1 on a zero to one scale for GPT-5.4 under ReAct in Table 14.' },
    proZeroOutput: { name: 'Pro mean output tokens (thousands), no compressions', unit: 'thousands', note: 'Mean output token count in thousands for GPT-5.4 under ReAct in Table 14.' },
    proOneTrajectories: { name: 'Pro trajectories, one compression', unit: 'count', note: 'Trajectory count for GPT-5.4 under ReAct in Table 14.' },
    proOneF1: { name: 'Pro mean triplet F1, one compression', unit: 'score', note: 'Mean F1 on a zero to one scale for GPT-5.4 under ReAct in Table 14.' },
    proOneOutput: { name: 'Pro mean output tokens (thousands), one compression', unit: 'thousands', note: 'Mean output token count in thousands for GPT-5.4 under ReAct in Table 14.' },
    proMultipleTrajectories: { name: 'Pro trajectories, at least two compressions', unit: 'count', note: 'Trajectory count for GPT-5.4 under ReAct in Table 14.' },
    proMultipleF1: { name: 'Pro mean triplet F1, at least two compressions', unit: 'score', note: 'Mean F1 on a zero to one scale for GPT-5.4 under ReAct in Table 14.' },
    proMultipleOutput: { name: 'Pro mean output tokens (thousands), at least two compressions', unit: 'thousands', note: 'Mean output token count in thousands for GPT-5.4 under ReAct in Table 14.' },
    proSearch: { name: 'Pro search calls', unit: 'count', note: 'Average per task from Table 13.' },
    proVisit: { name: 'Pro visit calls', unit: 'count', note: 'Average per task from Table 13.' },
    proScholar: { name: 'Pro scholar calls', unit: 'count', note: 'Average per task from Table 13.' },
    proPython: { name: 'Pro Python calls', unit: 'count', note: 'Average per task from Table 13.' },
    proInput: { name: 'Pro input tokens (thousands)', unit: 'thousands', note: 'Average per task from Table 13.' },
    proOutput: { name: 'Pro output tokens (thousands)', unit: 'thousands', note: 'Average per task from Table 13.' },
    dailySearch: { name: 'Daily search calls', unit: 'count', note: 'Average per task from Table 13.' },
    dailyVisit: { name: 'Daily visit calls', unit: 'count', note: 'Average per task from Table 13.' },
    dailyScholar: { name: 'Daily scholar calls', unit: 'count', note: 'Average per task from Table 13.' },
    dailyPython: { name: 'Daily Python calls', unit: 'count', note: 'Average per task from Table 13.' },
    dailyInput: { name: 'Daily input tokens (thousands)', unit: 'thousands', note: 'Average per task from Table 13.' },
    dailyOutput: { name: 'Daily output tokens (thousands)', unit: 'thousands', note: 'Average per task from Table 13.' },
    avgP: { name: 'Average Precision', unit: 'score', better: 'higher' },
    avgR: { name: 'Average Recall', unit: 'score', better: 'higher' },
    asstTurns: { name: 'Average assistant turns', unit: 'count', better: 'lower' },
    userTurns: { name: 'Average user turns', unit: 'count', better: 'lower' },
    compactions: { name: 'Average context compactions', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const d: Data = JSON.parse(await fetchText(feed));
    if (d.metric !== 'Triplet F1 (%)' || d.frameworks.map(f => f.id + '/' + f.label).sort().join('|') !== 'openclaw/OpenClaw|react/ReAct') {
      throw new Error('VibeSearchBench: changed metric or framework');
    }
    const behavior = new Map(d.interaction_stats.map(b => [b.model, b]));
    if (behavior.size !== d.interaction_stats.length || behavior.size < 7) throw new Error('VibeSearchBench: changed interaction table');
    const rows: LeaderboardRow[] = [];
    const missing = new Set(shared.keys());
    for (const m of d.models) {
      if (!m.react && !m.openclaw) throw new Error('VibeSearchBench: empty model');
      for (const { id, label } of d.frameworks) {
        const result = m[id];
        if (!result) continue;
        const { pro, daily, avg } = result;
        for (const key of ['p', 'r', 'f1'] as const) {
          if (![pro[key], daily[key], avg[key]].every(v => Number.isFinite(v) && v >= 0 && v <= 100) ||
              Math.abs((pro[key] + daily[key]) / 2 - avg[key]) > 0.011) {
            throw new Error('VibeSearchBench: invalid ' + m.name + ' ' + key);
          }
        }
        const metrics: Record<string, number> = {
          avgP: avg.p, avgR: avg.r, proF1: pro.f1, dailyF1: daily.f1,
          proPrecision: pro.p, proRecall: pro.r, dailyPrecision: daily.p, dailyRecall: daily.r,
        };
        const b = behavior.get(m.name)?.[id];
        if (b) {
          if (![b.asst, b.user, b.ratio, b.compact].every(v => Number.isFinite(v) && v >= 0)) throw new Error('VibeSearchBench: bad interaction value');
          Object.assign(metrics, { asstTurns: b.asst, userTurns: b.user, ratio: b.ratio, compactions: b.compact });
        }
        const key = m.name + '::' + label;
        const original = shared.get(key);
        if (original) {
          const observed = [pro.p, pro.r, pro.f1, daily.p, daily.r, daily.f1, avg.p, avg.r, avg.f1, b?.asst, b?.user, b?.ratio, b?.compact];
          if (!missing.delete(key) || original.some((n, i) => n !== observed[i])) {
            throw new Error('VibeSearchBench: paper and live results diverged for ' + key);
          }
          assign(metrics, pairedFields, paired.get(key)!);
          if (id === 'react') assign(metrics, errorFields, errors.get(key)!);
          // Table 14 only covers GPT-5.4 under ReAct on VibeSearch-Pro.
          if (key === 'GPT-5.4::ReAct') Object.assign(metrics, {
            proZeroTrajectories: 22, proZeroF1: 0.248, proZeroOutput: 86,
            proOneTrajectories: 52, proOneF1: 0.185, proOneOutput: 165,
            proMultipleTrajectories: 24, proMultipleF1: 0.117, proMultipleOutput: 272,
          });
        }
        rows.push({ model: m.name, harness: label, score: avg.f1, metrics });
      }
    }
    if (missing.size) throw new Error('VibeSearchBench: incomplete interaction data');
    return checked(rows, 16);
  },
};
export default board;
