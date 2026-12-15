import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.emnlp-main.742/';
const PDF_URL = 'https://aclanthology.org/2026.emnlp-main.742.pdf';

function normModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  const map: Record<string, string> = {
    'Llama 3.1 it (8B)': 'Llama-3.1-8B-Instruct',
    'Llama 3.1 (8B)': 'Llama-3.1-8B-Instruct',
    'Llama 3.2 it (3B)': 'Llama-3.2-3B-Instruct',
    'Llama 3.2 (3B)': 'Llama-3.2-3B-Instruct',
    'Llama 3.2 it (1B)': 'Llama 3.2 1B',
    'Llama 3.2 (1B)': 'Llama 3.2 1B',
    'Gemma 4 (E2B)': 'Gemma 4 E2B',
    'Gemma 4 (E4B)': 'Gemma 4 E4B',
    'Qwen 3 (8B)': 'Qwen3-8B',
    'Qwen 3 (4B)': 'Qwen3-4B',
    'Qwen 3 (1.7B)': 'Qwen3-1.7B',
    'Qwen 3 (0.6B)': 'Qwen3-0.6B',
    'Qwen 3.5 (9B)': 'Qwen3.5-9B',
    'Qwen 3.5 (4B)': 'Qwen3.5-4B',
    'Qwen 3.5 (2B)': 'Qwen3.5-2B',
    'Qwen 3.5 (0.8B)': 'Qwen3.5-0.8B',
    'Nemotron 3 Nano (4B)': 'Nemotron 3 Nano 4B',
    'Claude 4.5 Haiku': 'Claude Haiku 4.5',
    'GPT-5': 'GPT-5',
    'Sabia 3': 'Sabia 3',
  };
  return map[s] ?? guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'portuguese-ifeval',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Tables 4 and 5 from EMNLP 2026 (ACL Anthology, CC BY 4.0).',
  headline: 'Overall average of Strict and Loose prompt-level instruction-following accuracy (%) on Portuguese-IFEval from Table 4, with Strict, Loose, and Portuguese-specific constraints in stats and parts.',
  parts: {
    ptSpecificStrict: { name: 'Portuguese-specific instructions', group: 'Subset', note: 'Instruction-level strict accuracy (%) on Portuguese-specific constraints only (Table 5).' },
  },
  stats: {
    strict: { name: 'Strict accuracy', unit: '%', better: 'higher', note: 'Prompt-level strict instruction-following accuracy on Portuguese-IFEval (Table 4).' },
    loose: { name: 'Loose accuracy', unit: '%', better: 'higher', note: 'Prompt-level loose instruction-following accuracy on Portuguese-IFEval (Table 4).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t4Sec = sliceBetween(text, /Model\s+EN\s+ES\s+FR\s+JA\s+PT\s+Avg\s+Model\s+Strict\s+Loose\s+Avg/i, /Table\s+4:\s+Portuguese-IFEval results/i, 8000);
    const t5Sec = sliceBetween(text, /Model\s+ES\s+FR\s+JA\s+PT\s+Avg\s+6\s+Conclusion/i, /Table\s+5:\s+Strict scores on instruction level/i, 6000);

    // Parse Table 5 PT-specific instruction-level strict scores (left column)
    const t5Pt = new Map<string, number>();
    const t5Lines = t5Sec.split(/\r?\n/);
    for (let i = 0; i < t5Lines.length; i++) {
      const left = t5Lines[i].slice(0, 82);
      const m = left.match(/^\s*([A-Za-z0-9. ()-]+?)\s{2,}(\d+\.\d+)\s*†?\s+(\d+\.\d+)\s*†?\s+(\d+\.\d+)\s*†?\s+(\d+\.\d+)\s*†?\s+(\d+\.\d+)/);
      if (m) {
        t5Pt.set(normModel(m[1]), Number(m[5]));
      }
    }
    // Handle Tucano2 Qwen (1.5B) and (3.7B) wrapped layout in Table 5 if present
    const wrapMatch = t5Sec.match(/Tucano2 Qwen \(1\.5B\)\s*\n\s*Tucano2 Qwen \(3\.7B\)\s*\n[\s\S]*?(\d+\.\d+)\s*\n\s*(\d+\.\d+)\s*\n[\s\S]*?(\d+\.\d+)\s*\n\s*(\d+\.\d+)\s*\n[\s\S]*?(\d+\.\d+)\s*\n\s*(\d+\.\d+)\s*\n[\s\S]*?(\d+\.\d+)\s*\n\s*(\d+\.\d+)\s*\n[\s\S]*?(\d+\.\d+)\s*\n\s*(\d+\.\d+)/);
    if (wrapMatch) {
      t5Pt.set(normModel('Tucano2 Qwen (1.5B)'), Number(wrapMatch[7]));
      t5Pt.set(normModel('Tucano2 Qwen (3.7B)'), Number(wrapMatch[8]));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of t4Sec.split(/\r?\n/)) {
      const right = line.slice(84);
      if (!right.trim()) continue;
      // Non-API rows: Model   Strict ± sd [†]   Loose ± sd [†]   Avg [†]
      const mNonApi = right.match(/^\s*([A-Za-z0-9. ()-]+?)\s{2,}(\d+\.\d+)\s*±\s*\d+\.\d+\s*†?\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s*†?\s+(\d+\.\d+)/);
      if (mNonApi) {
        const model = normModel(mNonApi[1]);
        const metrics: Record<string, number> = { strict: Number(mNonApi[2]), loose: Number(mNonApi[3]) };
        const ptSpec = t5Pt.get(model);
        if (ptSpec !== undefined) metrics.ptSpecificStrict = ptSpec;
        rows.push({ model, score: Number(mNonApi[4]), metrics });
        continue;
      }
      // API rows: Model   Strict   Loose   Avg
      const mApi = right.match(/^\s*(Claude 4\.5 Haiku|GPT-4o|GPT-5|Gemini 2\.5 Pro|Sabia 3)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)/);
      if (mApi) {
        const model = normModel(mApi[1]);
        const metrics: Record<string, number> = { strict: Number(mApi[2]), loose: Number(mApi[3]) };
        const ptSpec = t5Pt.get(model);
        if (ptSpec !== undefined) metrics.ptSpecificStrict = ptSpec;
        rows.push({ model, score: Number(mApi[4]), metrics });
      }
    }

    if (rows.length !== 25) {
      throw new Error(`portuguese-ifeval: expected 25 rows in Table 4, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
