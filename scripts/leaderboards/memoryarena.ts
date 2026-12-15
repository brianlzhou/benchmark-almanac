import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2602.16313';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

// Section 4.1 explicitly identifies the Table 3 task agent as GPT-5-mini.
const KNOWN: Record<string, string> = {
  'GPT-5 mini': 'gpt-5-mini',
  'GPT-4.1-mini': 'gpt-4-1-mini',
  'Gemini-3-Flash': 'gemini-3-flash',
  'Claude-Sonnet-4.5': 'claude-sonnet-4-5',
  'Claude-Sonnet-4.6': 'claude-sonnet-4-6',
};

function parseSplitNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const fixed = raw.replace(/(\d)\s+(\d)/g, '$1$2').replace(/(\d)\s*\.\s*(\d)/g, '$1.$2');
  return firstNum(fixed);
}

function mapSystem(raw: string, baseModel: string): { harness: string; models?: string[] } {
  if (/^Text-Embedding-3-Small$/i.test(raw)) {
    return { harness: 'Dense RAG', models: [baseModel, 'text-embedding-3-small'] };
  }
  return { harness: raw };
}

export default {
  benchmark: 'memoryarena',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from MemoryArena (arXiv:2602.16313, Tables 3 and 5), available under the arXiv perpetual non-exclusive license.',
  harnesses: 'system',
  parts: {
    shopping: { name: 'Bundled Web Shopping (SR)', group: 'Environment' },
    travel: { name: 'Group Travel Planning (SR)', group: 'Environment' },
    search: { name: 'Progressive Web Search (SR)', group: 'Environment' },
    math: { name: 'Formal Reasoning: Math (SR)', group: 'Environment' },
    phys: { name: 'Formal Reasoning: Physics (SR)', group: 'Environment' },
  },
  stats: {
    shopping_ps: { name: 'Shopping Progress Score', unit: '%', better: 'higher' },
    travel_ps: { name: 'Travel Progress Score', unit: '%', better: 'higher' },
    travel_sps: { name: 'Travel Soft Progress Score', unit: '%', better: 'higher' },
    search_ps: { name: 'Search Progress Score', unit: '%', better: 'higher' },
    math_ps: { name: 'Math Progress Score', unit: '%', better: 'higher' },
    phys_ps: { name: 'Physics Progress Score', unit: '%', better: 'higher' },
  },
  aliases: KNOWN,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const tbl3 = tables.find(
      (t) =>
        /Table 3\s*:/i.test(t.caption) &&
        t.rows.some((r) => /Claude-Sonnet-4\.5/i.test(r[0] ?? '')),
    );
    const tbl5 = tables.find(
      (t) =>
        /Table 5\s*:/i.test(t.caption) &&
        t.rows.some((r) => /Claude-Sonnet-4\.6/i.test(r[0] ?? '')),
    );
    if (!tbl3) throw new Error('memoryarena: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let section: 'long' | 'mem' | 'rag' = 'long';

    for (const r of tbl3.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/Long Context$/i.test(raw)) {
        section = 'long';
        continue;
      }
      if (/Memory Agents$/i.test(raw)) {
        section = 'mem';
        continue;
      }
      if (/RAG Systems$/i.test(raw)) {
        section = 'rag';
        continue;
      }
      if (isRefRow(raw) || /\bAvg$/i.test(raw)) continue;

      // r[1] is Memory Type ("0D", "1D", "2D"), so slice numeric columns from r[2].
      const nums = r.slice(2).map(parseSplitNum).filter((n): n is number => n !== undefined);
      if (nums.length < 12) continue;
      const [shSr, shPs, trSr, trPs, trSps, seSr, sePs, maSr, maPs, phSr, phPs, allSr] = nums;

      const model =
        section === 'long'
          ? /^GPT-5\.1-mini$/i.test(raw)
            ? 'GPT-5 mini'
            : raw
          : 'GPT-5 mini';
      const sys = section === 'long' ? undefined : mapSystem(raw, model);

      rows.push({
        model,
        ...(sys ? { harness: sys.harness } : {}),
        ...(sys?.models ? { models: sys.models } : {}),
        score: round(allSr * 100, 1),
        metrics: {
          shopping: round(shSr * 100, 1),
          travel: round(trSr * 100, 1),
          search: round(seSr * 100, 1),
          math: round(maSr * 100, 1),
          phys: round(phSr * 100, 1),
          shopping_ps: round(shPs * 100, 1),
          travel_ps: round(trPs * 100, 1),
          travel_sps: round(trSps * 100, 1),
          search_ps: round(sePs * 100, 1),
          math_ps: round(maPs * 100, 1),
          phys_ps: round(phPs * 100, 1),
        },
      });
    }

    if (tbl5) {
      for (const r of tbl5.rows) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const nums = r.slice(1).map(parseSplitNum).filter((n): n is number => n !== undefined);
        if (nums.length < 11) continue;
        const [shSr, shPs, trSr, trPs, trSps, seSr, sePs, maSr, maPs, phSr, phPs] = nums;
        const isBase = /^Claude-Sonnet-4\.6$/i.test(raw);
        const avgSr = (shSr + trSr + seSr + maSr + phSr) / 5;
        const sys = isBase ? undefined : mapSystem(raw, 'Claude-Sonnet-4.6');
        rows.push({
          model: 'Claude-Sonnet-4.6',
          ...(sys ? { harness: sys.harness } : {}),
          ...(sys?.models ? { models: sys.models } : {}),
          score: round(avgSr * 100, 1),
          metrics: {
            shopping: round(shSr * 100, 1),
            travel: round(trSr * 100, 1),
            search: round(seSr * 100, 1),
            math: round(maSr * 100, 1),
            phys: round(phSr * 100, 1),
            shopping_ps: round(shPs * 100, 1),
            travel_ps: round(trPs * 100, 1),
            travel_sps: round(trSps * 100, 1),
            search_ps: round(sePs * 100, 1),
            math_ps: round(maPs * 100, 1),
            phys_ps: round(phPs * 100, 1),
          },
        });
      }
    }

    if (rows.length !== 18) throw new Error(`memoryarena: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
