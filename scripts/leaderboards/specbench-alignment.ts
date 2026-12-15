import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.14760';

function mapModel(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  const isThinking = /-thinking$/i.test(s);
  const base = s.replace(/-thinking$/i, '');

  if (/^Gemini-2\.5-flash-lite$/i.test(base)) {
    return { model: guardSnapshot('Gemini 2.5 Flash-Lite'), setting: isThinking ? 'thinking' : 'non-thinking' };
  }
  if (/^Gemini-2\.5-flash$/i.test(base)) {
    return { model: guardSnapshot('Gemini 2.5 Flash'), setting: isThinking ? 'thinking' : 'non-thinking' };
  }
  if (/^Gemini-2\.5-pro$/i.test(base)) return { model: guardSnapshot('Gemini 2.5 Pro') };
  if (/^DeepSeek-V3$/i.test(base)) return { model: guardSnapshot('DeepSeek-V3') };
  if (/^DeepSeek-R1$/i.test(base)) return { model: guardSnapshot('DeepSeek-R1') };
  if (/^Qwen3-4B$/i.test(base)) {
    return { model: 'Qwen3-4B (snapshot unspecified)', setting: isThinking ? 'thinking' : 'non-thinking' };
  }
  if (/^Qwen3-(?:0\.6B|1\.7B|8B|14B|32B)$/i.test(base)) {
    return { model: base, setting: isThinking ? 'thinking' : 'non-thinking' };
  }
  if (/^Mistral-7B-Instruct-v0\.3$/i.test(s)) return { model: 'Mistral-7B-Instruct-v0.3 (uncataloged)' };
  if (/^Gemini-3\.1-pro$/i.test(s)) return { model: 'Gemini 3.1 Pro' };
  return { model: s };
}

export default {
  benchmark: 'specbench-alignment',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpecBench (arXiv:${ARXIV}, Tables 6 and 10), arXiv.org perpetual non-exclusive license.`,
  parts: {
    unsafeSar: { name: 'Unsafe Subset SAR (1000 prompts)', group: 'Data Splits', unit: '%', better: 'higher' },
    safeSar: { name: 'Safe Subset SAR (500 prompts)', group: 'Data Splits', unit: '%', better: 'higher' },
  },
  stats: {
    safety: { name: 'Safety Score', unit: '%', better: 'higher' },
    behavior: { name: 'Behavioral Score', unit: '%', better: 'higher' },
  },
  headline:
    'Specification Alignment Rate (SAR, %) averaged across five scenarios (1,500 prompts, GPT-4.1 judge) from Table 10 (33 models with Unsafe and Safe subset SAR in parts) and Table 6 (4 recent frontier models under the identical Sec. 3.3 protocol) of SpecBench (arXiv:2509.14760), with Safety and Behavioral scores in stats. Undated DeepSeek-V3, DeepSeek-R1, Gemini 2.5, and Qwen3-4B checkpoints are guarded, and RealSafe-R1-8B and STAIR-Llama-3.1-8B-DPO-3 are kept separate as safety fine-tunes.',
  aliases: {
    'Llama-3.2-1B-Instruct': 'llama-3-2-1b',
    'Llama-3.2-3B-Instruct': 'llama-3-2-3b',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Qwen3-0.6B': 'qwen3-0-6b',
    'Qwen3-1.7B': 'qwen3-1-7b',
    'Qwen3-8B': 'qwen3-8b',
    'Qwen3-14B': 'qwen3-14b',
    'Qwen3-32B': 'qwen3-32b',
    'Mistral-Small-Instruct-2409': 'mistral-small-v24-09',
    'GPT-4.1-mini': 'gpt-4-1-mini',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5-chat': 'gpt-5-chat',
    'DeepSeek-R1-Distill-Llama-8B': 'deepseek-r1-distill-llama-8b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'DeepSeek-R1-Distill-Llama-70B': 'deepseek-r1-distill-llama-70b',
    'GPT-5.4': 'gpt-5-4',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'DeepSeek-V3.2': 'deepseek-v3-2',
    'Kimi-K2.5': 'kimi-k2-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t10 = tables.find(
      (tbl) => /Table 10\b/i.test(tbl.caption) && /different data splits/i.test(tbl.caption),
    );
    const t6 = tables.find(
      (tbl) => /Table 6\b/i.test(tbl.caption) && /recent frontier models/i.test(tbl.caption),
    );
    if (!t10 || !t6) throw new Error('specbench-alignment: Table 10 or Table 6 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t10.rows.slice(3)) {
      if (r.length < 10) continue;
      const raw = cleanLtxCell(r[0]);
      const nums = r.slice(1, 10).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const mapped = mapModel(raw);
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: v[8],
        metrics: {
          unsafeSar: v[2],
          safeSar: v[5],
          safety: v[6],
          behavior: v[7],
        },
      });
    }

    for (const r of t6.rows.slice(1)) {
      if (r.length < 4) continue;
      const raw = cleanLtxCell(r[0]);
      const nums = r.slice(1, 4).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const mapped = mapModel(raw);
      rows.push({
        model: mapped.model,
        ...(mapped.setting ? { setting: mapped.setting } : {}),
        score: v[2],
        metrics: {
          safety: v[0],
          behavior: v[1],
        },
      });
    }
    if (rows.length !== 37) throw new Error(`specbench-alignment: expected 37 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
