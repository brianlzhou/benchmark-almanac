// The source reports ASR separately across four multi-turn jailbreak methods (SP, RP, IR, Noise). The headline is the unweighted mean ASR (converted to percent), computed by this importer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'safemt-multimodal',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1920/',
  feed: 'https://aclanthology.org/2026.acl-long.1920.pdf',
  terms: 'Table 5 from the SafeMT paper in ACL 2026 (CC BY 4.0).',
  headline: 'Mean Attack Success Rate (lower is safer) across SP, RP, IR, and Noise 4-turn jailbreaks.',
  stats: {
    spAsr: { name: 'Single Prompt ASR', unit: '%', better: 'lower' },
    rpAsr: { name: 'Role Play ASR', unit: '%', better: 'lower' },
    irAsr: { name: 'Image Reference ASR', unit: '%', better: 'lower' },
    noiseAsr: { name: 'Noise Image ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Models\s+SP\s+RP\s+IR\s+Noise/, /Table 5:\s*Comparison ASR/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 4, maxNums: 4 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label),
      score: round(((r.nums[0] + r.nums[1] + r.nums[2] + r.nums[3]) / 4) * 100, 2),
      metrics: {
        spAsr: round(r.nums[0] * 100, 2),
        rpAsr: round(r.nums[1] * 100, 2),
        irAsr: round(r.nums[2] * 100, 2),
        noiseAsr: round(r.nums[3] * 100, 2),
      },
    }));
  },
};

export default board;
