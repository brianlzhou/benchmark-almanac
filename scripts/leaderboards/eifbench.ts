// The source reports no overall score. The headline is the plain mean Instruction-Level Accuracy (ILA %) across Plain Text, Dyadic Dialogue, and Multi-party Dialogue, computed by this importer.
// Reads Table 4 from the EIFBench arXiv HTML paper, keeping mean Constraint-Level Accuracy (CLA %) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2506.08375';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'eifbench',
  url: 'https://arxiv.org/abs/2506.08375',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Table 4 reports three task categories without an aggregate column, so this is the plain mean Instruction-Level Accuracy (ILA %) across Plain Text, Dyadic Dialogue, and Multi-party Dialogue.',
  parts: {
    plainText: 'Plain Text (ILA)',
    dyadicDialogue: 'Dyadic Dialogue (ILA)',
    multiPartyDialogue: 'Multi-party Dialogue (ILA)',
  },
  stats: {
    claMean: { name: 'Constraint-Level Accuracy (CLA)', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-o3-mini': 'o3-mini',
    'LLaMA3.1-8B-Instruct': 'llama-3-1-8b',
    'LLaMA3.1-70B-Instruct': 'llama-3-1-70b',
    'Qwen2-7B-Instruct': 'qwen2-7b',
    'Qwen2-72B-Instruct': 'qwen2-72b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t.length >= 20 && t[0]?.[0] === 'Model' && t[0]?.includes('Plain Text') && t[0]?.includes('Multi-party Dialogue'));
    if (!table) throw new Error('EIFBench Table 4 missing');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of table.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-Source LLMs') { open = true; continue; }
      if (groupLabel === 'Closed-Source LLMs') { open = false; continue; }
      const raw = r[0]?.trim();
      if (!raw || r[1] === '') continue;
      const pIla = num(r[1]), pCla = num(r[2]);
      const dIla = num(r[3]), dCla = num(r[4]);
      const mIla = num(r[5]), mCla = num(r[6]);
      if ([pIla, pCla, dIla, dCla, mIla, mCla].some((v) => v === undefined)) continue;
      const noThink = /\bw\/o thinking$/i.test(raw);
      const model = raw.replace(/\s+w\/o thinking$/i, '').trim();
      rows.push({
        model,
        ...(open !== undefined ? { open } : {}),
        ...(noThink ? { setting: 'non-thinking' } : {}),
        score: r2(((pIla! + dIla! + mIla!) / 3) * 100),
        metrics: {
          plainText: r2(pIla! * 100),
          dyadicDialogue: r2(dIla! * 100),
          multiPartyDialogue: r2(mIla! * 100),
          claMean: r2(((pCla! + dCla! + mCla!) / 3) * 100),
        },
      });
    }
    return checked(rows, 18);
  },
};

export default board;
