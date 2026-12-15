import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

// PrefDisco (arXiv:2510.00177, ICLR 2026)
// Table 2: Normalized preference alignment (PREFALIGN) scores (%) of 21 frontier
// models across 10 reasoning benchmarks (1,000 scenarios each, 10,000 total).
// 100.0 = oracle preference alignment, 0.0 = baseline (no personalization),
// negative = personalization degraded alignment below baseline.
// Overall score is the unweighted mean across all 10 equal-sized benchmarks.
//
// Model snapshots verified from Appendix A (Model Configurations):
//   OpenAI: gpt-4o (undated -> guard), gpt-4.1, o1, o3, o1-mini, o3-mini, o4-mini
//   Google: gemini-1.5-flash/pro, gemini-2.0-flash, gemini-2.5-flash-lite/flash/pro
//           (all undated -> guard); gemini-2.0-flash-lite (single snapshot)
//   Anthropic: claude-sonnet-4, claude-opus-4, claude-3.7-sonnet, claude-3.5-haiku,
//              claude-3.5-sonnet-v2 (Oct 2024), claude-3.5-sonnet-v1 (Jun 2024),
//              claude-3-opus (2024-02-29)

const ARXIV_ID = '2510.00177';
const URL = `https://arxiv.org/abs/${ARXIV_ID}`;
const FEED = `https://arxiv.org/html/${ARXIV_ID}`;

const TASK_KEYS = [
  'math',
  'aime',
  'logiqa',
  'mascqa',
  'medqa',
  'scienceqa',
  'mmlu',
  'simpleqa',
  'commonsenseqa',
  'socialiqa',
] as const;

type TaskKey = (typeof TASK_KEYS)[number];

function mapPrefDiscoModel(family: string, col: string): string {
  const f = cleanLtxCell(family).toLowerCase();
  const c = cleanLtxCell(col).toLowerCase();

  if (f === 'openai') {
    if (c === 'gpt-4o') return guardSnapshot('GPT-4o');
    if (c === 'gpt-4.1') return 'GPT-4.1';
    if (c === 'o1') return 'o1';
    if (c === 'o3') return 'o3';
    if (c === 'o1-mini') return 'o1-mini';
    if (c === 'o3-mini') return 'o3-mini';
    if (c === 'o4-mini') return 'o4-mini';
    return guardSnapshot(col);
  }

  if (f === 'gemini') {
    if (c === '2.0-flash-lite') return 'Gemini 2.0 Flash-Lite';
    if (c === '2.5-flash-lite') {
      return 'Gemini 2.5 Flash-Lite (snapshot unspecified)';
    }
    return guardSnapshot(`Gemini ${c}`);
  }

  if (f === 'claude') {
    if (c === 'sonnet-4') return 'Claude Sonnet 4';
    if (c === 'opus-4') return 'Claude Opus 4';
    if (c === '3-7-sonnet') return 'Claude 3.7 Sonnet';
    if (c === '3-5-haiku') return 'Claude 3.5 Haiku';
    if (c === '3-5-sonnet-v2') return 'Claude 3.5 Sonnet (October 2024)';
    if (c === '3-5-sonnet-v1') return 'Claude 3.5 Sonnet';
    if (c === '3-opus') return 'Claude 3 Opus';
    return guardSnapshot(`Claude ${c}`);
  }

  return guardSnapshot(`${family} ${col}`);
}

export default {
  benchmark: 'prefdisco',
  url: URL,
  feed: FEED,
  static: 'paper',
  headline:
    'Mean normalized PREFALIGN score (%) across ten benchmarks in PrefDisco Discovery mode (Table 2), where 100% matches Oracle personalization and 0% equals unpersonalized Baseline.',
  terms: 'Published under CC BY 4.0 (arXiv:2510.00177).',
  parts: {
    math: { name: 'MATH-500', unit: '%' },
    aime: { name: 'AIME', unit: '%' },
    logiqa: { name: 'LogiQA', unit: '%' },
    mascqa: { name: 'MascQA', unit: '%' },
    medqa: { name: 'MedQA', unit: '%' },
    scienceqa: { name: 'ScienceQA', unit: '%' },
    mmlu: { name: 'MMLU', unit: '%' },
    simpleqa: { name: 'SimpleQA', unit: '%' },
    commonsenseqa: { name: 'CommonsenseQA', unit: '%' },
    socialiqa: { name: 'SocialIQA', unit: '%' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const table = tables.find(
      (t) =>
        /Table\s*2\b/i.test(t.caption) &&
        /Normalized preference alignment/i.test(t.caption),
    );
    if (!table) throw new Error('prefdisco: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let currentFamily = '';
    let currentModels: string[] = [];
    let scoresByModel: Record<string, Record<TaskKey, number>> = {};

    const flushGroup = (): void => {
      for (const m of currentModels) {
        const taskMap = scoresByModel[m];
        if (!taskMap) continue;
        const vals = TASK_KEYS.map((k) => taskMap[k]).filter(
          (v): v is number => typeof v === 'number',
        );
        if (vals.length !== TASK_KEYS.length) continue;
        const mean = round(
          vals.reduce((a, b) => a + b, 0) / vals.length,
          2,
        );
        rows.push({
          model: m,
          score: mean,
          metrics: { ...taskMap },
        });
      }
      currentModels = [];
      scoresByModel = {};
    };

    for (const r of table.rows) {
      if (r.length < 2) continue;
      const first = cleanLtxCell(r[0] ?? '').toLowerCase();
      if (first === 'openai' || first === 'gemini' || first === 'claude') {
        flushGroup();
        currentFamily = first;
        currentModels = r
          .slice(1)
          .map((c) => cleanLtxCell(c))
          .filter(Boolean)
          .map((c) => mapPrefDiscoModel(currentFamily, c));
        scoresByModel = Object.fromEntries(
          currentModels.map((m) => [m, {} as Record<TaskKey, number>]),
        );
        continue;
      }

      if (!currentFamily || !TASK_KEYS.includes(first as TaskKey)) continue;
      const taskKey = first as TaskKey;
      for (let i = 0; i < currentModels.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) {
          scoresByModel[currentModels[i]!]![taskKey] = v;
        }
      }
    }
    flushGroup();

    if (rows.length < 21) {
      throw new Error(
        `prefdisco: expected 21 model rows from Table 2, got ${rows.length}`,
      );
    }

    return rows;
  },
} satisfies Leaderboard;
