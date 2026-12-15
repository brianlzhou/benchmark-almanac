import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function normalizeSlug(slug: string): string {
  const bare = slug.trim().replace(/^[^/]+\//, '');
  if (/^gemini-2\.5-flash$/i.test(bare)) return guardSnapshot('Gemini 2.5 Flash');
  if (/^gemini-2\.5-pro$/i.test(bare)) return guardSnapshot('Gemini 2.5 Pro');
  return guardSnapshot(bare);
}

const board: Leaderboard = {
  benchmark: 'intent2tx',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.27763',
  feed: 'https://arxiv.org/html/2604.27763',
  terms: 'Tables 1, 2, and 3 from the Intent2Tx paper (arXiv:2604.27763, CC BY 4.0).',
  headline: 'Plain mean of single-step and multi-step final scores (scaled to percentage) under the Retrieval setting on Intent2Tx.',
  aliases: {
    'kimi-k2-0905': 'kimi-k2-sep-2025',
    'qwen3-235b-a22b-2507': 'qwen3-235b-a22b-instruct-jul-2025',
    'ministral-14b-2512': 'ministral-3-14b',
  },
  parts: {
    retSingle: 'Retrieval Single-Step Final',
    retMulti: 'Retrieval Multi-Step Final',
  },
  stats: {
    directMean: { name: 'Direct Mean Final Score', unit: '%', better: 'higher' },
    dirSingle: { name: 'Direct Single-Step Final', unit: '%', better: 'higher' },
    dirMulti: { name: 'Direct Multi-Step Final', unit: '%', better: 'higher' },
    retExec: { name: 'Retrieval Executability', unit: '%', better: 'higher' },
    retStateEq: { name: 'Retrieval State Equivalence', unit: '%', better: 'higher' },
    dirExec: { name: 'Direct Executability', unit: '%', better: 'higher' },
    dirStateEq: { name: 'Direct State Equivalence', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.27763');
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /direct and retrieval settings/i.test(t.caption));
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Simulation execution performance/i.test(t.caption));
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Models evaluated/i.test(t.caption));
    if (!t1) throw new Error('Intent2Tx Table 1 not found');

    const slugByLabel = new Map<string, string>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const lbl = r[0]?.trim() ?? '';
        const slug = r[1]?.trim() ?? '';
        if (lbl && slug) slugByLabel.set(lbl.toLowerCase(), normalizeSlug(slug));
      }
    }

    const execByLabel = new Map<string, { dirExec?: number; dirStateEq?: number; retExec?: number; retStateEq?: number }>();
    if (t2) {
      for (const r of t2.rows.slice(2)) {
        for (const offset of [0, 5]) {
          const lbl = r[offset]?.trim() ?? '';
          if (!lbl) continue;
          const de = firstNum(r[offset + 1]);
          const ds = firstNum(r[offset + 2]);
          const re = firstNum(r[offset + 3]);
          const rs = firstNum(r[offset + 4]);
          execByLabel.set(lbl.toLowerCase(), {
            ...(de !== undefined ? { dirExec: round(de * 100, 1) } : {}),
            ...(ds !== undefined ? { dirStateEq: round(ds * 100, 1) } : {}),
            ...(re !== undefined ? { retExec: round(re * 100, 1) } : {}),
            ...(rs !== undefined ? { retStateEq: round(rs * 100, 1) } : {}),
          });
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const label = r[0]?.trim() ?? '';
      if (!label || /^Model$/i.test(label) || isRefRow(label)) continue;
      const dirSingle = firstNum(r[5]);
      const dirMulti = firstNum(r[10]);
      const retSingle = firstNum(r[15]);
      const retMulti = firstNum(r[20]);
      if (retSingle === undefined || retMulti === undefined) continue;
      const key = label.toLowerCase();
      const model = slugByLabel.get(key) ?? guardSnapshot(label);
      const ex = execByLabel.get(key) ?? {};
      const directMean =
        dirSingle !== undefined && dirMulti !== undefined
          ? round(((dirSingle + dirMulti) / 2) * 100, 1)
          : undefined;
      rows.push({
        model,
        score: round(((retSingle + retMulti) / 2) * 100, 1),
        metrics: {
          retSingle: round(retSingle * 100, 1),
          retMulti: round(retMulti * 100, 1),
          ...(directMean !== undefined ? { directMean } : {}),
          ...(dirSingle !== undefined ? { dirSingle: round(dirSingle * 100, 1) } : {}),
          ...(dirMulti !== undefined ? { dirMulti: round(dirMulti * 100, 1) } : {}),
          ...ex,
        },
      });
    }
    return rows;
  },
};

export default board;
