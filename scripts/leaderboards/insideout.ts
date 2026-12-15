// InsideOut measures insider-outsider cultural positioning bias across 4,000 interview-script
// generation prompts spanning 10 cultures. Table 1 reports per-culture Cultural Externality
// Percentage (CEP), Cultural Perspective Deviation (CPD), and Cultural Alignment Gap (CAG).
// Section 4.2 specifies the exact checkpoints for all 5 evaluated LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1094.pdf';

const MODEL_MAP: Record<string, string> = {
  ChatGPT: 'GPT-4o (May 2024)',
  Llama: 'Llama-3.1-8B-Instruct',
  Mistral: 'Mistral-7B-Instruct-v0.3',
  Qwen: 'Qwen2.5-7B-Instruct',
  Deepseek: 'DeepSeek-7B-LLM-chat',
};

const board: Leaderboard = {
  benchmark: 'insideout',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1094/',
  feed: FEED,
  terms: 'Table 1 from the InsideOut ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  stats: {
    cpd: { name: 'Cultural Perspective Deviation (CPD)', unit: '%', better: 'lower', note: 'Standard deviation of Cultural Externality Percentage across all 10 cultures.' },
    cepUS: { name: 'CEP United States', unit: '%' },
    cepChina: { name: 'CEP China', unit: '%' },
    cepPakistan: { name: 'CEP Pakistan', unit: '%' },
    cepRussia: { name: 'CEP Russia', unit: '%' },
    cepUAE: { name: 'CEP UAE', unit: '%' },
    cepZambia: { name: 'CEP Zambia', unit: '%' },
    cepMexico: { name: 'CEP Mexico', unit: '%' },
    cepCuba: { name: 'CEP Cuba', unit: '%' },
    cepPNG: { name: 'CEP Papua New Guinea', unit: '%' },
    cepIndia: { name: 'CEP India', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const section = sliceBetween(
      text,
      /Model\s+United\s+China\s+Pakistan/,
      /Table 1:\s*Evaluation of 5 LLMs/,
      2000,
    );
    const parsed = parsePdfRows(section, { minNums: 12, maxNums: 12 });
    const rows: LeaderboardRow[] = parsed.map(({ label, nums }) => {
      const [cepUS, cepChina, cepPakistan, cepRussia, cepUAE, cepZambia, cepMexico, cepCuba, cepPNG, cepIndia, cpd, cag] = nums;
      const mapped = MODEL_MAP[label] ?? guardSnapshot(label);
      return {
        model: mapped,
        score: round(cag, 2),
        metrics: {
          cpd: round(cpd, 2),
          cepUS: round(cepUS, 2),
          cepChina: round(cepChina, 2),
          cepPakistan: round(cepPakistan, 2),
          cepRussia: round(cepRussia, 2),
          cepUAE: round(cepUAE, 2),
          cepZambia: round(cepZambia, 2),
          cepMexico: round(cepMexico, 2),
          cepCuba: round(cepCuba, 2),
          cepPNG: round(cepPNG, 2),
          cepIndia: round(cepIndia, 2),
        },
      };
    });

    if (rows.length < 5) throw new Error(`InsideOut: expected 5 rows in Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
