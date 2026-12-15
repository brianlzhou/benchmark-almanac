import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseAllHtmlTables,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.12864';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

function normKey(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, '');
}

export default {
  benchmark: 'uoj-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from UOJ-Bench (arXiv:2606.12864, Tables 2 and 3), licensed under CC BY-NC-SA 4.0.',
  parts: {
    gen_overall: { name: 'Generation Pass@1 (Overall)', group: 'Tasks', unit: '%', better: 'higher' },
    hack_easy: { name: 'Hack Pass@1 (Easy)', group: 'Tasks', unit: '%', better: 'higher' },
    hack_hard: { name: 'Hack Pass@1 (Hard)', group: 'Tasks', unit: '%', better: 'higher' },
    repair_easy: { name: 'Repair Pass@1 (Easy)', group: 'Tasks', unit: '%', better: 'higher' },
    repair_hard: { name: 'Repair Pass@1 (Hard)', group: 'Tasks', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Pass@1 (%) averaged across Generation Overall (Table 2), Hack Easy/Hard, and Repair Easy/Hard (Table 3) of UOJ-Bench (arXiv:2606.12864). Higher is better. Size-unspecified Qwen3-Coder remains unlinked.',
  aliases: {
    'Gemini-3-pro-preview': 'gemini-3-pro',
    'GPT-5': 'gpt-5',
    'Kimi-k2-thinking': 'kimi-k2-thinking',
    'Deepseek-v3.2': 'deepseek-v3-2',
    'GPT-OSS-120b': 'gpt-oss-120b',
    'Claude-Opus-4-5': 'claude-opus-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const allTables = parseAllHtmlTables(html);
    const t2Tbl = allTables.find(
      (t) =>
        t.rows.some((r) => /Gemini-3-pro-preview/i.test(r[0] ?? '') && r.length >= 6) &&
        t.rows.some((r) => /Qwen3-Coder/i.test(r[0] ?? '')) &&
        t.rows.some((r) => r.some((c) => /Overall/i.test(c))),
    );
    const t3 = tables.find(
      (t) =>
        /Table 3\s*:\s*Direct Evaluation Results for Hack and Repair/i.test(t.caption) &&
        t.rows.some((r) => /Gemini-3-pro-preview/i.test(r[0] ?? '')),
    );
    if (!t2Tbl || !t3) throw new Error('uoj-bench: Tables 2/3 not found');

    const genMap = new Map<string, number>();
    for (const r of t2Tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw === 'Model' || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length >= 5) genMap.set(normKey(raw), nums[4]);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw === 'Model' || isRefRow(raw)) continue;
      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 4) continue;
      const [hackEasy, hackHard, repEasy, repHard] = nums;
      const gen = genMap.get(normKey(raw));
      if (gen === undefined) continue;

      let model = raw;
      let setting: string | undefined;
      if (/^GPT-5-high$/i.test(raw)) {
        model = 'GPT-5';
        setting = 'high';
      } else if (/^Deepseek-v3\.2-thinking$/i.test(raw)) {
        model = 'Deepseek-v3.2';
        setting = 'thinking';
      } else if (/^Qwen3-Coder$/i.test(raw)) {
        model = 'Qwen3-Coder (size unspecified)';
      }

      const hackAvg = (hackEasy + hackHard) / 2;
      const repAvg = (repEasy + repHard) / 2;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((gen + hackAvg + repAvg) / 3, 2),
        metrics: {
          gen_overall: gen,
          hack_easy: hackEasy,
          hack_hard: hackHard,
          repair_easy: repEasy,
          repair_hard: repHard,
        },
      });
    }
    if (rows.length !== 8) throw new Error(`uoj-bench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
