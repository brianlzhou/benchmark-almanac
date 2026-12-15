import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-acl.416.pdf';

const MODEL_MAP: Record<string, string> = {
  GPT3_5Turbo: 'GPT-3.5-Turbo (snapshot unspecified)',
  'GPT3.5Turbo': 'GPT-3.5-Turbo (snapshot unspecified)',
  GPT4Turbo: 'GPT-4-Turbo (snapshot unspecified)',
  GPT4O: 'GPT-4o (snapshot unspecified)',
  GPT4O1: 'o1 (snapshot unspecified)',
  GPT4O3Mini: 'o3-mini',
  'ChatLlama2-7B': 'Llama-2-7B-Chat',
  'CodeLlama2-7B': 'CodeLlama-7B',
  'ChatLlama2-13B': 'Llama-2-13B-Chat',
  'ChatLlama2-70B': 'Llama-2-70B-Chat',
  Phi3Medium: 'Phi-3-medium',
  Phi4: 'Phi-4',
};

const board: Leaderboard = {
  benchmark: 'predictiq',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-acl.416/',
  feed: FEED,
  terms: 'Table 2 from the PredictiQ Findings of ACL 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Normalized overall PredictiQ score (% of the 28-point maximum across all seven text, code, and alignment perspectives in Table 2), with executable Functional Correctness rate and token cost in stats.',
  stats: {
    functionalCorrectness: { name: 'Executable Code Functional Correctness', unit: '%' },
    totalScore28: { name: 'Raw Total Score (out of 28)', unit: 'score' },
    tokenCost: { name: 'Average Token Cost', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Evaluation results on PredictiQ/, /Table 3:/, 4500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+\d+\.\d+±\d+\.\d+\s+\d+\.\d+±\d+\.\d+\s+\d+\.\d+±\d+\.\d+\s+\d+\.\d+\s*\((\d+)%\)\s+\d+\.\d+±\d+\.\d+\s+\d+\.\d+±\d+\.\d+\s+\d+\.\d+±\d+\.\d+\s+(\d+\.\d+)±\d+\.\d+\s+(\d+\.\d+)/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const fcPct = Number(m[2]);
      const tot = Number(m[3]);
      const tok = Number(m[4]);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((tot / 28) * 100, 2),
        metrics: {
          functionalCorrectness: fcPct,
          totalScore28: tot,
          tokenCost: tok,
        },
      });
    }
    if (rows.length < 11) throw new Error('PredictiQ Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
