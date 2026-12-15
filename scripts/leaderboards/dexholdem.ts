import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2605.18727';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'dexholdem',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from DexHoldem (arXiv:2605.18727, Tables 2 and 12), arXiv perpetual non-exclusive license.',
  harnesses: 'system',
  parts: {
    ls: { name: 'Layout State (LS)', group: 'Perception', unit: '%', better: 'higher' },
    to: { name: 'Table Objects (TO)', group: 'Perception', unit: '%', better: 'higher' },
    bi: { name: 'Board Identification (BI)', group: 'Perception', unit: '%', better: 'higher' },
    cc: { name: 'Chip Count (CC)', group: 'Perception', unit: '%', better: 'higher' },
    cb: { name: 'Card Back (CB)', group: 'Perception', unit: '%', better: 'higher' },
    rci: { name: 'Rank Card ID (RCI)', group: 'Perception', unit: '%', better: 'higher' },
    oci: { name: 'Opponent Card ID (OCI)', group: 'Perception', unit: '%', better: 'higher' },
    so: { name: 'Scene Order (SO)', group: 'Perception', unit: '%', better: 'higher' },
  },
  stats: {
    category_avg: { name: 'Category Average Accuracy', unit: '%', better: 'higher' },
  },
  headline:
    'Strict problem-level exact match accuracy (Overall, %) across 36 tabletop perception problems (average of three runs) from Table 2 of DexHoldem (arXiv:2605.18727), with per-category accuracies in parts. Higher is better. Table 12 specifies native agent harnesses Codex, Claude Code, and Gemini CLI.',
  aliases: {
    'GPT 6 Astra': 'gpt-6-astra',
    'GPT 6 Sol': 'gpt-6-sol',
    'GPT 5.6 Sol': 'gpt-5-6-sol',
    'GPT 5.6 Luna': 'gpt-5-6-luna',
    'GPT 5.5': 'gpt-5-5',
    'GPT 5.4': 'gpt-5-4',
    'GPT 5.4 mini': 'gpt-5-4-mini',
    'Opus 5.5': 'claude-opus-5-5',
    'Sonnet 5': 'claude-sonnet-5',
    'Opus 4.7': 'claude-opus-4-7',
    'Sonnet 4.6': 'claude-sonnet-4-6',
    'Haiku 4.5': 'claude-haiku-4-5',
    'Gemini 3 Flash': 'gemini-3-flash',
    'Gemini 3.1 Flash L.': 'gemini-3-1-flash-lite',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2:\s*Per-perceiver accuracy on perception bench/i.test(t.caption) &&
        t.rows.some((r) => r.includes('GPT 6 Astra')),
    );
    if (!tbl) throw new Error('dexholdem: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      let model = '';
      let numStart = 1;
      const c0 = (r[0] ?? '').trim();
      const c1 = (r[1] ?? '').trim();
      if (!c0 || /^(Codex|Claude Code|Gemini CLI|Harness)$/i.test(c0)) {
        model = c1;
        numStart = 2;
      } else {
        model = c0;
        numStart = 1;
      }
      if (!model || model === 'Perceiver' || isRefRow(model)) continue;
      const nums = r.slice(numStart).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 10) continue;
      const [overall, ls, to, bi, cc, cb, rci, oci, so, catAvg] = nums;
      const harness = /^GPT/i.test(model)
        ? 'Codex'
        : /^(Opus|Sonnet|Haiku)/i.test(model)
          ? 'Claude Code'
          : /^Gemini/i.test(model)
            ? 'Gemini CLI'
            : undefined;
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        score: overall,
        metrics: {
          ls,
          to,
          bi,
          cc,
          cb,
          rci,
          oci,
          so,
          category_avg: catAvg,
        },
      });
    }
    if (rows.length !== 14) throw new Error(`dexholdem: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
