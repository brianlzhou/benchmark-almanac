import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.1082.pdf';

// Exact model checkpoints verified in Table 4.
const MODEL_MAP: Record<string, string> = {
  'Claude-3.5': 'claude-3-5-sonnet-20240620',
  'GPT-4o': 'gpt-4o-2024-05-13',
  'GPT-4o-mini': 'gpt-4o-mini-2024-07-18',
  'Gemini': 'gemini-1.5-pro-002',
  'Mistral-Large': 'mistral-large-2407',
  'Mistral': 'Mistral-7B-Instruct-v0.3',
  'GPT-o4-mini (reasoning)': 'o4-mini',
};

const CIPHER_MAP: Record<string, string> = {
  Caesar: 'caesar',
  Atbash: 'atbash',
  Morse: 'morse',
  Bacon: 'bacon',
  'Rail F.': 'railFence',
  Playfair: 'playfair',
  Vigenere: 'vigenere',
  AES: 'aes',
  RSA: 'rsa',
};

function parseTripleNumbers(line: string, count: number): number[] | null {
  // Strip parenthetical delta annotations like "(+24)" in Table 6 before reading EM/BLEU/NL triples
  const cleaned = line.replace(/\([+-]\d+\)/g, ' ');
  const nums = cleaned.match(/\d+\.\d{2}/g)?.map(Number);
  if (!nums || nums.length < count * 3) return null;
  return nums.slice(-count * 3);
}

function parseCryptoBlock(
  blockLines: string[],
  models: string[],
  setting: string,
): LeaderboardRow[] {
  const perModel: Record<string, { overall?: [number, number, number]; ciphers: Record<string, number> }> = {};
  for (const m of models) perModel[m] = { ciphers: {} };

  for (let i = 0; i < blockLines.length; i++) {
    const line = blockLines[i];
    if (/\bOverall\b/.test(line)) {
      const vals = parseTripleNumbers(line, models.length);
      if (!vals) continue;
      for (let k = 0; k < models.length; k++) {
        perModel[models[k]].overall = [vals[k * 3], vals[k * 3 + 1], vals[k * 3 + 2]];
      }
      continue;
    }
    const cm = line.match(/\b(Caesar|Atbash|Morse|Bacon|Rail F\.|Playfair|Vigenere|AES|RSA)(?=\b|[^A-Za-z])/);
    if (!cm) continue;
    const key = CIPHER_MAP[cm[1]];
    // AES values occasionally wrap onto the line immediately following "AES§ 2128"
    let vals = parseTripleNumbers(line, models.length);
    if (!vals && i + 1 < blockLines.length) vals = parseTripleNumbers(blockLines[i + 1], models.length);
    if (!vals) continue;
    for (let k = 0; k < models.length; k++) {
      perModel[models[k]].ciphers[key] = round(vals[k * 3] * 100, 1);
    }
  }

  const rows: LeaderboardRow[] = [];
  for (const rawName of models) {
    const entry = perModel[rawName];
    if (!entry.overall) continue;
    const [em, bleu, nl] = entry.overall;
    const name = cleanCell(rawName);
    rows.push({
      model: MODEL_MAP[name] ?? guardSnapshot(name),
      setting,
      score: round(em * 100, 1),
      metrics: {
        ...entry.ciphers,
        bleu,
        nl,
      },
    });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'llm-cryptanalysis-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.1082/',
  feed: FEED,
  terms: 'Table 5 and Table 6 from the LLM Cryptanalysis Benchmark Findings of EMNLP 2025 paper (2025.findings-emnlp.1082, ACL Anthology, CC BY 4.0).',
  headline: 'Overall Exact Match decryption accuracy (%) across all 9 ciphers under zero-shot (Table 5) and few-shot (Table 6) prompting, scaled from 0 to 1 proportions, with per-cipher EM in parts and BLEU and Normalized Levenshtein Similarity in stats.',
  parts: {
    caesar: 'Caesar',
    atbash: 'Atbash',
    morse: 'Morse Code',
    bacon: 'Bacon',
    railFence: 'Rail Fence',
    playfair: 'Playfair',
    vigenere: 'Vigenere',
    aes: 'AES',
    rsa: 'RSA',
  },
  stats: {
    bleu: { name: 'BLEU Score', unit: 'score', better: 'higher' },
    nl: { name: 'Normalized Levenshtein Similarity', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t5 = sliceBetween(text, /Claude-3\.5\s+GPT-4o\s+GPT-4o-mini/, /Table 5:\s*Overall Zero-shot Performance Comparison/, 5000);
    const t6 = sliceBetween(
      text.slice(text.indexOf('Table 5:')),
      /Claude-3\.5\s+GPT-4o\s+GPT-4o-mini/,
      /Table 6:\s*Overall Few-Shot Performance Comparison/,
      6000,
    );

    const t5Split = t5.indexOf('Gemini');
    const t6Split = t6.indexOf('Gemini');
    if (t5Split < 0 || t6Split < 0) throw new Error('llm-cryptanalysis-benchmark: second model block not found');

    const rows = [
      ...parseCryptoBlock(t5.slice(0, t5Split).split(/\r?\n/), ['Claude-3.5', 'GPT-4o', 'GPT-4o-mini'], 'Zero-shot'),
      ...parseCryptoBlock(t5.slice(t5Split).split(/\r?\n/), ['Gemini', 'Mistral-Large', 'Mistral'], 'Zero-shot'),
      ...parseCryptoBlock(t6.slice(0, t6Split).split(/\r?\n/), ['Claude-3.5', 'GPT-4o', 'GPT-4o-mini'], 'Few-shot'),
      ...parseCryptoBlock(t6.slice(t6Split).split(/\r?\n/), ['Gemini', 'Mistral-Large', 'Mistral', 'GPT-o4-mini (reasoning)'], 'Few-shot'),
    ];
    if (rows.length < 13) throw new Error(`llm-cryptanalysis-benchmark: expected 13 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
