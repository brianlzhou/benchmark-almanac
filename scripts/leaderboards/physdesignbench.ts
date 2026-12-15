import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.40007';

export default {
  benchmark: 'physdesignbench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PhysDesignBench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'PhysDesignBench overall mean normalized score (MNS, %) across 26 physics-based engineering design and reimplementation tasks from Table 3.',
  parts: {
    design: 'Design MNS',
    reimplementation: 'Reimplementation MNS',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /Reimplementation/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('physdesignbench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const mns = firstNum(r[5]);
      if (mns === undefined) continue;
      let model = raw;
      let harness: string | undefined;
      const hm = raw.match(/^(.+?)\s+(Claude Code|Codex|OpenCode|Gemini CLI|Antigravity|Cursor|Aider|mini-SWE-agent|Muse Code)$/i);
      if (hm) {
        model = hm[1].trim();
        harness = hm[2].trim();
      }
      let setting: string | undefined;
      const sm = model.match(/^(.+?)\s*\((low|medium|high|max|xhigh)\)\s*$/i);
      if (sm) {
        model = sm[1].trim();
        setting = sm[2].toLowerCase();
      }
      if (/^(?:Opus|Sonnet|Haiku|Fable)\s+[\d.]+$/i.test(model)) model = `Claude ${model}`;
      const metrics: Record<string, number> = {};
      const des = firstNum(r[1]); if (des !== undefined) metrics.design = round(des, 2);
      const rei = firstNum(r[3]); if (rei !== undefined) metrics.reimplementation = round(rei, 2);
      rows.push({
        model: guardSnapshot(model),
        score: round(mns, 2),
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`physdesignbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
