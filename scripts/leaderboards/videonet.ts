import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.02834';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const KNOWN: Record<string, string> = {
  'Gemini 3.1 Pro': 'gemini-3-1-pro',
  'Gemini 3 Flash': 'gemini-3-flash',
  'GPT-5.4': 'gpt-5-4',
  'GPT-5': 'gpt-5',
  'InternVL3.5-8B': 'internvl3-5-8b',
  'Molmo2-8B': 'molmo2-8b',
};

export default {
  benchmark: 'videonet',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from VideoNet (arXiv:2605.02834, Table 3), licensed under CC BY 4.0.',
  parts: {
    beauty: { name: 'Beauty', group: 'Domains', unit: '%', better: 'higher' },
    crafts: { name: 'Crafts', group: 'Domains', unit: '%', better: 'higher' },
    dance: { name: 'Dance', group: 'Domains', unit: '%', better: 'higher' },
    food: { name: 'Food', group: 'Domains', unit: '%', better: 'higher' },
    hobbies: { name: 'Hobbies', group: 'Domains', unit: '%', better: 'higher' },
    medical: { name: 'Medical', group: 'Domains', unit: '%', better: 'higher' },
    sports: { name: 'Sports', group: 'Domains', unit: '%', better: 'higher' },
  },
  headline:
    'Overall multiple-choice action recognition accuracy (%) across seven domains on VideoNet from Table 3 of arXiv:2605.02834. Higher is better. Random baseline is excluded, bare Qwen3-VL-8B lacks an Instruct/Thinking tag, and fine-tuned Molmo2-4B +FT remains unlinked.',
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3\s*:\s*Multiple-choice evaluation results/i.test(t.caption) &&
        t.rows.some((r) => r.includes('Gemini 3.1 Pro')),
    );
    if (!tbl) throw new Error('videonet: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      const hasGroup = !c0 || /^(Closed|Open Weight|Fully Open)$/i.test(c0);
      const raw = hasGroup ? c1 : c0;
      const numStart = hasGroup ? 2 : 1;
      if (!raw || /^(Model Name|Random)$/i.test(raw) || isRefRow(raw)) continue;
      const nums = r.slice(numStart).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 8) continue;
      const [beauty, crafts, dance, food, hobbies, medical, sports, overall] = nums;
      let model = raw;
      if (raw === 'Molmo2-4B (base)') model = 'Molmo2-4B Base';
      else if (raw === 'Molmo2-4B (FT)') model = 'Molmo2-4B +FT';
      else if (!KNOWN[raw]) model = guardSnapshot(raw);
      rows.push({
        model,
        score: overall,
        metrics: { beauty, crafts, dance, food, hobbies, medical, sports },
      });
    }
    if (rows.length !== 9) throw new Error(`videonet: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
