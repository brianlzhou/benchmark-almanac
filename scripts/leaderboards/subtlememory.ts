import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.05761';

const board: Leaderboard = {
  benchmark: 'subtlememory',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  harnesses: 'system',
  terms: 'Tables 1 and 13 from the SubtleMemory paper (arXiv:2606.05761).',
  headline: 'Overall answer correctness rate (%) across 1,522 queries for 11 non-oracle memory systems paired with GPT-5.4 or GPT-OSS-120B (Table 1).',
  parts: {
    complementary: { name: 'Complementary', group: 'Memory relation', note: 'Overall Complementary relation accuracy (Table 1)' },
    nuanced: { name: 'Nuanced', group: 'Memory relation', note: 'Overall Nuanced relation accuracy (Table 1)' },
    contradictory: { name: 'Contradictory', group: 'Memory relation', note: 'Contradictory relation accuracy (Table 1)' },
  },
  stats: {
    multiEvidence: { name: 'Multi-evidence', unit: '%', better: 'higher', note: 'Complementary multi-evidence subtype accuracy (Table 1)' },
    anyOne: { name: 'Any-one', unit: '%', better: 'higher', note: 'Complementary any-one subtype accuracy (Table 1)' },
    temporal: { name: 'Temporal', unit: '%', better: 'higher', note: 'Nuanced temporal subtype accuracy (Table 1)' },
    contextual: { name: 'Contextual', unit: '%', better: 'higher', note: 'Nuanced contextual subtype accuracy (Table 1)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /SubtleMemory/i.test(t.caption));
    if (!t1) throw new Error('subtlememory: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let baseModel = '';
    for (const r of t1.rows.slice(2)) {
      const c0 = r[0]?.trim() ?? '';
      const bm = c0.match(/^Base Model:\s*(.+)$/i);
      if (bm) {
        baseModel = bm[1].trim().replace(/^GPT-OSS-120B$/i, 'gpt-oss-120b');
        continue;
      }
      if (!baseModel || !c0 || isRefRow(c0) || /^Oracle$/i.test(c0)) continue;
      const multi = firstNum(r[1]);
      const anyOne = firstNum(r[2]);
      const comp = firstNum(r[3]);
      const temp = firstNum(r[4]);
      const ctx = firstNum(r[5]);
      const nuan = firstNum(r[6]);
      const contr = firstNum(r[7]);
      const all = firstNum(r[8]);
      if (all === undefined) continue;

      const metrics: Record<string, number> = {};
      if (comp !== undefined) metrics.complementary = round(comp);
      if (nuan !== undefined) metrics.nuanced = round(nuan);
      if (contr !== undefined) metrics.contradictory = round(contr);
      if (multi !== undefined) metrics.multiEvidence = round(multi);
      if (anyOne !== undefined) metrics.anyOne = round(anyOne);
      if (temp !== undefined) metrics.temporal = round(temp);
      if (ctx !== undefined) metrics.contextual = round(ctx);

      rows.push({
        model: guardSnapshot(baseModel),
        harness: c0,
        score: round(all),
        metrics,
      });
    }
    // Table 13 reports the main scores. Tables 14 and 17 instead bound Oracle gaps.
    const intervals = tables.find((t) => /^Table 13\b/.test(t.caption) && t.rows[0][2] === '95% CI');
    if (!intervals) throw new Error('subtlememory: Table 13 not found');
    let model = '';
    for (const [method, center, interval] of intervals.rows.slice(1)) {
      const group = method.match(/^Base Model:\s*(.+)$/);
      if (group) {
        model = guardSnapshot(group[1].replace(/^GPT-OSS-120B$/, 'gpt-oss-120b'));
        continue;
      }
      if (method === 'Oracle') continue;
      const hits = rows.filter((r) => r.model === model && r.harness === method);
      const ci = interval.match(/^\[(\d+\.\d+)%,\s*(\d+\.\d+)%\]$/);
      if (hits.length !== 1 || !ci || hits[0].low !== undefined || firstNum(center) !== hits[0].score ||
          !(Number(ci[1]) <= hits[0].score && hits[0].score <= Number(ci[2])))
        throw new Error('subtlememory: inconsistent interval for ' + model + ' / ' + method);
      hits[0].low = Number(ci[1]);
      hits[0].high = Number(ci[2]);
    }
    if (rows.some((r) => r.low === undefined)) throw new Error('subtlememory: incomplete Table 13');
    return rows;
  },
};

export default board;
