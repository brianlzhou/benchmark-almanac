import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'blasbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.10736',
  feed: 'https://arxiv.org/html/2604.10736',
  terms: 'Tables 1 and 2 from the BlasBench paper (arXiv:2604.10736, CC BY 4.0).',
  headline: 'Mean Irish Word Error Rate (WER, %, lower is better) averaged across Common Voice ga-IE (874 utterances) and FLEURS ga-IE (842 utterances) under the Irish-aware text normalizer.',
  parts: {
    commonVoiceWer: { name: 'Common Voice WER', better: 'lower' },
    fleursWer: { name: 'FLEURS WER', better: 'lower' },
  },
  stats: {
    commonVoiceCer: { name: 'Common Voice CER', unit: '%', better: 'lower' },
    fleursCer: { name: 'FLEURS CER', unit: '%', better: 'lower' },
    generalizationGap: { name: 'Cross-corpus gap (FLEURS minus CV)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.10736');
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Common Voice ga-IE/i.test(x.caption));
    const t2 = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /FLEURS ga-IE/i.test(x.caption));
    if (!t1 || !t2) throw new Error('BlasBench Tables 1 or 2 not found');

    const byModel = new Map<string, { name: string; cvWer?: number; cvCer?: number; flWer?: number; flCer?: number }>();

    for (const r of t1.rows.slice(1)) {
      const rank = r[0]?.trim() ?? '';
      const name = r[1]?.trim() ?? '';
      if (!name || /^ref$/i.test(rank) || /ABAIR/i.test(name) || isRefRow(name)) continue;
      const wer = firstNum(r[4]);
      const cer = firstNum(r[8]);
      if (wer === undefined) continue;
      byModel.set(name.toLowerCase(), { name, cvWer: wer, cvCer: cer });
    }

    for (const r of t2.rows.slice(1)) {
      const rank = r[0]?.trim() ?? '';
      const name = r[1]?.trim() ?? '';
      if (!name || /^ref$/i.test(rank) || /ABAIR/i.test(name) || isRefRow(name)) continue;
      const wer = firstNum(r[4]);
      const cer = firstNum(r[8]);
      if (wer === undefined) continue;
      const k = name.toLowerCase();
      const e = byModel.get(k) ?? { name };
      e.flWer = wer;
      e.flCer = cer;
      byModel.set(k, e);
    }

    const rows: LeaderboardRow[] = [];
    for (const v of byModel.values()) {
      if (v.cvWer === undefined || v.flWer === undefined) continue;
      rows.push({
        model: v.name,
        score: round((v.cvWer + v.flWer) / 2, 1),
        metrics: {
          commonVoiceWer: v.cvWer,
          fleursWer: v.flWer,
          ...(v.cvCer !== undefined ? { commonVoiceCer: v.cvCer } : {}),
          ...(v.flCer !== undefined ? { fleursCer: v.flCer } : {}),
          generalizationGap: round(v.flWer - v.cvWer, 1),
        },
      });
    }
    return rows;
  },
};

export default board;
