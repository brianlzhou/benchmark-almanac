import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2607.25641';

const MODEL_MAP: Record<string, string> = {
  'SD 3.5 Large': 'Stable Diffusion 3.5 Large',
  'HiDream-l1-Full': 'HiDream-I1-Full',
  'Qwen-image': 'Qwen-Image',
  'JanusPro-7B': 'Janus-Pro-7B',
  'SeedDream-4.0': 'Seedream 4.0',
  'Wan2.6-T2I': 'Wan 2.6',
  'Nano Banana Pro': 'Gemini 3 Pro Image Preview (nano-banana-pro)',
};

const leaderboard: Leaderboard = {
  benchmark: 'omniphys-2026',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Dual-path Joint physical commonsense pass rate (%) across 1,551 implicit T2I prompts (Table 2)',
  terms: `Scores parsed from Table 2 of the OmniPhys paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    vqaScore: { name: 'VQA', note: 'VQA physical verification pass rate (%)', unit: '%', better: 'higher' },
    dcsScore: { name: 'DCS', note: 'Dense caption scoring physical verification pass rate (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /\bJoint\b/.test(r.join(' '))));
    if (!t) throw new Error('omniphys-2026: Table 2 not found');

    const parsed: Array<{ model: string; ep: boolean; params?: number; vqa?: number; dcs?: number; joint: number }> = [];
    const countByModel = new Map<string, number>();

    for (const r of t.rows) {
      if (r.length < 6) continue;
      const cell0 = cleanModel(r[0] ?? '');
      if (!cell0 || /^model$/i.test(cell0)) continue;
      const joint = firstNum(r[5] ?? '');
      if (joint === undefined) continue;

      const ep = /\(ep\)$/i.test(cell0);
      const base = cell0.replace(/\s*\(ep\)$/i, '').trim();
      const model = MODEL_MAP[base] ?? base;
      countByModel.set(model.toLowerCase(), (countByModel.get(model.toLowerCase()) ?? 0) + 1);
      const size = r[2];
      if (size !== '-' && !/^\d+(?:\.\d+)?$/.test(size)) throw new Error('omniphys-2026: unexpected Params (B)');
      parsed.push({
        model,
        ep,
        ...(size !== '-' ? { params: Number(size) } : {}),
        vqa: firstNum(r[3] ?? ''),
        dcs: firstNum(r[4] ?? ''),
        joint,
      });
    }

    const out: LeaderboardRow[] = [];
    for (const row of parsed) {
      const metrics: Record<string, number> = {};
      if (row.vqa !== undefined) metrics.vqaScore = round2(row.vqa * 100);
      if (row.dcs !== undefined) metrics.dcsScore = round2(row.dcs * 100);

      const entry: LeaderboardRow = {
        model: row.model,
        ...(row.params !== undefined ? { params: row.params } : {}),
        score: round2(row.joint * 100),
        metrics,
      };
      if ((countByModel.get(row.model.toLowerCase()) ?? 1) > 1) {
        entry.setting = row.ep ? 'prompt-enhanced' : 'base';
      }
      out.push(entry);
    }
    return out;
  },
};

export default leaderboard;
