import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, cleanCell, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.2064.pdf';

const board: Leaderboard = {
  benchmark: 'dac-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2064/',
  feed: FEED,
  terms: 'Table 2 from the DAC-Bench ACL 2026 paper (2026.acl-long.2064, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean High-level (goal-only) step Exact Match (%) across the five task structures in Table 2, with High-level TM, SR, GP, and Low-level EM and SR in stats.',
  parts: {
    single: { name: 'Single', group: 'Task Structure' },
    conjunctive: { name: 'Conjunctive', group: 'Task Structure' },
    sequential: { name: 'Sequential', group: 'Task Structure' },
    conditional: { name: 'Conditional', group: 'Task Structure' },
    hierarchical: { name: 'Hierarchical', group: 'Task Structure' },
  },
  stats: {
    hlTm: { name: 'High-level Type Match', unit: '%', better: 'higher' },
    hlSr: { name: 'High-level Success Rate', unit: '%', better: 'higher' },
    hlGp: { name: 'High-level Goal Progress', unit: '%', better: 'higher' },
    llEm: { name: 'Low-level Exact Match', unit: '%', better: 'higher' },
    llSr: { name: 'Low-level Success Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Single\s+Conjunctive\s+Sequential\s+Conditional\s+Hierarchical/, /Table 2:\s*Main results for mobile GUI agents/i, 8000);
    const lines = sec.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < lines.length; i++) {
      const llM = lines[i].match(/^\s*LL\s+((?:\d+\.\d+\s*){20})$/);
      if (!llM) continue;
      const rawName = cleanCell(lines[i + 1] ?? '');
      const hlM = (lines[i + 2] ?? '').match(/^\s*HL\s+((?:\d+\.\d+\s*){20})$/);
      if (!rawName || !hlM) continue;
      const ll = llM[1].trim().split(/\s+/).map(Number);
      const hl = hlM[1].trim().split(/\s+/).map(Number);
      const avgOf = (arr: number[], offset: number) =>
        round((arr[offset] + arr[4 + offset] + arr[8 + offset] + arr[12 + offset] + arr[16 + offset]) / 5, 2);
      const isThinking = /\btk$/i.test(rawName);
      const baseName = isThinking ? rawName.replace(/\s+tk$/i, '').trim() : rawName;
      const score = avgOf(hl, 0);
      rows.push({
        model: guardSnapshot(baseName),
        setting: isThinking ? 'High-level, thinking' : 'High-level',
        score,
        metrics: {
          single: hl[0],
          conjunctive: hl[4],
          sequential: hl[8],
          conditional: hl[12],
          hierarchical: hl[16],
          hlTm: avgOf(hl, 1),
          hlSr: avgOf(hl, 2),
          hlGp: avgOf(hl, 3),
          llEm: avgOf(ll, 0),
          llSr: avgOf(ll, 2),
        },
      });
      i += 2;
    }
    if (rows.length !== 11) throw new Error(`dac-bench: expected 11 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
