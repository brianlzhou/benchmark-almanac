import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax4-tables.ts';

// Paper Section 4.1 specifies Qwen3-235B-A22B-Instruct/Thinking-2507-FP8 and GPT-4.1 for RAG/memory systems.
const BASE_MAP: Record<string, { model: string; setting?: string }> = {
  'Qwen3-235B-Inst': { model: 'Qwen3-235B-A22B-Instruct-2507' },
  'Qwen3-235B-Think': { model: 'Qwen3-235B-A22B-Thinking-2507' },
  'Gemma3-27B-it': { model: 'Gemma 3 27B' },
  'GPT-5.2 (no thinking)': { model: 'GPT-5.2', setting: 'no thinking' },
  'GPT-5.2 (reason: medium)': { model: 'GPT-5.2', setting: 'reasoning medium' },
  'GPT-5.2 (reason: high)': { model: 'GPT-5.2', setting: 'reasoning high' },
};

const board: Leaderboard = {
  benchmark: 'triggerbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.23459',
  feed: 'https://arxiv.org/html/2606.23459',
  terms: 'Table 3 from the TriggerBench paper (arXiv:2606.23459, CC BY 4.0).',
  headline: 'Overall prospective-memory accuracy across Positive Clean, Positive Overloaded, and Negative Clean splits in the Base Context setting.',
  harnesses: 'system',
  parts: {
    posClean: { name: 'Positive clean', group: 'Split' },
    posOverloaded: { name: 'Positive overloaded', group: 'Split' },
    negClean: { name: 'Negative clean', group: 'Split' },
  },
  stats: {
    allPositivePmAcc: { name: 'All positive PM accuracy', unit: '%', better: 'higher' },
    allPositiveSlotMatch: { name: 'All positive slot match', unit: '%', better: 'higher' },
    context40kPmAcc: { name: '40K context overall PM accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.23459');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /TriggerBench/i.test(t.caption));
    if (!tbl) throw new Error('TriggerBench Table 3 not found');
    const ctx40k = new Map<string, number>();
    let section: 'base' | 'mem' | '40k' = 'base';
    const baseEntries: { raw: string; isMem: boolean; r: string[] }[] = [];
    for (const r of tbl.rows) {
      const label = r[0]?.trim() ?? '';
      if (!label) continue;
      if (/^40K Context$/i.test(label)) {
        section = '40k';
        continue;
      }
      if (/^RAG\s*&\s*Memory Systems/i.test(label)) {
        section = 'mem';
        continue;
      }
      if (/^(?:Base Context|Open Source|Closed-Source|Method)$/i.test(label) || isRefRow(label)) continue;
      const overall = firstNum(r[8]);
      if (overall === undefined) continue;
      if (section === '40k') {
        ctx40k.set(label, overall);
      } else {
        baseEntries.push({ raw: label, isMem: section === 'mem', r });
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const { raw, isMem, r } of baseEntries) {
      const posClean = firstNum(r[2]);
      const posOverloaded = firstNum(r[4]);
      const negClean = firstNum(r[5]);
      const allPosSlot = firstNum(r[6]);
      const allPosPm = firstNum(r[7]);
      const overall = firstNum(r[8])!;
      const c40 = ctx40k.get(raw);
      const metrics: Record<string, number> = {
        ...(posClean !== undefined ? { posClean } : {}),
        ...(posOverloaded !== undefined ? { posOverloaded } : {}),
        ...(negClean !== undefined ? { negClean } : {}),
        ...(allPosPm !== undefined ? { allPositivePmAcc: allPosPm } : {}),
        ...(allPosSlot !== undefined ? { allPositiveSlotMatch: allPosSlot } : {}),
        ...(c40 !== undefined ? { context40kPmAcc: c40 } : {}),
      };
      if (isMem) {
        rows.push({
          model: 'GPT-4.1',
          harness: raw,
          score: overall,
          metrics,
        });
      } else {
        const mapped = BASE_MAP[raw];
        rows.push({
          model: guardSnapshot(mapped ? mapped.model : raw),
          ...(mapped?.setting ? { setting: mapped.setting } : {}),
          score: overall,
          metrics,
        });
      }
    }
    return rows;
  },
};

export default board;
