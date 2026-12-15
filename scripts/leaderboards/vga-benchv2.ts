import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2608.25452';

// CogVideoX and Wan2.2 do not specify variant size/checkpoint in Table 5 or Section 4.2,
// and HunyuanVideo refers to the original Dec 2024 release (not HunyuanVideo 1.5).
const MODEL_MAP: Record<string, string> = {
  CogVideoX: 'CogVideoX (variant unspecified)',
  Wan2_2: 'Wan2.2 (variant unspecified)',
  'Wan2.2': 'Wan2.2 (variant unspecified)',
  HunyuanVideo: 'HunyuanVideo (original)',
  Mochi: 'Mochi v1',
  LTXVideo: 'LTX-Video',
  Sora2: 'Sora 2',
};

export default {
  benchmark: 'vga-benchv2',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VGA-BenchV2 (arXiv:${ARXIV}) HTML Table 5, licensed under CC BY 4.0.`,
  headline: 'Unweighted mean of the three normalized category scores (Aesthetic Score, Tag Classification Accuracy, and Generation Level, scaled from 0 to 1 to percentages) from Table 5, with each category score in parts.',
  aliases: {
    'Mochi v1': 'mochi-v1',
    'LTX-Video': 'ltx-video',
    'Sora 2': 'sora-2',
  },
  parts: {
    aesScore: { name: 'Aesthetic Score', group: 'Category' },
    tagCla: { name: 'Tag Classification Accuracy', group: 'Category' },
    genLevel: { name: 'Generation Level', group: 'Category' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 5\b/i.test(x.caption) && /text-to-video generation models/i.test(x.caption),
    );
    if (!t) throw new Error('vga-benchv2: Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const aes = firstNum(r[1]);
      const tag = firstNum(r[2]);
      const gen = firstNum(r[3]);
      if (aes === undefined || tag === undefined || gen === undefined) continue;

      const aesPct = round(aes * 100, 1);
      const tagPct = round(tag * 100, 1);
      const genPct = round(gen * 100, 1);
      const score = round((aesPct + tagPct + genPct) / 3, 2);

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score,
        metrics: {
          aesScore: aesPct,
          tagCla: tagPct,
          genLevel: genPct,
        },
      });
    }

    if (rows.length < 12) throw new Error(`vga-benchv2: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
