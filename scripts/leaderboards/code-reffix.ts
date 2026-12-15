import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

function normalizeModel(raw: string, scale: string): string {
  const s = cleanCell(raw);
  if (!scale || scale === '-' || /^DeepSeek-V3\.2$/i.test(s)) return guardSnapshot(s);
  if (/^Mistral-v0\.3$/i.test(s)) return 'Mistral-' + scale + '-Instruct-v0.3';
  return s + '-' + scale;
}

const board: Leaderboard = {
  benchmark: 'code-reffix',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.762/',
  feed: 'https://aclanthology.org/2026.findings-acl.762.pdf',
  terms: 'Table 2 from the Code-RefFix paper in Findings of ACL 2026 (CC BY 4.0).',
  headline: 'Self-reflection code repair pass rate (Pself All) across easy and hard tasks.',
  stats: {
    pfixAll: { name: 'Direct Fix All (Pfix)', unit: '%' },
    pguidAll: { name: 'Oracle-Guided Fix All (Pguid)', unit: '%' },
    pselfEasy: { name: 'Self-Reflection Easy', unit: '%' },
    pselfHard: { name: 'Self-Reflection Hard', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2:\s*Validity of reflection and bottleneck identification/, /Bold indicates global optimal/, 10000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Closed-Source|Open-Source|General|Code|Community|Work)\s+)?([A-Za-z0-9._()-]+)\s+(-|\d+(?:\.\d+)?B)\s+((?:-?\d+(?:\.\d+)?\s+){14}-?\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (!rawName || isRefRow(rawName)) continue;
      const nums = m[3].trim().split(/\s+/).map(Number);
      if (nums.length !== 15) continue;
      rows.push({
        model: normalizeModel(rawName, m[2]),
        score: nums[5],
        metrics: {
          pfixAll: nums[2],
          pguidAll: nums[8],
          pselfEasy: nums[3],
          pselfHard: nums[4],
        },
      });
    }
    return rows;
  },
};

export default board;
