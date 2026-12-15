import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.593.pdf';

function normalizeBnName(raw: string): string {
  const s = cleanCell(raw)
    .replace(/\bL\s+LAMA\s*-/gi, 'Llama-')
    .replace(/\bI\s+NSTRUCT\b/gi, 'Instruct')
    .replace(/\bQ\s+WEN\s*-?\s*P\s+LUS\b/gi, 'Qwen-Plus')
    .replace(/\bQ\s+WEN\s*3-/gi, 'Qwen3-')
    .replace(/\bG\s+EMMA\s*-/gi, 'Gemma-')
    .replace(/\bT\s+ITU\s*LLM-/gi, 'TituLLM-')
    .replace(/\bT\s+IGER\s*LLM-/gi, 'TigerLLM-')
    .replace(/\bBANGLA\s*LL\s*A\s*MA-/gi, 'BanglaLLaMA-')
    .replace(/\bGPT-5-M\s+INI\b/gi, 'GPT-5-mini')
    .replace(/\bG\s+ROK\s+4\s+FAST\b/gi, 'Grok 4 Fast')
    .replace(/\bG\s+EMINI\s+2\.5\s+F\s+LASH\b/gi, 'Gemini 2.5 Flash')
    .replace(/\bD\s+EEP\s*S\s*EEK\s*-V3\.2-E\s*XP\b/gi, 'DeepSeek-V3.2-Exp')
    .replace(/\s+/g, ' ')
    .trim();
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'bnmmlu',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.593/',
  feed: FEED,
  terms: 'Table 9 from the BnMMLU Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall zero-shot direct non-reasoning accuracy (%) across all 134,375 questions in BnMMLU-FULL (Table 9), with four domain group scores in parts.',
  parts: {
    stem: { name: 'STEM', unit: '%' },
    humanities: { name: 'Humanities', unit: '%' },
    socialSciences: { name: 'Social Sciences', unit: '%' },
    others: { name: 'Others', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 8:\s*Subject sizes[\s\S]{0,400}?Model\s+STEM\s+Humanities\s+Social Sciences\s+Others\s+Overall/,
      /Table 9:\s*Average accuracy/,
      5000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.{3,55}?)\s{2,}(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*\([+-]\d+\.\d{2}\)\s*$/,
      );
      if (!m) continue;
      const model = normalizeBnName(m[1]);
      if (!model || isRefRow(model)) continue;
      rows.push({
        model,
        setting: '0-shot Direct (Non-Reasoning)',
        score: Number(m[6]),
        metrics: {
          stem: Number(m[2]),
          humanities: Number(m[3]),
          socialSciences: Number(m[4]),
          others: Number(m[5]),
        },
      });
    }
    if (rows.length < 20) throw new Error(`BnMMLU Table 9 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
