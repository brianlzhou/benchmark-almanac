import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2608.25973';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'scimif',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SciMIF (arXiv:2608.25973, Table 3), dedicated to the public domain under CC0 1.0.',
  parts: {
    chemistry: { name: 'Chemistry ISR', group: 'Disciplines', unit: '%', better: 'higher' },
    geography: { name: 'Geography ISR', group: 'Disciplines', unit: '%', better: 'higher' },
    biology: { name: 'Biology ISR', group: 'Disciplines', unit: '%', better: 'higher' },
    material: { name: 'Material Science ISR', group: 'Disciplines', unit: '%', better: 'higher' },
    physics: { name: 'Physics ISR', group: 'Disciplines', unit: '%', better: 'higher' },
  },
  headline:
    'Overall instruction-level satisfaction rate (ISR, %) averaged across five scientific disciplines (Chemistry, Geography, Biology, Material Science, Physics) from Table 3 of SciMIF (arXiv:2608.25973). Higher is better.',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'Grok-4-Fast': 'grok-4-fast',
    'Gemini-3.1-Pro-Preview': 'gemini-3-1-pro',
    'Claude-Sonnet-4.6': 'claude-sonnet-4-6',
    'Qwen3.5-27B': 'qwen3-5-27b',
    'Qwen3.5-35B-A3B': 'qwen3-5-35b-a3b',
    'Qwen3.5-122B-A10B': 'qwen3-5-122b-a10b',
    'Qwen3.5-397B-A17B': 'qwen3-5-397b-a17b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-14B': 'internvl3-5-14b',
    'InternVL3.5-38B': 'internvl3-5-38b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5.2') &&
        t.rows.some((r) => r[0] === 'InternVL3.5-38B'),
    );
    if (!tbl) throw new Error('scimif: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const model = (r[0] ?? '').trim();
      if (!model || /^(Model|Closed-Source|Open-Source|CSR)$/i.test(model) || isRefRow(model)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 16) continue;
      rows.push({
        model,
        score: nums[15],
        metrics: {
          chemistry: nums[1],
          geography: nums[4],
          biology: nums[7],
          material: nums[10],
          physics: nums[13],
        },
      });
    }
    if (rows.length !== 11) throw new Error(`scimif: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
