import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.eacl-short.21.pdf';

const MODEL_MAP: Record<string, string> = {
  'gpt-4.1': 'GPT-4.1',
  'GPT-4.1': 'GPT-4.1',
  'deepseek-chat': 'DeepSeek-V3 (snapshot unspecified)',
  'DeepSeek-Chat': 'DeepSeek-V3 (snapshot unspecified)',
  'gemini-2.0-flash': 'Gemini 2.0 Flash (snapshot unspecified)',
  'Gemini-2.0-flash': 'Gemini 2.0 Flash (snapshot unspecified)',
  'Qwen2.5-14B-Instruct': 'Qwen2.5-14B',
  'Llama-3.1-8B-Instruct': 'Llama-3.1-8B-Instruct',
  'Qwen2.5-7B-Instruct': 'Qwen2.5-7B-Instruct',
  'Qwen2.5-3B-Instruct': 'Qwen2.5-3B',
};

const board: Leaderboard = {
  benchmark: 'americas-indigenous-linguistic-competence',
  static: 'paper',
  url: 'https://aclanthology.org/2026.eacl-short.21/',
  feed: FEED,
  terms: 'Tables 1 and 4 from the Americas Indigenous Linguistic Competence EACL 2026 short paper (2026.eacl-short.21, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean accuracy (%) across Language Identification (mean of Easy, Hard, Full, and Open settings in Table 1) and Grammatical Feature Classification (mean of Bribri and Nahuatl in Table 4).',
  parts: {
    lidEasy: { name: 'Language ID: Easy', group: 'Language Identification', unit: '%' },
    lidHard: { name: 'Language ID: Hard', group: 'Language Identification', unit: '%' },
    lidFull: { name: 'Language ID: Full', group: 'Language Identification', unit: '%' },
    lidOpen: { name: 'Language ID: Open', group: 'Language Identification', unit: '%' },
    gramBribri: { name: 'Grammar: Bribri', group: 'Grammatical Features', unit: '%' },
    gramNahuatl: { name: 'Grammar: Nahuatl', group: 'Grammatical Features', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec1 = sliceBetween(text, /Multiple Choice[\s\S]{0,120}Easy\s+Hard\s+Full\s+Open/, /Table 1:\s*Language Identification/, 2500);
    const sec4 = sliceBetween(text, /Model\s+Bribri\s+Nahuatl/, /Table 4:\s*Model Accuracy Summary/, 2500);

    const lid = new Map<string, [number, number, number, number]>();
    for (const line of sec1.split(/\r?\n/)) {
      const left = line.slice(0, 62);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^Random/i.test(raw)) continue;
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      lid.set(model, [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5])]);
    }

    const gram = new Map<string, [number, number]>();
    for (const line of sec4.split(/\r?\n/)) {
      const m = line.match(/([A-Za-z][A-Za-z0-9.\-]+)\s{2,}(\d+)\s+(\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (/^(?:Random|Model)$/i.test(raw)) continue;
      const model = MODEL_MAP[raw] ?? guardSnapshot(raw);
      gram.set(model, [Number(m[2]), Number(m[3])]);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, [e, h, f, o]] of lid) {
      const g = gram.get(model);
      if (!g) throw new Error(`americas-indigenous-linguistic-competence: missing Table 4 row for ${model}`);
      const lidMean = (e + h + f + o) / 4;
      const gramMean = (g[0] + g[1]) / 2;
      rows.push({
        model,
        score: round((lidMean + gramMean) / 2, 2),
        metrics: {
          lidEasy: e,
          lidHard: h,
          lidFull: f,
          lidOpen: o,
          gramBribri: g[0],
          gramNahuatl: g[1],
        },
      });
    }

    if (rows.length < 7) throw new Error(`americas-indigenous-linguistic-competence: expected 7 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
