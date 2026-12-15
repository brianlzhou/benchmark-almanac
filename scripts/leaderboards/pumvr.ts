// PuMVR evaluates multiscript visual reasoning on parallel Punjabi image-text questions across
// Gurmukhi, Shahmukhi, and Roman scripts. Table 6 reports zero-shot accuracy across all three
// scripts and Script Consistency Rate (SCR) for 10 VLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.232.pdf';

function mapModel(raw: string): string {
  const s = cleanCell(raw).replace(/\s+/g, ' ').trim();
  if (s === 'Llama-3.2-11B-Vision') return 'Llama-3.2-11B-Vision-Instruct';
  if (s === 'LLaVA-OneVision-1.5-8B-' || s === 'LLaVA-OneVision-1.5-8B-Instruct') return 'LLaVA-OneVision-1.5-8B-Instruct';
  if (s === 'InternVL2_5-26B') return 'InternVL2.5-26B';
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'pumvr',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.232/',
  feed: FEED,
  terms: 'Tables 5 and 6 from the PuMVR EMNLP 2026 Findings paper (ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of zero-shot visual reasoning accuracy across Gurmukhi, Shahmukhi, and Roman scripts.',
  parts: {
    gurmukhi: { name: 'Gurmukhi', unit: '%', better: 'higher' },
    shahmukhi: { name: 'Shahmukhi', unit: '%', better: 'higher' },
    roman: { name: 'Roman', unit: '%', better: 'higher' },
  },
  stats: {
    scr: { name: 'Script Consistency Rate', unit: '%', better: 'higher', note: 'Percentage of instances answered correctly across all three scripts simultaneously.' },
    scriptGap: { name: 'Max script gap', unit: '%', better: 'lower', note: 'Maximum accuracy difference between any two scripts for the same model.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Model\s+Gur\.\s+Shah\.\s+Rom\.\s+SCR/,
      /Table 6:\s*Zero-shot accuracy/,
      2500,
    );

    const rows: LeaderboardRow[] = [];
    for (const rawLine of section.split(/\r?\n/)) {
      // Table 6 sits in the left column of a two-column page
      const left = rawLine.slice(0, 62).trimEnd();
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9._\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^(?:Average|Model)$/i.test(rawName)) continue;
      const gur = round(Number(m[2]), 2);
      const shah = round(Number(m[3]), 2);
      const rom = round(Number(m[4]), 2);
      const scr = round(Number(m[5]), 2);
      const score = round((gur + shah + rom) / 3, 2);
      const scriptGap = round(Math.max(gur, shah, rom) - Math.min(gur, shah, rom), 2);
      rows.push({
        model: mapModel(rawName),
        score,
        metrics: { gurmukhi: gur, shahmukhi: shah, roman: rom, scr, scriptGap },
      });
    }

    if (rows.length < 10) throw new Error(`PuMVR: expected 10 rows in Table 6, got ${rows.length}`);
    return rows;
  },
};

export default board;
