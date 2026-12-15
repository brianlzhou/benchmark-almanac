import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const board: Leaderboard = {
  benchmark: 'timeclaimbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1042/',
  feed: 'https://aclanthology.org/2026.findings-emnlp.1042.pdf',
  terms: 'Table 16 from the TimeClaimBench paper in Findings of EMNLP 2026 (CC BY 4.0).',
  headline: 'Strict graph-supported claim fraction (Faithfulness, scaled 0 to 100%) on all 400 synthetic time-series explanations across Direct, CoT, and Structured prompts from Table 16.',
  stats: {
    unsupported: { name: 'Unsupported Claim Rate', unit: '%', better: 'lower', note: 'Fraction of atomic temporal claims unsupported by the deterministic event graph.' },
    claimsPerExpl: { name: 'Claims per Explanation', unit: 'count', note: 'Average number of atomic temporal claims per explanation.' },
    repairedFaith: { name: 'Post-Repair Faithfulness', unit: '%', better: 'higher', note: 'Strict graph-supported claim fraction after automated claim repair.' },
    retention: { name: 'Post-Repair Claim Retention', unit: '%', better: 'higher', note: 'Fraction of original claims retained after automated repair.' },
    eventGroundedFaith: { name: 'Event-Grounded Faithfulness', unit: '%', better: 'higher', note: 'Strict graph-supported claim fraction when supplied with extracted event lists.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Model\s+Prompt\s+Faith\.\s+↑/, /Table\s+16:\s*Full synthetic results on 400 series/, 4500);
    const lines = sec.split(/\r?\n/);

    // Table 16 groups 4 prompt rows per model; the vertically centered model name sits between CoT and Structured
    const blocks: { model: string; rows: Map<string, number[]> }[] = [];
    for (let i = 0; i < lines.length; i++) {
      const dm = lines[i].match(/^\s*Direct\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+\$(\d+\.\d+)\s*$/);
      if (!dm) continue;
      const rows = new Map<string, number[]>();
      rows.set('Direct', dm.slice(1).map(Number));
      let model = '';
      for (let j = i + 1; j < Math.min(i + 6, lines.length); j++) {
        const pm = lines[j].match(/^\s*(CoT|Structured|Event-grounded)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+\$(\d+\.\d+)\s*$/);
        if (pm) {
          rows.set(pm[1], pm.slice(2).map(Number));
        } else if (lines[j].trim() && !model) {
          model = cleanCell(lines[j]);
        }
      }
      if (model && rows.size === 4) {
        blocks.push({ model: guardSnapshot(model), rows });
      }
    }

    const out: LeaderboardRow[] = [];
    for (const blk of blocks) {
      const egFaith = round(blk.rows.get('Event-grounded')![0] * 100, 1);
      // Emit pure time-series prompt settings (Direct, CoT, Structured); keep extractor-assisted Event-grounded in stats
      for (const prompt of ['Direct', 'CoT', 'Structured'] as const) {
        const v = blk.rows.get(prompt)!;
        out.push({
          model: blk.model,
          setting: prompt,
          score: round(v[0] * 100, 1),
          cost: v[6],
          metrics: {
            unsupported: round(v[1] * 100, 1),
            claimsPerExpl: v[2],
            repairedFaith: round(v[3] * 100, 1),
            retention: round(v[5] * 100, 1),
            ...(prompt === 'Direct' ? { eventGroundedFaith: egFaith } : {}),
          },
        });
      }
    }
    if (out.length !== 15) throw new Error(`timeclaimbench: expected 15 rows (5 models x 3 prompts), got ${out.length}`);
    return out;
  },
};

export default board;
