import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.19928';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'CosyVoice') return 'CosyVoice-300M';
  if (s === 'CosyVoice 2') return 'CosyVoice 2';
  return s;
}

export default {
  benchmark: 'prosodyeval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ProsodyEval (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  parts: {
    libriDsWed: { name: 'LibriSpeech test-clean DS-WED', group: 'DS-WED Avg', unit: 'score', better: 'higher' },
    seedDsWed: { name: 'Seed-TTS test-en DS-WED', group: 'DS-WED Avg', unit: 'score', better: 'higher' },
    libriBorda: { name: 'LibriSpeech test-clean Borda', group: 'DS-WED Borda Avg', unit: 'score', better: 'higher' },
    seedBorda: { name: 'Seed-TTS test-en Borda', group: 'DS-WED Borda Avg', unit: 'score', better: 'higher' },
  },
  stats: {
    libriMcd: { name: 'LibriSpeech MCD Avg', unit: 'score', better: 'higher' },
    seedMcd: { name: 'Seed-TTS MCD Avg', unit: 'score', better: 'higher' },
    libriLogF0: { name: 'LibriSpeech log F0 RMSE Avg', unit: 'score', better: 'higher' },
    seedLogF0: { name: 'Seed-TTS log F0 RMSE Avg', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean prosody diversity DS-WED micro-average score (higher is better) across LibriSpeech test-clean and Seed-TTS test-en from Table 2 of ProsodyEval (arXiv:2509.19928), with per-dataset DS-WED and Borda rank scores in parts and MCD and log F0 RMSE dispersion in stats. Sec. 4.4 specifies CosyVoice-300M, CosyVoice2-0.5B, and coqui/XTTS-v2.',
  aliases: {
    'XTTS-v2': 'xtts-v2',
    'CosyVoice 2': 'cosyvoice-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2\b/i.test(tbl.caption) && /DS-WED/i.test(tbl.caption),
    );
    if (!t) throw new Error('prosodyeval: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      if (r.length < 13) continue;
      const raw = cleanLtxCell(r[0]);
      const nums = r.slice(1, 13).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const libriDsWed = v[4];
      const seedDsWed = v[10];
      rows.push({
        model: mapModel(raw),
        score: round((libriDsWed + seedDsWed) / 2, 2),
        metrics: {
          libriDsWed,
          seedDsWed,
          libriBorda: v[5],
          seedBorda: v[11],
          libriMcd: v[2],
          seedMcd: v[8],
          libriLogF0: v[0],
          seedLogF0: v[6],
        },
      });
    }
    if (rows.length !== 7) throw new Error(`prosodyeval: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
