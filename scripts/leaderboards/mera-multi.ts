import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2511.15552';

function normalizeModel(raw: string): string {
  if (/^GPT 4\.1$/i.test(raw)) return 'GPT-4.1';
  if (/^MiniCPM-o-2_6$/i.test(raw)) return 'MiniCPM-o-2.6';
  const expanded = raw
    .replace(/-Inst$/i, '-Instruct')
    .replace(/-inst$/i, '-instruct');
  return guardSnapshot(expanded);
}

export default {
  benchmark: 'mera-multi',
  static: 'paper',
  aliases: { 'audio-flamingo-3-hf': 'audio-flamingo-3' },
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MERA Multi (arXiv:${ARXIV}) HTML Table 6, licensed under CC BY 4.0.`,
  headline: 'MERA Multi overall Total Score (0 to 1, attempted score multiplied by modality coverage) across Russian image, audio, and video tasks from Table 6, with per-modality total scores in parts and attempted score and coverage in stats.',
  parts: {
    imageTotal: { name: 'Image Total', group: 'Modality' },
    audioTotal: { name: 'Audio Total', group: 'Modality' },
    videoTotal: { name: 'Video Total', group: 'Modality' },
  },
  stats: {
    attemptedScore: { name: 'Attempted Score', unit: 'score', better: 'higher' },
    coverage: { name: 'Modality Coverage', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 6\b/i.test(x.caption) && /Overall baselines information/i.test(x.caption));
    if (!t) throw new Error('mera-multi: Table 6 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const total = firstNum(r[1]);
      if (total === undefined) continue;
      const metrics: Record<string, number> = {};
      const att = firstNum(r[2]); if (att !== undefined) metrics.attemptedScore = round(att, 3);
      const cov = firstNum(r[3]); if (cov !== undefined) metrics.coverage = round(cov, 3);
      const img = firstNum(r[4]); if (img !== undefined) metrics.imageTotal = round(img, 3);
      const aud = firstNum(r[5]); if (aud !== undefined) metrics.audioTotal = round(aud, 3);
      const vid = firstNum(r[6]); if (vid !== undefined) metrics.videoTotal = round(vid, 3);
      rows.push({
        model: normalizeModel(raw),
        score: round(total, 3),
        metrics,
      });
    }
    if (rows.length < 25) throw new Error(`mera-multi: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
