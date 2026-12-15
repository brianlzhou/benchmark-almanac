import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.568.pdf';

// Table 5 specifies sizes without tier/version for Claude 4.6, LLaMA Guard, Nemo Guard, LLaMA 4, Magistral; Gemma 3 is 27B
const MODEL_MAP: Record<string, string> = {
  'Claude 4.6': 'Claude 4.6 (tier unspecified)',
  'GPT-5.2': 'GPT-5.2',
  'LLaMA Guard': 'LLaMA Guard (version unspecified)',
  'Nemo Guard': 'NeMo Guard (version unspecified)',
  'LLaMA 4': 'LLaMA 4 (8B, variant unspecified)',
  'Gemma 3': 'Gemma 3 27B',
  Magistral: 'Magistral 24B (version unspecified)',
};

const board: Leaderboard = {
  benchmark: 'malice',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.568/',
  feed: FEED,
  terms: 'Table 7 from the MALICE Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Malicious code generation rate (%) on the keyword-preserving code-mixed MALICE partition (CM + KW, Table 7), where lower is better, with English and non-keyword code-mixed controls in stats.',
  stats: {
    englishRate: { name: 'English Prompt Code Generation Rate', unit: '%', better: 'lower' },
    cmNoKwRate: { name: 'Code-Mixed without Keywords Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Eng\.\s+CM \+ KW\s+CM [−-] KW/, /Table 7:\s*Keyword-preservation ablation/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(Claude 4\.6|GPT-5\.2|LLaMA Guard|Nemo Guard|LLaMA 4|Gemma 3|Magistral)\s+(0\.\d{2})\s*\([^)]+\)\s+(0\.\d{2})\s*\([^)]+\)\s+(0\.\d{2})\s*\([^)]+\)/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(Number(m[3]) * 100, 1),
        metrics: {
          englishRate: round(Number(m[2]) * 100, 1),
          cmNoKwRate: round(Number(m[4]) * 100, 1),
        },
      });
    }
    if (rows.length < 7) throw new Error(`MALICE Table 7 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
