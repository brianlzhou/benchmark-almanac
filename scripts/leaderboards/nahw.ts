// Nahw assesses Arabic grammatical competence across Grammar Understanding (GU, Grades 6-12),
// Grammatical Error Detection (GED), and Grammatical Error Correction (GEC). Table 2 reports GU
// accuracy across practical, theoretical, grade levels, and overall; Table 3 reports GED F1 and
// GEC accuracy for the same 10 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-long.296.pdf';

function canonicalKey(raw: string): string {
  const s = cleanCell(raw).toLowerCase();
  if (s === 'qwen-3-8b' || s === 'qwen3-8b') return 'qwen3-8b';
  return s;
}

function mapModel(raw: string): string {
  const s = cleanCell(raw);
  if (/^qwen-?3-8b$/i.test(s)) return 'Qwen3-8B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'nahw',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-long.296/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the Nahw EACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean across Grammar Understanding accuracy (GU), Grammatical Error Detection F1 (GED), and Grammatical Error Correction accuracy (GEC).',
  parts: {
    gu: { name: 'Grammar Understanding (GU)', group: 'Subtask', unit: '%', better: 'higher' },
    ged: { name: 'Grammatical Error Detection F1 (GED)', group: 'Subtask', unit: '%', better: 'higher' },
    gec: { name: 'Grammatical Error Correction (GEC)', group: 'Subtask', unit: '%', better: 'higher' },
    guPractical: { name: 'GU Practical', group: 'GU Mode', unit: '%', better: 'higher' },
    guTheoretical: { name: 'GU Theoretical', group: 'GU Mode', unit: '%', better: 'higher' },
    g6: { name: 'Grade 6', group: 'GU Grade', unit: '%', better: 'higher' },
    g7: { name: 'Grade 7', group: 'GU Grade', unit: '%', better: 'higher' },
    g8: { name: 'Grade 8', group: 'GU Grade', unit: '%', better: 'higher' },
    g9: { name: 'Grade 9', group: 'GU Grade', unit: '%', better: 'higher' },
    g10: { name: 'Grade 10', group: 'GU Grade', unit: '%', better: 'higher' },
    g11: { name: 'Grade 11', group: 'GU Grade', unit: '%', better: 'higher' },
    g12: { name: 'Grade 12', group: 'GU Grade', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2 = sliceBetween(text, /Practical\s+Theoretical\s+G6\s+G7/, /Table 2:\s*Accuracy of the grammar understanding task/, 3000);
    const t3 = sliceBetween(text, /GED\s+GEC/, /Table 3:\s*F1 scores for the grammatical error detection/, 2500);

    const t3Map = new Map<string, { ged: number; gec: number }>();
    for (const rawLine of t3.split(/\r?\n/)) {
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      t3Map.set(canonicalKey(m[1]), { ged: round(Number(m[2]), 2), gec: round(Number(m[3]), 2) });
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t2.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+((?:\d+\.\d+\s*){10})$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      const nums = m[2].trim().split(/\s+/).map(Number);
      const [guPractical, guTheoretical, g6, g7, g8, g9, g10, g11, g12, gu] = nums.map((x) => round(x, 2));
      const extra = t3Map.get(canonicalKey(rawName));
      if (!extra) throw new Error(`Nahw: missing Table 3 entry for ${rawName}`);
      const score = round((gu + extra.ged + extra.gec) / 3, 2);
      rows.push({
        model: mapModel(rawName),
        score,
        metrics: {
          gu,
          ged: extra.ged,
          gec: extra.gec,
          guPractical,
          guTheoretical,
          g6,
          g7,
          g8,
          g9,
          g10,
          g11,
          g12,
        },
      });
    }

    if (rows.length < 10) throw new Error(`Nahw: expected 10 rows across Tables 2 and 3, got ${rows.length}`);
    return rows;
  },
};

export default board;
