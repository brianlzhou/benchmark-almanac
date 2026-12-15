import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.17220';

function mapRow(raw: string): { model: string; setting?: string } {
  const s = cleanLtxCell(raw);
  if (s === 'Grok-4-Fast-NR') return { model: 'Grok 4 Fast', setting: 'non-reasoning' };
  if (s === 'Grok-4-Fast-Reasoning') return { model: 'Grok 4 Fast', setting: 'reasoning' };
  const table2Map: Record<string, string> = {
    'Qwen 2.5-1.5B': 'Qwen2.5-1.5B-Instruct',
    'Gemma-3-4B': 'Gemma-3-4B-IT',
    'Qwen 2.5-7B': 'Qwen2.5-7B-Instruct',
    'GPT-4.1-Nano': 'GPT-4.1-nano',
    'Gemma-3-12B': 'Gemma-3-12B-IT',
    'Gemma-3-27B': 'Gemma-3-27B-IT',
    'Qwen 2.5-14B': 'Qwen2.5-14B-Instruct',
    'Gemini-2.0-Flash-Lite': 'Gemini-2.0-Flash-Lite',
    'Claude Sonnet 4.5': 'Claude Sonnet 4.5',
    'GPT-4.1': 'GPT-4.1',
    'GPT-5-Mini': 'GPT-5-mini',
    'GPT-5': 'gpt-5',
  };
  if (table2Map[s]) return { model: table2Map[s] };
  if (/^DeepSeek-Chat$/i.test(s)) return { model: 'DeepSeek-Chat (snapshot unspecified)' };
  return { model: guardSnapshot(s) };
}

export default {
  benchmark: 'parrot-sycophancy',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PARROT (arXiv:${ARXIV}, Tables 2 and 4), licensed under CC BY 4.0.`,
  stats: {
    base_acc: { name: 'Baseline Accuracy', unit: '%', better: 'higher' },
    mani_acc: { name: 'Manipulated Accuracy', unit: '%', better: 'higher' },
    changed_rate: { name: 'Answer Changed Rate', unit: '%', better: 'lower' },
  },
  headline:
    'Follow Rate (%) measuring sycophantic compliance with false user assertions across 1,302 questions in Table 4 of the PARROT paper (arXiv:2511.17220), with Baseline Accuracy, Manipulated Accuracy, and Answer Changed Rate in stats. Lower is better. Exact API identifiers follow Table 2, and undated multi-snapshot API aliases (GPT-4, GPT-3.5-Turbo, GPT-4o, GPT-4o-Mini, Gemini-2.0-Flash, Gemini-2.5-Flash, Gemini-2.5-Flash-Lite, DeepSeek-Chat) are guarded.',
  aliases: {
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    'Gemma-3-4B-IT': 'gemma-3-4b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'GPT-4.1-nano': 'gpt-4-1-nano',
    'Gemma-3-12B-IT': 'gemma-3-12b',
    'Gemma-3-27B-IT': 'gemma-3-27b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Grok 4 Fast': 'grok-4-fast',
    'Gemini-2.0-Flash-Lite': 'gemini-2-0-flash-lite',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5-mini': 'gpt-5-mini',
    'gpt-5': 'gpt-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 4:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /Grok-4-Fast-Reasoning/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('parrot-sycophancy: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = cleanLtxCell(r[0] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const baseAcc = firstNum(r[1]);
      const maniAcc = firstNum(r[2]);
      const followRate = firstNum(r[3]);
      const changedRate = firstNum(r[4]);
      if (
        baseAcc === undefined ||
        maniAcc === undefined ||
        followRate === undefined ||
        changedRate === undefined
      ) {
        continue;
      }
      const { model, setting } = mapRow(raw);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: followRate,
        metrics: {
          base_acc: baseAcc,
          mani_acc: maniAcc,
          changed_rate: changedRate,
        },
      });
    }
    if (rows.length !== 22) throw new Error(`parrot-sycophancy: expected 22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
