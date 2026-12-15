import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.07606';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Claude Haiku 4.5': 'claude-haiku-4-5',
  'Claude Opus 4.5': 'claude-opus-4-5',
  'Claude Sonnet 4.5': 'claude-sonnet-4-5',
  'Gemini 3 Pro': 'gemini-3-pro',
  'Gemini 3 Flash': 'gemini-3-flash',
  'GPT-5.2': 'gpt-5-2',
  'GPT-5.1': 'gpt-5-1',
  'GPT-5 mini': 'gpt-5-mini',
  'GPT-5 nano': 'gpt-5-nano',
};

function normKey(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, ' ').trim();
}

export default {
  benchmark: 'proof-of-time',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from Proof of Time (arXiv:2601.07606, Tables 3, 7, and 9), licensed under CC BY 4.0.',
  parts: {
    acc_15: { name: 'Acc@15 Messages', group: 'Test-Time Budget', unit: '%', better: 'higher' },
    acc_30: { name: 'Acc@30 Messages', group: 'Test-Time Budget', unit: '%', better: 'higher' },
    award_pre_cutoff: { name: 'Award Tier (Pre-Cutoff)', group: 'Award Tier', unit: '%', better: 'higher' },
    award_post_cutoff: { name: 'Award Tier (Post-Cutoff)', group: 'Award Tier', unit: '%', better: 'higher' },
  },
  stats: {
    avg_run_tokens_50: { name: 'Avg Total Tokens per Run (Limit 50)', unit: 'tokens', better: 'lower' },
  },
  headline:
    'Sample-weighted overall accuracy (%) at the 50-message agent budget (Acc@50) on Proof of Time from Table 7 of arXiv:2601.07606, paired with Award-tier pre-cutoff and post-cutoff accuracy from Table 3 and token usage from Table 9. Higher is better. Undated Gemini 2.5 Pro and Gemini 2.5 Flash remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t7 = tables.find(
      (t) =>
        /Table 7:\s*Full test-time scaling summary/i.test(t.caption) &&
        t.rows.some((r) => /Claude Haiku 4\.5/i.test(r[0] ?? '')),
    );
    const t3 = tables.find(
      (t) =>
        /Table 3:\s*Pre-cutoff vs\.\s*post-cutoff award-tier/i.test(t.caption) &&
        t.rows.some((r) => /Claude Haiku 4\.5/i.test(r[0] ?? '')),
    );
    const t9 = tables.find(
      (t) =>
        /Table 9:\s*Average total token usage per run/i.test(t.caption) &&
        t.rows.some((r) => /Claude Haiku 4\.5/i.test(r[0] ?? '')),
    );
    if (!t7 || !t3 || !t9) throw new Error('proof-of-time: Tables 3, 7, or 9 not found');

    const awards = new Map<string, { pre: number; post: number }>();
    for (const r of t3.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Model$/i.test(raw)) continue;
      const pre = firstNum(r[1]);
      const post = firstNum(r[2]);
      if (pre !== undefined && post !== undefined) {
        awards.set(normKey(raw), { pre, post });
      }
    }

    const tok50 = new Map<string, number>();
    for (const r of t9.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Model$/i.test(raw)) continue;
      const t50 = firstNum(r[3]);
      if (t50 !== undefined) tok50.set(normKey(raw), t50);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t7.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Model$/i.test(raw)) continue;
      const acc15 = firstNum(r[1]);
      const acc30 = firstNum(r[2]);
      const acc50 = firstNum(r[3]);
      if (acc15 === undefined || acc30 === undefined || acc50 === undefined) continue;

      const model = ALIASES[raw] ? raw : guardSnapshot(raw);
      const metrics: Record<string, number> = {
        acc_15: acc15,
        acc_30: acc30,
      };
      const aw = awards.get(normKey(raw));
      if (aw) {
        metrics.award_pre_cutoff = aw.pre;
        metrics.award_post_cutoff = aw.post;
      }
      const tk = tok50.get(normKey(raw));
      if (tk !== undefined) metrics.avg_run_tokens_50 = tk;

      rows.push({
        model,
        setting: '50-message budget',
        score: acc50,
        metrics,
      });
    }
    if (rows.length !== 11) {
      throw new Error(`proof-of-time: expected 11 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
