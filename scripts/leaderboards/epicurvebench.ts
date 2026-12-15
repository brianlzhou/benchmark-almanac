// EpiCurveBench evaluates structured time-series digitization across 1,000 real-world epidemic curve charts.
// Table 2 reports full-benchmark EpiCurveSimilarity (ECS %), Set 1 and Set 2 splits, and total run inference cost ($).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1409.pdf';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanCell(raw);
  const m = s.match(/^(.+?)\s+(Minimal|High\+Code|High)$/);
  const base = m ? m[1].trim() : s;
  const setting = m
    ? m[2] === 'Minimal'
      ? 'Minimal reasoning'
      : m[2] === 'High+Code'
        ? 'High reasoning + Code'
        : 'High reasoning'
    : undefined;
  let model = base;
  if (/^Qwen3-VL$/i.test(base)) model = 'Qwen3-VL-235B-A22B-Instruct';
  else model = guardSnapshot(base);
  return { model, setting };
}

const board: Leaderboard = {
  benchmark: 'epicurvebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1409/',
  feed: FEED,
  terms: 'Table 2 from the EpiCurveBench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  costPer: 'run',
  parts: {
    set1: { name: 'Set 1', unit: '%' },
    set2: { name: 'Set 2', unit: '%' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 2:\s*ECS \(%\) of all evaluated methods on Epi-/,
      /Performance remains far from saturated/,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*(.{3,30}?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(—|\d+\.\d+)\s*$/);
      if (!m) continue;
      const { model, setting } = mapModel(m[1]);
      const cost = m[5] === '—' ? undefined : Number(m[5]);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: Number(m[2]),
        ...(cost !== undefined ? { cost } : {}),
        metrics: {
          set1: Number(m[3]),
          set2: Number(m[4]),
        },
      });
    }
    if (rows.length < 15) throw new Error(`epicurvebench: expected >= 15 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
