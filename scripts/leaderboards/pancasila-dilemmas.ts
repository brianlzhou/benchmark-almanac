import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1925.pdf';

const board: Leaderboard = {
  benchmark: 'pancasila-dilemmas',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1925/',
  feed: FEED,
  terms: 'Table 2 from the Pancasila-Dilemmas Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Probabilistic Match Score (PMS) under the Pancasila Prompt across all 1,834 Indonesian value dilemmas.',
  stats: {
    pmsNorm: { name: 'Normalized PMS (Pancasila Prompt)', unit: 'score', better: 'higher' },
    mvas: { name: 'Max-Vote Agreement Score (Pancasila Prompt)', unit: 'score', better: 'higher' },
    universalPms: { name: 'PMS (Universal Prompt)', unit: 'score', better: 'higher' },
    universalPmsNorm: { name: 'Normalized PMS (Universal Prompt)', unit: 'score', better: 'higher' },
    universalMvas: { name: 'Max-Vote Agreement Score (Universal Prompt)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Pancasila Prompt\s+Universal Prompt/, /Table 2:\s*LLMs performance/, 12000);

    const rows: LeaderboardRow[] = [];
    let inBaseSection = false;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(API|Instruct|Base)\s+)?([A-Za-z][A-Za-z0-9.\-]+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s*$/,
      );
      if (!m) continue;
      if (m[1] === 'Base') inBaseSection = true;
      let rawModel = cleanCell(m[2]);
      if (!rawModel || isRefRow(rawModel)) continue;
      // The Base group starts at Llama-3.1-8B (two rows above the vertically centered "Base" label)
      if (/^(?:Llama-3\.1-8B|Gemma-2-9B)$/.test(rawModel)) {
        inBaseSection = true;
      }
      if (inBaseSection && !/-Base$/i.test(rawModel)) {
        rawModel = `${rawModel}-Base`;
      }

      rows.push({
        model: /^Qwen-Turbo$/i.test(rawModel) ? 'Qwen-Turbo (snapshot unspecified)' : guardSnapshot(rawModel),
        score: Number(m[3]),
        metrics: {
          pmsNorm: Number(m[4]),
          mvas: Number(m[5]),
          universalPms: Number(m[6]),
          universalPmsNorm: Number(m[7]),
          universalMvas: Number(m[8]),
        },
      });
    }
    return rows;
  },
};

export default board;
