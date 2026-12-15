import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2512.01852';
const PAPER_URL = 'https://arxiv.org/abs/2512.01852';

export default {
  benchmark: 'bhram-il',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from BHRAM-IL (arXiv:2512.01852, Table 3).',
  parts: {
    enPrimaryScore: { name: 'English Prompt Primary Score', group: 'Primary Score', unit: 'score', better: 'higher' },
    nativePrimaryScore: { name: 'Native Prompt Primary Score', group: 'Primary Score', unit: 'score', better: 'higher' },
    enLcfs: { name: 'English Prompt LCFS', group: 'Fuzzy Score', unit: 'score', better: 'higher' },
    nativeLcfs: { name: 'Native Prompt LCFS', group: 'Fuzzy Score', unit: 'score', better: 'higher' },
  },
  stats: {
    enLangHallucination: { name: 'English Prompt Language Hallucination', unit: '%', better: 'lower' },
    nativeLangHallucination: { name: 'Native Prompt Language Hallucination', unit: '%', better: 'lower' },
  },
  headline:
    'Mean Primary Score (0 to 1 scale, higher is better) averaged across English and Native prompting conditions over all BHRAM-IL Indic hallucination categories in Table 3 of the BHRAM-IL paper (arXiv:2512.01852), with per-prompt Primary Score and LCFS in parts and Language Hallucination rates in stats. Ollama-served non-MXFP4 open models retain their Ollama tags separate from full-precision catalog entries.',
  aliases: {
    'GPT-OSS:120b': 'gpt-oss-120b',
    'GPT-OSS:20b': 'gpt-oss-20b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /English Prompts\s+Native Prompts/i,
      /Table 3:\s*Overall performance aggregated/i,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z0-9.\-_:]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      const [enLh, enPs, enLcfs, natLh, natPs, natLcfs] = m.slice(2, 8).map(Number);
      // Ollama default library tags (LLaMa3.2:3b, Qwen3:8b, Gemma3:*, Mistral-NeMo:12b) use Q4_K_M quantization unless explicitly FP16/F16 or native MXFP4 (GPT-OSS).
      const model =
        /^(?:GPT-OSS:|Krutrim2:|Navarasa2\.0:)/i.test(raw) ? raw : `Ollama/${raw}`;
      rows.push({
        model,
        score: round((enPs + natPs) / 2, 4),
        metrics: {
          enPrimaryScore: enPs,
          nativePrimaryScore: natPs,
          enLcfs,
          nativeLcfs: natLcfs,
          enLangHallucination: enLh,
          nativeLangHallucination: natLh,
        },
      });
    }
    if (rows.length !== 14) throw new Error(`bhram-il: expected 14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
