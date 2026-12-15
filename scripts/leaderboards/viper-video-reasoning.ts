import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.934.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.24952';

export default {
  benchmark: 'viper-video-reasoning',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from VIPER (ACL 2026, 2026.acl-long.934, Table 2), licensed under CC BY 4.0.',
  parts: {
    temporal: { name: 'Temporal', unit: '%' },
    structural: { name: 'Structural', unit: '%' },
    symbolic: { name: 'Symbolic', unit: '%' },
    spatial: { name: 'Spatial', unit: '%' },
    physics: { name: 'Physics', unit: '%' },
    planning: { name: 'Planning', unit: '%' },
  },
  stats: {
    oc: { name: 'Outcome Consistency', unit: '%', better: 'higher' },
    hack_rate: { name: 'Outcome Hacking Rate', unit: '%', better: 'lower' },
  },
  aliases: {
    'Hunyuan 1.5': 'hunyuan-video-1-5',
    'Seedance 1.5': 'seedance-v1-5-pro',
    'Wan 2.6': 'wan2-6-i2v',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Temporal\s+Structural\s+Symbolic\s+Spatial\s+Physics\s+Planning/i,
      /Table 2:\s*Performance of mainstream video models/i,
      4000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 9,
      maxNums: 9,
      skipRe: /^(?:Open-source|Proprietary|Model|Overall)/i,
    });
    const rows = parsed.map((r) => {
      const [temporal, structural, symbolic, spatial, physics, planning, oc, hackRate, poc] = r.nums;
      return {
        model: guardSnapshot(r.label),
        score: poc,
        metrics: {
          temporal,
          structural,
          symbolic,
          spatial,
          physics,
          planning,
          oc,
          hack_rate: hackRate,
        },
      };
    });
    if (rows.length !== 6) throw new Error(`viper-video-reasoning: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
