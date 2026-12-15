import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.naacl-long.143.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2311.07463';

const CORE_MODELS = [
  'Llama 2 7B',
  'Llama 2 13B',
  'Llama 2 70B',
  'Mistral 7B',
  'Mistral 7B Instruct',
  'PaLM 2',
  'gemini-pro',
  'Gemma 2B Instruct',
  'Gemma 7B Instruct',
  'gpt-3.5-turbo',
  'text-davinci-003',
  'gpt-4-32k',
] as const;

function mapModel(raw: string): string {
  switch (raw) {
    case 'Llama 2 7B':
      return 'Llama-2-7b-chat';
    case 'Llama 2 13B':
      return 'Llama-2-13b-chat';
    case 'Llama 2 70B':
      return 'Llama-2-70b-chat';
    case 'Mistral 7B':
      return 'Mistral 7B v0.1';
    case 'Mistral 7B Instruct':
      return 'Mistral-7B-Instruct-v0.1';
    case 'PaLM 2':
      return 'PaLM 2 (variant unspecified)';
    case 'gemini-pro':
      return 'Gemini 1.0 Pro';
    case 'Gemma 2B Instruct':
      return 'Gemma-2B-IT';
    case 'Gemma 7B Instruct':
      return 'Gemma-7B-IT';
    case 'gpt-3.5-turbo':
      return guardSnapshot('GPT-3.5-Turbo');
    case 'text-davinci-003':
      return 'davinci-003';
    case 'gpt-4-32k':
      return 'GPT-4-32k (snapshot unspecified)';
    default:
      return guardSnapshot(raw);
  }
}

function parseSimpleAvgTable(sec: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 ._\-\/\(\)]+?)\s{2,}([\d.\- ]+?)\s+(\d+(?:\.\d+)?)\s*$/);
    if (!m) continue;
    const label = m[1].trim();
    const v = Number(m[3]);
    if (Number.isFinite(v)) out.set(label, v);
  }
  return out;
}

function parseF1EmAvgTable(sec: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 ._\-\/\(\)]+?)\s{2,}.*\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/);
    if (!m) continue;
    const label = m[1].trim();
    const f1 = Number(m[2]);
    if (Number.isFinite(f1)) out.set(label, f1);
  }
  return out;
}

export default {
  benchmark: 'megaverse',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MEGAVERSE (NAACL 2024, Tables 2, 4, 5, 6, 7, 8, 17, and 25), licensed under CC BY 4.0.',
  parts: {
    xnli: { name: 'XNLI (Accuracy)', group: 'Core Text Suite', unit: '%', better: 'higher' },
    pawsx: { name: 'PAWS-X (Accuracy)', group: 'Core Text Suite', unit: '%', better: 'higher' },
    xcopa: { name: 'XCOPA (Accuracy)', group: 'Core Text Suite', unit: '%', better: 'higher' },
    xquad: { name: 'XQuAD (F1)', group: 'Core Text Suite', unit: '%', better: 'higher' },
    tydiqa: { name: 'TyDiQA (F1)', group: 'Core Text Suite', unit: '%', better: 'higher' },
    mlqa: { name: 'MLQA (F1)', group: 'Core Text Suite', unit: '%', better: 'higher' },
    belebele: { name: 'Belebele (Accuracy)', group: 'Extended Suite', unit: '%', better: 'higher' },
    xrisawoz: { name: 'X-RiSAWOZ (Dialogue Action Acc)', group: 'Extended Suite', unit: '%', better: 'higher' },
  },
  headline:
    'Mean score (%) across the six core multilingual text datasets evaluated on all 12 prompt-based LLMs in the MEGAVERSE paper (NAACL 2024): XNLI (Table 2), PAWS-X (Table 4), XCOPA (Table 5), XQuAD F1 (Table 6), TyDiQA F1 (Table 7), and MLQA F1 (Table 8), with Belebele (Table 17) and X-RiSAWOZ (Table 25) included in parts where evaluated. Higher is better.',
  aliases: {
    'Llama-2-7b-chat': 'llama-2-chat-7b',
    'Llama-2-13b-chat': 'llama-2-chat-13b',
    'Llama-2-70b-chat': 'llama-2-chat-70b',
    'Mistral 7B v0.1': 'mistral-7b-v0-1',
    'Mistral-7B-Instruct-v0.1': 'mistral-7b-instruct-v0-1',
    'Gemini 1.0 Pro': 'gemini-1-0-pro',
    'davinci-003': 'davinci-003',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const appendix = text.slice(text.indexOf('Table 2: Comparing performance of different models on all languages in XNLI') - 4000);

    const t2 = parseSimpleAvgTable(
      sliceBetween(appendix, /Model\s+en\s+ar\s+bg/i, /Table 2:\s*Comparing performance of different models on all languages in XNLI/i, 5000),
    );
    const t4 = parseSimpleAvgTable(
      sliceBetween(appendix, /Model\s+en\s+de\s+es\s+fr\s+ja\s+ko\s+zh\s+avg/i, /Table 4:\s*Comparing performance of different models on all languages in PAWS-X/i, 4000),
    );
    const t5 = parseSimpleAvgTable(
      sliceBetween(appendix, /Model\s+en\s+et\s+ht\s+id\s+it\s+qu\s+sw\s+ta\s+th\s+tr\s+avg/i, /Table 5:\s*Comparing performance of different models on all languages in XCOPA/i, 4000),
    );
    const t6 = parseF1EmAvgTable(
      sliceBetween(appendix, /Model\s+en\s+ar\s+de\s+el\s+es\s+hi\s+ru\s+th/i, /Table 6:\s*Comparing performance of different models on all languages in XQUAD/i, 5000),
    );
    const t7 = parseF1EmAvgTable(
      sliceBetween(appendix, /Model\s+en\s+ar\s+bn\s+fi\s+id\s+ko\s+ru/i, /Table 7:\s*Comparing performance of different models on all languages in TyDiQA/i, 5000),
    );
    const t8 = parseF1EmAvgTable(
      sliceBetween(appendix, /Model\s+en\s+ar\s+de\s+es\s+hi\s+vi\s+zh\s+avg/i, /Table 8:\s*Comparing performance of different models on all languages in MLQA/i, 5000),
    );
    const t17 = parseSimpleAvgTable(
      sliceBetween(appendix, /ko\s+nl\s+no\s+pl\s+pt\s+ru\s+sv\s+th\s+tr\s+zh-Hans\s+zh-Hant\s+avg/i, /Table 17:\s*Comparing performance of different models on all languages in BeleBele/i, 3000),
    );
    const t25 = parseSimpleAvgTable(
      sliceBetween(appendix, /en\s+en-hi\s+fr\s+hi\s+ko\s+zh\s+avg/i, /Table 25:\s*Comparing performance of different models on all languages in X-RiSAWOZ/i, 3000),
    );

    const rows: LeaderboardRow[] = [];
    for (const raw of CORE_MODELS) {
      const xnli = t2.get(raw);
      const pawsx = t4.get(raw);
      const xcopa = t5.get(raw);
      const xquad = t6.get(raw);
      const tydiqa = t7.get(raw);
      const mlqa = t8.get(raw);
      if (
        xnli === undefined ||
        pawsx === undefined ||
        xcopa === undefined ||
        xquad === undefined ||
        tydiqa === undefined ||
        mlqa === undefined
      ) {
        throw new Error(`megaverse: missing core dataset score for "${raw}"`);
      }
      const metrics: Record<string, number> = { xnli, pawsx, xcopa, xquad, tydiqa, mlqa };
      const bel = t17.get(raw) ?? (raw === 'gpt-4-32k' ? t17.get('gpt-4') : undefined);
      if (bel !== undefined) metrics.belebele = bel;
      const xris = t25.get(raw);
      if (xris !== undefined) metrics.xrisawoz = xris;

      rows.push({
        model: mapModel(raw),
        score: round((xnli + pawsx + xcopa + xquad + tydiqa + mlqa) / 6, 2),
        metrics,
      });
    }

    if (rows.length !== 12) throw new Error(`megaverse: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
