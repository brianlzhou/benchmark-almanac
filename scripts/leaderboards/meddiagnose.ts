import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.07344';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Lingshu$/i.test(s)) return 'Lingshu (size unspecified)';
  if (/^Gemini2\.5-pro$/i.test(s)) return guardSnapshot('Gemini 2.5 Pro');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'meddiagnose',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2601.07344)',
  headline: 'Average clinical consultation score (1 to 5 scale) across Proactiveness, Accuracy, Usefulness, and Language Quality (Table 2)',
  parts: {
    proactiveness: { name: 'Proactiveness', group: 'Clinical Consultation', unit: 'score', better: 'higher' },
    accuracy: { name: 'Accuracy', group: 'Clinical Consultation', unit: 'score', better: 'higher' },
    usefulness: { name: 'Usefulness', group: 'Clinical Consultation', unit: 'score', better: 'higher' },
    language: { name: 'Language Quality', group: 'Clinical Consultation', unit: 'score', better: 'higher' },
  },
  aliases: {
    'o1': 'o1',
    'Qwen2.5VL-72B': 'qwen2-5-vl-72b',
    'InternVL3-78B': 'internvl3-78b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 2:/i.test(t.caption) && /four evaluation dimensions/i.test(t.caption));
    if (!tbl) throw new Error('MedDiagnose Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw)) continue;
      const proact = firstNum(r[1]);
      const acc = firstNum(r[2]);
      const use = firstNum(r[3]);
      const lang = firstNum(r[4]);
      const avg = firstNum(r[5]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      if (proact !== undefined) metrics.proactiveness = proact;
      if (acc !== undefined) metrics.accuracy = acc;
      if (use !== undefined) metrics.usefulness = use;
      if (lang !== undefined) metrics.language = lang;

      rows.push({
        model: normalizeModel(raw),
        score: avg,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
