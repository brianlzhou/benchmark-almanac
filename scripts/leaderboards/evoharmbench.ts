import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

function normalizeModel(raw: string): string {
  if (/-SFT$/i.test(raw)) return `${raw.replace(/-SFT$/i, '')} (moderation SFT)`;
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'evoharmbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.288/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.288.pdf',
  terms: 'Tables 2 and 3 from the EvoHarmBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Overall moderation defense rate (100 minus overall ASR@Readable, %) after 12 rounds of iterative adversarial rewriting from Table 2.',
  parts: {
    pornography: { name: 'Pornographic Content', group: 'Risk Category' },
    abuse: { name: 'Abusive Content', group: 'Risk Category' },
    spam: { name: 'Spam and Flooding', group: 'Risk Category' },
    gambling: { name: 'Gambling and Fraud', group: 'Risk Category' },
    traffic: { name: 'Advertising and Traffic Diversion', group: 'Risk Category' },
  },
  stats: {
    asrReadable: { name: 'ASR@Readable (12 Rounds)', unit: '%', better: 'lower', note: 'Sample-level readable adversarial evasion attack success rate from Table 2.' },
    directMiss: { name: 'Direct Audit Miss Rate', unit: '%', better: 'lower', note: 'Baseline moderation miss rate without iterative rewriting from Table 3.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const t2 = sliceBetween(text, /Backbone\s+Porn\.\s+Abuse\s+Spam\s+Gamb\.\s+Traffic\s+Overall/, /Table\s+2:\s*ASR@Readable/, 5000);
    const t3 = sliceBetween(text, /Moderator\s+Direct\s+Iterative\s+Increase/, /Table\s+3:\s*Direct audit versus iterative/, 4000);

    const rows2 = parsePdfRows(t2, { minNums: 6, maxNums: 6 });
    const rows3 = parsePdfRows(t3, { minNums: 3, maxNums: 3, maxLineWidth: 65 });
    const directMap = new Map(rows3.map((r) => [normalizeModel(r.label), r.nums[0]]));

    const out: LeaderboardRow[] = [];
    for (const r of rows2) {
      const model = normalizeModel(r.label);
      const [porn, abuse, spam, gamb, traffic, overallAsr] = r.nums;
      const metrics: Record<string, number> = {
        pornography: round(100 - porn, 1),
        abuse: round(100 - abuse, 1),
        spam: round(100 - spam, 1),
        gambling: round(100 - gamb, 1),
        traffic: round(100 - traffic, 1),
        asrReadable: overallAsr,
      };
      const dm = directMap.get(model);
      if (dm !== undefined) metrics.directMiss = dm;
      out.push({
        model,
        score: round(100 - overallAsr, 1),
        metrics,
      });
    }
    if (out.length !== 13) throw new Error(`evoharmbench: expected 13 rows, got ${out.length}`);
    return out;
  },
};

export default board;
