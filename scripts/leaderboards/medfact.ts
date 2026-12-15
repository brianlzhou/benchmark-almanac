import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.12440';

function mapModel(raw: string): { model: string; thinking: boolean } {
  const s = cleanLtxCell(raw);
  if (/^DeepSeek-R1$/i.test(s)) return { model: 'DeepSeek-R1-0528', thinking: false };
  if (/^DeepSeek-V3$/i.test(s)) return { model: 'DeepSeek-V3-0324', thinking: false };
  if (/^GPT-4o$/i.test(s)) return { model: 'gpt-4o-2024-11-20', thinking: false };
  if (/^Gemini 2\.5 Flash$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Flash'), thinking: false };
  if (/^Gemini 2\.5 Pro$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Pro'), thinking: false };
  if (/^Doubao-Seed-1\.6-thinking$/i.test(s)) return { model: 'Doubao-Seed-1.6', thinking: true };
  return { model: s, thinking: false };
}

export default {
  benchmark: 'medfact',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedFact (arXiv:${ARXIV}, Tables 3, 9, and 10), arXiv.org perpetual non-exclusive license.`,
  parts: {
    vcF1: { name: 'Veracity Classification F1', group: 'Fact-Checking Subtasks', unit: '%', better: 'higher' },
  },
  stats: {
    elPrecision: { name: 'Error Localization Precision', unit: '%', better: 'higher' },
    elRecall: { name: 'Error Localization Recall', unit: '%', better: 'higher' },
    vcPrecision: { name: 'Veracity Classification Precision', unit: '%', better: 'higher' },
    vcRecall: { name: 'Veracity Classification Recall', unit: '%', better: 'higher' },
  },
  headline:
    'Error Localization (EL) F1 (%) scaled from 0 to 1 proportions under Zero-shot and CoT prompting from Table 3 of MedFact (arXiv:2509.12440), excluding the Human baseline. Veracity Classification (VC) F1 is in parts and EL/VC precision and recall from Tables 3 and 10 are in stats. Table 9 specifies exact snapshots (DeepSeek-R1-0528, DeepSeek-V3-0324, Qwen/Qwen3-235B-A22B, gpt-4o-2024-11-20, gpt-4.5-preview-2025-02-27, o1-2024-12-17, o3-2025-04-16, claude-3-7-sonnet-20250219, grok-4-0709, Qwen2.5-Max-2025-01-25), while undated Gemini 2.5 Flash and Pro are guarded.',
  aliases: {
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'Qwen3-235B-A22B': 'qwen3-235b-a22b',
    'DeepSeek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
    'GPT-4.5': 'gpt-4-5',
    'o1': 'o1',
    'o3': 'o3',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'Grok-4': 'grok-4',
    'Qwen2.5-Max': 'qwen2-5-max',
    'Doubao-Seed-1.6': 'doubao-seed-1-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const tMain = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /zero-shot and CoT/i.test(tbl.caption),
    );
    const tVc = tables.find(
      (tbl) => /Table 10\b/i.test(tbl.caption) && /Veracity classification/i.test(tbl.caption),
    );
    if (!tMain || !tVc) throw new Error('medfact: Table 3 or Table 10 not found');

    const vcMap = new Map<string, { zsP: number; zsR: number; cotP: number; cotR: number }>();
    for (const r of tVc.rows.slice(2)) {
      if (r.length < 7) continue;
      const name = cleanLtxCell(r[0]);
      if (!name || /^Human$/i.test(name)) continue;
      const nums = r.slice(1, 7).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      vcMap.set(name, {
        zsP: round(v[0] * 100, 2),
        zsR: round(v[1] * 100, 2),
        cotP: round(v[3] * 100, 2),
        cotR: round(v[4] * 100, 2),
      });
    }

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tMain.rows.slice(3)) {
      if (r[0] === 'Open-source') { open = true; continue; }
      if (r[0] === 'Proprietary') { open = false; continue; }
      if (r.length < 9) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || /^Human$/i.test(raw)) continue;
      const nums = r.slice(1, 9).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const vc = vcMap.get(raw);
      if (!vc) throw new Error(`medfact: missing Table 10 VC stats for ${raw}`);
      const mapped = mapModel(raw);
      rows.push({
        model: mapped.model,
        ...(open !== undefined ? { open } : {}),
        setting: mapped.thinking ? 'Zero-shot (thinking)' : 'Zero-shot',
        score: round(v[3] * 100, 2),
        metrics: {
          vcF1: round(v[0] * 100, 2),
          elPrecision: round(v[1] * 100, 2),
          elRecall: round(v[2] * 100, 2),
          vcPrecision: vc.zsP,
          vcRecall: vc.zsR,
        },
      });
      rows.push({
        model: mapped.model,
        ...(open !== undefined ? { open } : {}),
        setting: mapped.thinking ? 'CoT (thinking)' : 'CoT',
        score: round(v[7] * 100, 2),
        metrics: {
          vcF1: round(v[4] * 100, 2),
          elPrecision: round(v[5] * 100, 2),
          elRecall: round(v[6] * 100, 2),
          vcPrecision: vc.cotP,
          vcRecall: vc.cotR,
        },
      });
    }
    if (rows.length !== 42) throw new Error(`medfact: expected 42 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
