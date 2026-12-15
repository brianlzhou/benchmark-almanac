import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.04390';

const board: Leaderboard = {
  benchmark: 'scifig-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'CC BY 4.0 (arXiv:2601.04390)',
  headline: 'Mean SciFig-Eval score (0 to 10 scale) across Completeness and Correctness, Reference Fidelity, Content Quality, and Perceptual Design (Tables 1 and 2)',
  parts: {
    cc: { name: 'Completeness and Correctness', group: 'SciFig-Eval Axis', unit: 'score', better: 'higher' },
    refFidelity: { name: 'Reference-Based Fidelity', group: 'SciFig-Eval Axis', unit: 'score', better: 'higher' },
    contentQuality: { name: 'Rubric Content Quality', group: 'SciFig-Eval Axis', unit: 'score', better: 'higher' },
    designQuality: { name: 'Perceptual Design Quality', group: 'SciFig-Eval Axis', unit: 'score', better: 'higher' },
  },
  stats: {
    humanElo: { name: 'Human Evaluation Elo', unit: 'elo', better: 'higher' },
    humanWinRate: { name: 'Human Evaluation Win Rate', unit: '%', better: 'higher' },
  },
  aliases: {
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table 1:/i.test(t.caption) && /SciFig-Bench/i.test(t.caption));
    const t2 = tables.find((t) => /Table 2:/i.test(t.caption) && /Perceptual design quality/i.test(t.caption));
    const t4 = tables.find((t) => t.rows[0]?.[1]?.trim() === 'Method' && t.rows[0]?.[2]?.trim() === 'Elo');
    if (!t1 || !t2) throw new Error('SciFig-Bench Tables 1 and 2 not found');

    const skip = (m: string) =>
      !m || /^(Model|Oracle Systems|GT Figures|Single-Agent Systems|Agentic Frameworks|Δ)/i.test(m);

    const designByModel = new Map<string, number>();
    for (const r of t2.rows) {
      const m = r[0]?.trim() ?? '';
      if (skip(m)) continue;
      const avg = firstNum(r[9]);
      if (avg !== undefined) designByModel.set(m, avg);
    }

    const humanByModel = new Map<string, { elo: number; win: number }>();
    if (t4) {
      for (const r of t4.rows.slice(1)) {
        const m = r[1]?.trim() ?? '';
        const elo = firstNum(r[2]);
        const win = firstNum(r[3]);
        if (m && elo !== undefined && win !== undefined && !/^GT Figures$/i.test(m)) {
          humanByModel.set(m, { elo, win });
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows) {
      const raw = r[0]?.trim() ?? '';
      if (skip(raw)) continue;
      const cc = firstNum(r[1]);
      const refFid = firstNum(r[5]);
      const contentQ = firstNum(r[10]);
      const designQ = designByModel.get(raw);
      if (cc === undefined || refFid === undefined || contentQ === undefined || designQ === undefined) continue;

      const score = round((cc + refFid + contentQ + designQ) / 4, 2);
      const metrics: Record<string, number> = {
        cc,
        refFidelity: refFid,
        contentQuality: contentQ,
        designQuality: designQ,
      };
      const hum = humanByModel.get(raw);
      if (hum) {
        metrics.humanElo = hum.elo;
        metrics.humanWinRate = hum.win;
      }

      rows.push({
        model: guardSnapshot(raw),
        score,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
