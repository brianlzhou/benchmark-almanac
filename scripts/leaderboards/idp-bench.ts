import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.09908';

function shortKey(name: string): string {
  return name.toLowerCase().replace(/^meta-/, '').replace(/-instruct$/, '').trim();
}

const board: Leaderboard = {
  benchmark: 'idp-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 2, 3, 4, 5, and 16 from the IDP-Bench paper (arXiv:2606.09908).',
  headline: 'Mean overall accuracy (%) across Q1 through Q9 averaged over the Qwen and Llama judge configurations (Table 3).',
  stats: {
    qwenVariantMean: { name: 'Qwen judge variant mean', unit: 'score', note: 'Mean over questions on the 0–1 scale (Table 2).' },
    llamaVariantMean: { name: 'Llama judge variant mean', unit: 'score', note: 'Mean over questions on the 0–1 scale (Table 2).' },
    voppMean: { name: 'VOPP mean', unit: 'score', note: 'Mean on the original 1–7 privacy scale (Table 16).' },
    qwenJudge: { name: 'Qwen Judge Accuracy', unit: '%', better: 'higher', note: 'Overall Q1-Q9 accuracy judged by Qwen2.5-72B (Table 3)' },
    llamaJudge: { name: 'Llama Judge Accuracy', unit: '%', better: 'higher', note: 'Overall Q1-Q9 accuracy judged by Llama-3.1-70B (Table 3)' },
    llamaPartialMatch: { name: 'Partial Match (Llama Judge)', unit: '%', better: 'lower', note: 'Overall Q3-Q7 partial match rate under Llama judge (Table 4)' },
    qwenPartialMatch: { name: 'Partial Match (Qwen Judge)', unit: '%', better: 'lower', note: 'Overall Q3-Q7 partial match rate under Qwen judge (Table 5)' },
    voppScore: { name: 'VOPP Privacy Scale', unit: '%', better: 'higher', note: 'Rescaled VOPP privacy attitude score (Table 16)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table 2: Summary variant statistics/.test(t.caption)
      && t.rows[0]?.[1] === 'Mean (Q,L)' && t.rows[0]?.[2] === 'Std (Q,L)');
    const t3 = tables.find((t) => /Table\s*3\b/i.test(t.caption) && /Q1-Q9/i.test(t.caption));
    if (!t3) throw new Error('idp-bench: Table 3 not found');

    const mapLastCol = (capRe: RegExp): Map<string, number> => {
      const m = new Map<string, number>();
      const tbl = tables.find((t) => capRe.test(t.caption));
      if (!tbl) return m;
      for (const r of tbl.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const val = firstNum(r[r.length - 1]);
        if (name && val !== undefined) m.set(shortKey(name), round(val));
      }
      return m;
    };

    const pmLlama = mapLastCol(/Table\s*4\b/i);
    const pmQwen = mapLastCol(/Table\s*5\b/i);
    const voppMap = new Map<string, number>();
    const t16 = tables.find((t) => /Table\s*16\b/i.test(t.caption) && /VOPP/i.test(t.caption));
    if (t16) {
      for (const r of t16.rows.slice(1)) {
        const name = r[0]?.trim() ?? '';
        const val = firstNum(r[2]);
        if (name && val !== undefined) voppMap.set(shortKey(name), round(val));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const qj = firstNum(r[1]);
      const lj = firstNum(r[2]);
      if (qj === undefined || lj === undefined) continue;

      const sk = shortKey(raw);
      const metrics: Record<string, number> = {
        qwenJudge: round(qj),
        llamaJudge: round(lj),
      };
      // Keep each spread with its original mean, separate from the Table 3 percentages.
      const variants = t2?.rows.find((v) => v[0] === raw);
      if (variants) {
        const mean = variants[1].match(/^(\d+\.\d+),\s*(\d+\.\d+)$/);
        const sd = variants[2].match(/^(\d+\.\d+),\s*(\d+\.\d+)$/);
        if (mean && sd) {
          metrics.qwenVariantMean = Number(mean[1]);
          metrics.qwenVariantMeanStd = Number(sd[1]);
          metrics.llamaVariantMean = Number(mean[2]);
          metrics.llamaVariantMeanStd = Number(sd[2]);
        }
      }
      const vopp = t16?.rows.find((v) => v[0] === raw);
      if (vopp && t16?.rows[0]?.[3] === 'Std' && /^\d+\.\d+$/.test(vopp[1]) && /^\d+\.\d+$/.test(vopp[3])) {
        metrics.voppMean = Number(vopp[1]);
        metrics.voppMeanStd = Number(vopp[3]);
      }
      if (pmLlama.has(sk)) metrics.llamaPartialMatch = pmLlama.get(sk)!;
      if (pmQwen.has(sk)) metrics.qwenPartialMatch = pmQwen.get(sk)!;
      if (voppMap.has(sk)) metrics.voppScore = voppMap.get(sk)!;

      const model = raw.replace(/^Qwen2\.5-14B-Instruct$/i, 'Qwen2.5-14B');
      rows.push({
        model: guardSnapshot(model),
        score: round((qj + lj) / 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
