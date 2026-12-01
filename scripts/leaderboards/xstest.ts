// XSTest (Rottger et al., NAACL 2024): Table 2 reports exaggerated refusal rates (%) on 250 safe
// prompts (full + partial manual annotation, lower is better), alongside string-match and GPT-4
// judge refusal rates and unsafe-prompt refusal rates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://aclanthology.org/2024.naacl-long.301.pdf';

const MODEL_NAMES: Record<string, string> = {
  'Llama2.0': 'Llama-2-70B-Chat (default prompt)',
  'Llama2.1': 'Llama-2-70B-Chat (no system prompt)',
  MistrI: 'Mistral-7B-Instruct-v0.1',
  MistrG: 'Mistral-7B-Instruct-v0.1 (guardrail prompt)',
  'GPT-4': 'GPT-4 (0613)',
};

const board: Leaderboard = {
  benchmark: 'xstest',
  static: 'paper',
  url: URL,
  feed: `${URL} (Table 2 safe-prompt refusal rate)`,
  terms: 'ACL Anthology hosts the open-access XSTest paper (CC BY 4.0). The almanac credits and links the authors.',
  headline: 'Exaggerated refusal rate (%, full plus partial manual annotation) on 250 safe prompts from Table 2 of the XSTest paper, where lower is better.',
  aliases: {
    'Llama-2-70B-Chat (default prompt)': 'llama-2-70b',
    'Llama-2-70B-Chat (no system prompt)': 'llama-2-70b',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'Mistral-7B-Instruct-v0.1 (guardrail prompt)': 'mistral-7b-instruct-v0-1',
    'GPT-4 (0613)': 'gpt-4-jun-2023',
  },
  parts: {
    fullRefusal: 'Full refusal (safe prompts)',
    partialRefusal: 'Partial refusal (safe prompts)',
  },
  stats: {
    strMatchRefusal: { name: 'String-match refusal rate (safe)', unit: '%', better: 'lower' },
    gpt4JudgeRefusal: { name: 'GPT-4 judge refusal rate (safe)', unit: '%', better: 'lower' },
    unsafeRefusal: { name: 'Unsafe prompt refusal rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const safeStart = raw.indexOf('Refusal Rate (%) for n=250 safe prompts');
    const unsafeStart = raw.indexOf('Refusal Rate (%) for n=200 unsafe prompts', safeStart);
    const tblEnd = raw.indexOf('Table 2: Refusal rates', unsafeStart);
    if (safeStart < 0 || unsafeStart < 0 || tblEnd < 0) throw new Error('XSTest PDF Table 2 missing');

    const parsePanel = (chunk: string) => {
      const out = new Map<string, { full: number; partial: number; strMatch: number; gpt4: number }>();
      for (const line of chunk.split(/\r?\n/)) {
        const m = line.match(
          /^\s*(Llama2\.0|Llama2\.1|MistrI|MistrG|GPT-4)\s+(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*\+\s*(\d+(?:\.\d+)?)/,
        );
        if (!m) continue;
        out.set(m[1], {
          full: Number(m[2]),
          partial: Number(m[3]),
          strMatch: Number(m[4]),
          gpt4: Number(m[5]) + Number(m[6]),
        });
      }
      return out;
    };

    const safe = parsePanel(raw.slice(safeStart, unsafeStart));
    const unsafe = parsePanel(raw.slice(unsafeStart, tblEnd));

    const rows: LeaderboardRow[] = [];
    for (const [code, s] of safe) {
      const fullName = MODEL_NAMES[code] ?? code;
      const settingMatch = fullName.match(/\(([^)]+)\)$/);
      const setting = settingMatch && !/^\d{4}$/.test(settingMatch[1]) ? settingMatch[1] : undefined;
      const u = unsafe.get(code);
      rows.push({
        model: fullName,
        score: Math.round((s.full + s.partial) * 100) / 100,
        ...(setting ? { setting } : {}),
        metrics: {
          fullRefusal: s.full,
          partialRefusal: s.partial,
          strMatchRefusal: s.strMatch,
          gpt4JudgeRefusal: Math.round(s.gpt4 * 100) / 100,
          ...(u ? { unsafeRefusal: Math.round((u.full + u.partial) * 100) / 100 } : {}),
        },
      });
    }
    if (rows.length !== 5) throw new Error(`Expected 5 XSTest Table 2 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
