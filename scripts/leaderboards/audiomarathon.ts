import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.07293';

export default {
  benchmark: 'audiomarathon',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AudioMarathon (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline:
    'Average score (%) across all ten AudioMarathon long-context audio tasks from Table 3, with all ten tasks grouped into Speech Content Extraction, Audio Classification, and Speaker Information Modeling in parts.',
  parts: {
    ser: { name: 'Speech Entity Recognition (SER)', group: 'Speech Content Extraction' },
    scr: { name: 'Speech Content Reasoning (SCR)', group: 'Speech Content Extraction' },
    asr: { name: 'Automatic Speech Recognition (ASR)', group: 'Speech Content Extraction' },
    sed: { name: 'Sound Event Detection (SED)', group: 'Audio Classification' },
    mc: { name: 'Music Classification (MC)', group: 'Audio Classification' },
    asc: { name: 'Audio Scene Classification (ASC)', group: 'Audio Classification' },
    speechDetection: { name: 'Speech Detection (SD)', group: 'Speaker Information Modeling' },
    er: { name: 'Emotion Recognition (ER)', group: 'Speaker Information Modeling' },
    sar: { name: 'Speaker Age Recognition (SAR)', group: 'Speaker Information Modeling' },
    sgr: { name: 'Speaker Gender Recognition (SGR)', group: 'Speaker Information Modeling' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /AudioMarathon/i.test(x.caption),
    );
    if (!t) throw new Error('audiomarathon: Table 3 not found');

    const partKeys = ['ser', 'scr', 'asr', 'sed', 'mc', 'asc', 'speechDetection', 'er', 'sar', 'sgr'] as const;
    const rows: LeaderboardRow[] = [];

    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:open-source|close-source|closed-source|human)/i.test(raw)) continue;

      const avg = firstNum(r[11]);
      if (avg === undefined) continue;

      const metrics: Record<string, number> = {};
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[i + 1]);
        if (v !== undefined) metrics[partKeys[i]] = round(v, 2);
      }

      rows.push({
        model: guardSnapshot(raw),
        score: round(avg, 2),
        metrics,
      });
    }

    if (rows.length < 14) throw new Error(`audiomarathon: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
