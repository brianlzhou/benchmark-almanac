import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.18984';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^Qwen3-VL\s+/i.test(s)) return s.replace(/^Qwen3-VL\s+/i, 'Qwen3-VL-');
  if (/^InternVL3\.5\s+/i.test(s)) return s.replace(/^InternVL3\.5\s+/i, 'InternVL3.5-');
  if (/^Molmo2\s+/i.test(s)) return s.replace(/^Molmo2\s+/i, 'Molmo2-');
  if (/^MiMo-VL\s+/i.test(s)) return s.replace(/^MiMo-VL\s+/i, 'MiMo-VL-');
  if (/^Keye-VL-1\.5\s+/i.test(s)) return s.replace(/^Keye-VL-1\.5\s+/i, 'Keye-VL-1.5-');
  return s;
}

const board: Leaderboard = {
  benchmark: 'artifact-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 overall AI-generated video artifact detection and diagnosis accuracy (%) across 1,100 questions spanning Real vs. AI-generated Classification (RVAC), Pairwise Video Realism Comparison (PVRC), and Artifact Identification (AID).',
  parts: {
    rvac: { name: 'Real vs. AI Classification (RVAC)', unit: '%', better: 'higher' },
    pvrc: { name: 'Pairwise Realism (PVRC)', unit: '%', better: 'higher' },
    aid: { name: 'Artifact Identification (AID)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('artifact-bench: Table 2 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Proprietary|Open-Source|Human\s+Baseline|Human\s+Expert)/i.test(raw)) continue;
      const score = firstNum(r[13]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const rvac = firstNum(r[4]);
      const pvrc = firstNum(r[8]);
      const aid = firstNum(r[12]);
      if (rvac !== undefined) metrics.rvac = rvac;
      if (pvrc !== undefined) metrics.pvrc = pvrc;
      if (aid !== undefined) metrics.aid = aid;

      out.push({
        model: mapModel(raw),
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
