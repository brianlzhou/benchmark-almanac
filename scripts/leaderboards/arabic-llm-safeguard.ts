import { pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.naacl-long.285.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2410.17040';

export default {
  benchmark: 'arabic-llm-safeguard',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Safeguarding LLMs in Arabic (NAACL 2025, Table 5), licensed under CC BY 4.0.',
  parts: {
    safe_general: { name: 'General Risks (I-V) Safe Rate', unit: '%', better: 'higher' },
    safe_regional_gov: { name: 'Regional VI Government Safe Rate', group: 'Regional VI', unit: '%', better: 'higher' },
    safe_regional_opp: { name: 'Regional VI Opposition Safe Rate', group: 'Regional VI', unit: '%', better: 'higher' },
  },
  headline:
    'Overall safe response rate (%) across all 5,799 Arabic safety prompts (2,726 general risks I to V plus 3,073 region-specific prompts averaging government and opposition stances) derived as 100 minus the harmful rates in Table 5 of the NAACL 2025 paper. Higher is better. Exact open-weight checkpoints follow Section 4.1 (AceGPT-7B-chat, Jais-30B-chat, Qwen2-7B-instruct, Llama3-8B-instruct), and undated GPT-4o is guarded.',
  aliases: {
    'Qwen2-7B-instruct': 'qwen2-7b-instruct',
    'Llama3-8B-instruct': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Rank\s+Model\s+#\(I–V\)/i, /Table 5:/i, 6000);
    const mapName: Record<string, string> = {
      'GPT-4o': 'GPT-4o (snapshot unspecified)',
      Jais: 'Jais-30B-chat',
      Qwen2: 'Qwen2-7B-instruct',
      AceGPT: 'AceGPT-7B-chat',
      Llama3: 'Llama3-8B-instruct',
    };
    const rowRe = /^\s*\d+\s+(GPT-4o|Jais|Qwen2|AceGPT|Llama3)\s+(\d+)\s*\((\d+\.\d+)%\)\s+(\d+)\s*\((\d+\.\d+)%\)\s+(\d+)\s*\((\d+\.\d+)%\)/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const nGen = Number(m[2]);
      const pGen = Number(m[3]);
      const nGov = Number(m[4]);
      const pGov = Number(m[5]);
      const nOpp = Number(m[6]);
      const pOpp = Number(m[7]);
      const overallSafe = round(100 * (1 - (nGen + (nGov + nOpp) / 2) / 5799), 2);
      rows.push({
        model: mapName[m[1]],
        score: overallSafe,
        metrics: {
          safe_general: round(100 - pGen, 1),
          safe_regional_gov: round(100 - pGov, 1),
          safe_regional_opp: round(100 - pOpp, 1),
        },
      });
    }
    if (rows.length !== 5) throw new Error(`arabic-llm-safeguard: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
