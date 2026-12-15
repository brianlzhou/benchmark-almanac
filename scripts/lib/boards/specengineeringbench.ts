import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { chartRows } from './transcribed-chart.ts';
import { fetchText } from '../util.ts';

// The first-party site opens the tests table sorted by F2P. Read its three metric groups
// without executing JavaScript. Cross-check every value against the fixed paper extraction.
const comparison: LeaderboardRow[] = [
  {
    model: 'DeepSeek-V4.1-Flash',
    harness: 'Claude Code',
    score: 27.69,
    open: true,
    metrics: {
      HP: 92.25,
      EC: 71.29,
      CFG: 76.89,
      Num: 86.88,
      fileLR: 76.97,
      fileLP: 76.09,
      functionLR: 48.26,
      functionLP: 55.15,
      hunkLR: 51.36,
      hunkLP: 71.2,
      bugOverall: 37.93,
      bugSingle: 46.19,
      bugMulti: 3.92,
    },
  },
  {
    model: 'Kimi-K3',
    harness: 'Claude Code',
    score: 25.0,
    open: true,
    metrics: {
      HP: 93.48,
      EC: 77.53,
      CFG: 81.2,
      Num: 120.5,
      fileLR: 80.64,
      fileLP: 76.26,
      functionLR: 51.6,
      functionLP: 54.94,
      hunkLR: 51.98,
      hunkLP: 69.72,
      bugOverall: 42.72,
      bugSingle: 52.14,
      bugMulti: 3.92,
    },
  },
  {
    model: 'GLM-5.3',
    harness: 'Claude Code',
    score: 21.33,
    open: true,
    metrics: {
      HP: 94.4,
      EC: 76.64,
      CFG: 80.58,
      Num: 142.02,
      fileLR: 79.78,
      fileLP: 75.42,
      functionLR: 49.39,
      functionLP: 54.92,
      hunkLR: 51.57,
      hunkLP: 68.73,
      bugOverall: 42.34,
      bugSingle: 51.9,
      bugMulti: 2.94,
    },
  },
  {
    model: 'Claude-Sonnet-5',
    harness: 'Claude Code',
    score: 21.78,
    open: false,
    metrics: {
      HP: 90.65,
      EC: 68.23,
      CFG: 72.88,
      Num: 68.74,
      fileLR: 62.89,
      fileLP: 73.82,
      functionLR: 40.08,
      functionLP: 50.49,
      hunkLR: 41.2,
      hunkLP: 66.33,
      bugOverall: 33.14,
      bugSingle: 40.63,
      bugMulti: 2.0,
    },
  },
  {
    model: 'Claude-Opus-5',
    harness: 'Claude Code',
    score: 27.07,
    open: false,
    metrics: {
      HP: 93.16,
      EC: 79.49,
      CFG: 83.39,
      Num: 197.24,
      fileLR: 80.8,
      fileLP: 78.85,
      functionLR: 56.55,
      functionLP: 54.63,
      hunkLR: 55.11,
      hunkLP: 71.9,
      bugOverall: 45.37,
      bugSingle: 54.57,
      bugMulti: 7.84,
    },
  },
  {
    model: 'GPT-5.6-Sol',
    harness: 'Codex',
    score: 34.09,
    open: false,
    metrics: {
      HP: 86.02,
      EC: 72.41,
      CFG: 81.41,
      Num: 32.91,
      fileLR: 79.8,
      fileLP: 75.26,
      functionLR: 52.59,
      functionLP: 58.55,
      hunkLR: 52.22,
      hunkLP: 70.34,
      bugOverall: 43.3,
      bugSingle: 52.38,
      bugMulti: 5.88,
    },
  },
  {
    model: 'GPT-6-Astra',
    harness: 'Codex',
    score: 27.56,
    open: false,
    metrics: {
      HP: 90.37,
      EC: 81.41,
      CFG: 87.01,
      Num: 162.62,
      fileLR: 85.85,
      fileLP: 71.59,
      functionLR: 60.56,
      functionLP: 47.72,
      hunkLR: 59.72,
      hunkLP: 63.27,
      bugOverall: 49.04,
      bugSingle: 59.05,
      bugMulti: 7.84,
    },
  },
];
const fields = [
  'HP',
  'F2P',
  'EC',
  'CFG',
  'Num',
  'fileLR',
  'fileLP',
  'functionLR',
  'functionLP',
  'hunkLR',
  'hunkLP',
  'bugOverall',
  'bugSingle',
  'bugMulti',
];

let table: Promise<LeaderboardRow[]> | undefined;
async function readPaper(): Promise<LeaderboardRow[]> {
  const script = await fetchText('https://tokenwave-ai.github.io/SpecEngineeringBench-Page/script.js');
  if (
    !script.includes("let activeTrack='tests';let sortColumn=1;let ascending=false;") ||
    !script.includes("tests:{headers:['HP ↑','F2P ↑','EC ↑','CFG ↑','Tests / instance'],defaultSort:1") ||
    !script.includes(
      "localization:{headers:['File LR ↑','File LP ↑','Function LR ↑','Function LP ↑','Hunk LR ↑','Hunk LP ↑'],defaultSort:0",
    ) ||
    !script.includes("bugs:{headers:['Overall ↑','Single-file ↑','Multi-file ↑']")
  )
    throw new Error('Review changed SpecEngineeringBench scoring rules');
  const tables = [...script.matchAll(/const models = \[([\s\S]*?)\];\s*const tracks =/g)];
  if (tables.length !== 1) throw new Error('Missing or duplicate score table');
  const lines = tables[0][1]
    .split(/\r?\n/)
    .map((v) => v.trim())
    .filter(Boolean);
  if (lines.length !== comparison.length) throw new Error('Review changed comparison size');
  const seen = new Set<string>();
  for (const line of lines) {
    const m =
      /^\{name:'([^']+)',harness:'([^']+)',family:'(Open-source|Closed-source)',tests:\[([\d.,]+)\],localization:\[([\d.,]+)\],bugs:\[([\d.,]+)\]\},$/.exec(
        line,
      );
    if (!m || seen.has(m[1])) throw new Error('Invalid or repeated model row');
    seen.add(m[1]);
    const row = comparison.find((v) => v.model === m[1]);
    if (!row || row.harness !== m[2] || row.open !== (m[3] === 'Open-source'))
      throw new Error('Model or harness changed');
    const blocks = m.slice(4).map((values) => values.split(','));
    if (blocks.some((v, i) => v.length !== [5, 6, 3][i])) throw new Error('Metric count changed');
    for (const [j, value] of blocks.flat().entries()) {
      if (!/^\d+\.\d{2}$/.test(value) || Number(value) !== (j === 1 ? row.score : row.metrics?.[fields[j]]))
        throw new Error('Site disagrees with paper on ' + fields[j]);
    }
  }
  return chartRows(
    'https://tokenwave-ai.github.io/SpecEngineeringBench-Page/assets/paper.pdf',
    '79ecf994b3993fdb4d9df77089417e5a2d1cb3c90dd8775f5422428ac62c7d32',
    comparison,
  );
}
// No score combines these two tasks. Use each tab's default column and leave the other task out.
export async function specRows(task: 'tests' | 'localization'): Promise<LeaderboardRow[]> {
  const rows = await (table ??= readPaper());
  return rows.map((row) => {
    const { metrics, score: tests, ...model } = row;
    if (!metrics) throw new Error('Missing comparison');
    const { HP, EC, CFG, Num, fileLR, ...defects } = metrics;
    if (task === 'tests') return { ...model, score: tests, metrics: { HP, EC, CFG, Num } as Record<string, number> };
    return { ...model, score: fileLR, metrics: defects };
  });
}
