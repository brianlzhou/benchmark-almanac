import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-industry.62.pdf';

const POLICY_NAMES: Record<string, string> = {
  TF: 'Task-Focused',
  PA: 'Persona-Adaptive',
  PC: 'Persona-Constrained',
};

const board: Leaderboard = {
  benchmark: 'shopperbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-industry.62/',
  feed: FEED,
  terms: 'Table 1 from the ShopperBench EACL 2026 Industry Track paper (2026.eacl-industry.62, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of Persona Fidelity Score (PFS), Path Consistency (PC), and Persona-Query Alignment (PQA) from Table 1 for Claude Haiku 4.5 across the three policy variants, with TSR, PFS, PC, and PQA in stats.',
  stats: {
    tsr: { name: 'Task Success Rate (TSR)', unit: 'score', better: 'higher' },
    pfs: { name: 'Persona Fidelity Score (PFS)', unit: 'score', better: 'higher' },
    pc: { name: 'Path Consistency (PC)', unit: 'score', better: 'higher' },
    pqa: { name: 'Persona-Query Alignment (PQA)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    // Section 5 confirms all three policy variants use Claude Haiku 4.5 as the sole underlying LLM.
    if (!/Claude[\s\S]{0,120}Haiku\s+4\.5/i.test(text)) {
      throw new Error('shopperbench: expected Claude Haiku 4.5 confirmation in Section 5');
    }
    const sec = sliceBetween(text, /Table 1:\s*Performance comparison\./, /Persona-Constrained/i, 2000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/\b(TF|PA|PC)\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\s+(0\.\d{3})\b/);
      if (!m) continue;
      const setting = POLICY_NAMES[m[1]];
      const [tsr, pfs, pc, pqa] = m.slice(2, 6).map(Number);
      rows.push({
        model: 'Claude Haiku 4.5',
        setting,
        score: round((pfs + pc + pqa) / 3, 4),
        metrics: {
          tsr: round(tsr, 3),
          pfs: round(pfs, 3),
          pc: round(pc, 3),
          pqa: round(pqa, 3),
        },
      });
    }
    if (rows.length !== 3) throw new Error(`shopperbench: expected 3 policy rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
