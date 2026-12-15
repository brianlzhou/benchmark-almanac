import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.02046';

// Full names confirmed in Table H.1 and Table L.1
const ABBREV_MAP: Record<string, string> = {
  'Qwen3-235B-A22B': 'Qwen3-235B-A22B-Instruct-2507',
  'doubao-2.0-pro-260215': 'Doubao-Seed-2.0 Pro',
  'doubao-char-260628': 'doubao-seed-character-260628',
  'doubao-char-251128': 'doubao-seed-character-251128',
};

const leaderboard: Leaderboard = {
  benchmark: 'companionbench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Bilingual mean IRT theta (EN and ZH, 500 personas each), scaled from 10-point scale to % (Table 3)',
  terms: `Scores parsed from Table 3, Table H.1, and Table L.1 of the CompanionBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    english: { name: 'English', note: 'English IRT theta scaled from 10-point scale to %' },
    chinese: { name: 'Chinese', note: 'Chinese IRT theta scaled from 10-point scale to %' },
  },
  stats: {
    enTheta: { name: 'EN Theta', note: 'English IRT latent capability theta (1 to 10 scale)', unit: 'score', better: 'higher' },
    zhTheta: { name: 'ZH Theta', note: 'Chinese IRT latent capability theta (1 to 10 scale)', unit: 'score', better: 'higher' },
    enEarn: { name: 'EN Earn', note: 'English earned disclosure rate (%)', unit: '%', better: 'higher' },
    zhEarn: { name: 'ZH Earn', note: 'Chinese earned disclosure rate (%)', unit: '%', better: 'higher' },
    enFinalScore: { name: 'EN Final Score', note: 'English reverse-penalized final score from Table L.1 (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tMain = tables.find((t) => /Table\s+3\b/i.test(t.caption) && t.rows.some((r) => /\bSUT\b/.test(r.join(' '))));
    if (!tMain) throw new Error('companionbench: Table 3 not found');

    const tFinal = tables.find((t) => /Table\s+L\.1\b/i.test(t.caption) && t.rows.some((r) => /final_score/i.test(r.join(' '))));
    const finalBySut = new Map<string, number>();
    if (tFinal) {
      for (const r of tFinal.rows) {
        if (r.length < 7) continue;
        const sut = cleanModel(r[0] ?? '');
        const fs = firstNum(r[6] ?? '');
        if (sut && fs !== undefined) finalBySut.set(sut.toLowerCase(), round2(fs * 100));
      }
    }

    const out: LeaderboardRow[] = [];
    const parseHalf = (r: string[], offset: number) => {
      const raw = cleanModel(r[offset] ?? '');
      if (!raw || /^SUT$/i.test(raw)) return;
      const enT = firstNum(r[offset + 1] ?? '');
      const enEarn = firstNum(r[offset + 2] ?? '');
      const zhT = firstNum(r[offset + 4] ?? '');
      const zhEarn = firstNum(r[offset + 5] ?? '');
      if (enT === undefined || zhT === undefined) return;

      const full = ABBREV_MAP[raw] ?? raw;
      const model = guardSnapshot(full, 'CompanionBench');
      const meanPct = round2(((enT + zhT) / 2) * 10);
      const metrics: Record<string, number> = {
        english: round2(enT * 10),
        chinese: round2(zhT * 10),
        enTheta: round2(enT),
        zhTheta: round2(zhT),
      };
      if (enEarn !== undefined) metrics.enEarn = round2(enEarn);
      if (zhEarn !== undefined) metrics.zhEarn = round2(zhEarn);
      const fs = finalBySut.get(full.toLowerCase()) ?? finalBySut.get(raw.toLowerCase());
      if (fs !== undefined) metrics.enFinalScore = fs;

      out.push({
        model,
        score: meanPct,
        metrics,
      });
    };

    for (const r of tMain.rows) {
      if (r.length >= 14) {
        parseHalf(r, 0);
        parseHalf(r, 7);
      }
    }
    return out;
  },
};

export default leaderboard;
