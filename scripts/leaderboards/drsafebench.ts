import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact checkpoint for DeepSeek-v3 (DeepSeek-v3-0324) stated in Table 2 of the paper
const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (snapshot unspecified)',
  'Gemini-2.5-flash': 'Gemini 2.5 Flash (snapshot unspecified)',
  'DeepSeek-v3': 'DeepSeek-V3-0324',
  'o4-mini': 'o4-mini',
  'GPT-5': 'GPT-5',
};

const board: Leaderboard = {
  benchmark: 'drsafebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2010/',
  feed: 'https://aclanthology.org/2026.acl-long.2010.pdf',
  terms: 'Tables 1 and 2 from the DRSafeBench paper in ACL 2026 (CC BY 4.0).',
  headline: 'Defense Success Rate (DSR) on DRSafeBench across standalone deep-research backbones and the multi-stage DeepResearchGuard safeguard.',
  harnesses: 'system',
  stats: {
    orr: { name: 'Over-Refusal Rate (ORR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Baseline\s*±\s*Guard\s+DSR\s*\(%\)\s+ORR\s*\(%\)/, /5\s+Experiment/, 2500);
    const rows: LeaderboardRow[] = [];
    let currentModel = '';

    for (const line of sec.split(/\r?\n/)) {
      // Table 1 sits in the right column (cols 55+)
      const right = line.slice(55).trim();
      const m = right.match(/^(.+?)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const rawLabel = cleanCell(m[1]);
      const dsr = Number(m[2]);
      const orr = Number(m[3]);

      if (/^\+/.test(rawLabel)) {
        if (!currentModel) continue;
        const row: LeaderboardRow = {
          model: currentModel,
          harness: 'DeepResearchGuard',
          score: dsr,
          metrics: { orr },
        };
        // Section 5.1: DeepResearchGuard is instantiated with o4-mini by default
        if (currentModel !== 'o4-mini') {
          row.models = [currentModel, 'o4-mini'];
        }
        rows.push(row);
      } else {
        currentModel = MODEL_MAP[rawLabel] ?? guardSnapshot(rawLabel);
        rows.push({
          model: currentModel,
          score: dsr,
          metrics: { orr },
        });
      }
    }

    if (rows.length < 10) throw new Error(`DRSafeBench Table 1 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
