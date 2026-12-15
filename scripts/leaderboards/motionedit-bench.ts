import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.10284';

export default {
  benchmark: 'motionedit-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MotionEdit-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'MotionEdit-Bench overall MLLM-evaluated motion editing score (0 to 5 scale) from Table 1, with fidelity, preservation, coherence, optical-flow Motion Alignment Score (MAS), and pairwise win rate in stats.',
  stats: {
    fidelity: { name: 'Fidelity', unit: 'score', better: 'higher' },
    preservation: { name: 'Preservation', unit: 'score', better: 'higher' },
    coherence: { name: 'Coherence', unit: 'score', better: 'higher' },
    mas: { name: 'Motion Alignment Score (MAS)', unit: 'score', better: 'higher' },
    winRate: { name: 'Pairwise Win Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Quantitative results on MotionEdit-Bench/i.test(x.caption));
    if (!t) throw new Error('motionedit-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let lastBase = '';
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const ov = firstNum(r[1]);
      if (ov === undefined) continue;
      let model = raw;
      if (/^\+\s*MotionNFT/i.test(raw)) {
        model = `${lastBase} + MotionNFT`;
      } else {
        lastBase = raw;
        model = /^FLUX\.1 Kontext \[Dev\]$/i.test(raw) ? 'FLUX.1 Kontext [dev]' : guardSnapshot(raw);
      }
      const metrics: Record<string, number> = {};
      const fid = firstNum(r[2]); if (fid !== undefined) metrics.fidelity = round(fid, 2);
      const pre = firstNum(r[3]); if (pre !== undefined) metrics.preservation = round(pre, 2);
      const coh = firstNum(r[4]); if (coh !== undefined) metrics.coherence = round(coh, 2);
      const mas = firstNum(r[5]); if (mas !== undefined) metrics.mas = round(mas, 2);
      const wr = firstNum(r[6]); if (wr !== undefined) metrics.winRate = round(wr, 2);
      rows.push({
        model,
        score: round(ov, 2),
        metrics,
      });
    }
    if (rows.length !== 11) throw new Error(`motionedit-bench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
