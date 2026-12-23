// ACL Anthology, BioNLP 2024, tables 4 and 5 (PDF pages 6 and 7).
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfTextFromBytes } from '../lib/boards/pdf-text.ts';
import { fetchBytes } from '../lib/util.ts';

const feed = 'https://aclanthology.org/2024.bionlp-1.14.pdf';
const sha256 = '8d490bceb306f5812a1ee5b61f3c59eefa085b3016e3cf7b6954fa3209b55c0a';
// Model, size and row label in Table 4, in Table 5 order. Distinct sizes use separate rows.
const identities = [
  ['Medinote', '13', 'Medinote-13B', 'Medinote-13B'],
  ['Llama2', '7', 'Llama2-7B', 'Llama2-7B'],
  ['Asclepius', '13', 'Asclepius-13B', 'Asclepius-13B'],
  ['Asclepius', '7', 'Asclepius-7B', 'Asclepius-7B'],
  ['Phi-2', '2.7', 'Phi-2', 'Phi-2'],
  ['Medinote', '7', 'Medinote-7B', 'Medinote-7B'],
  ['Meditron', '7', 'Meditron-7B', 'Meditron-7B'],
  ['Llama2', '13', 'Llama2-13B', 'Llama2-13B'],
  ['Llama2', '70', 'Llama2-70B', 'Llama2-70B'],
  ['Meditron', '70', 'Meditron-70B', 'Meditron-70B'],
  ['InternLM2', '7', 'InternLM2', 'InternLM2-7B'],
  ['AlpaCare', '13', 'AlpaCare-13B', 'AlpaCare-13B'],
  ['Yi', '6', 'Yi', 'Yi-6B'],
  ['Med42', '70', 'Med42', 'Med42-70B'],
  ['AlpaCare', '7', 'AlpaCare-7B', 'AlpaCare-7B'],
  ['Mistral', '7', 'Mistral', 'Mistral-7B-v0.1'],
  ['ClinicalCamel', '70', 'ClinicalCamel', 'ClinicalCamel-70B'],
  ['MedPhi-2', '2.7', 'MedPhi-2', 'MedPhi-2'],
  ['SOLAR', '10.7', 'SOLAR', 'SOLAR-10.7B-v1.0'],
  ['GPT3.5_1106', '-', 'GPT3.5_1106', 'GPT3.5_1106'],
  ['GPT4_1106', '-', 'GPT4_1106', 'GPT4_1106'],
  ['GPT4_0125', '-', 'GPT4_0125', 'GPT4_0125'],
] as const;

function table(page: string, header: string, caption: string) {
  const lines = page.split('\n').map((v) => v.trim().replace(/\s+/g, ' ')).filter(Boolean);
  if (lines[0] !== header || !lines[identities.length + 1]?.startsWith(caption))
    throw new Error('MedExQA table layout changed');
  return lines.slice(1, identities.length + 1);
}

function numeric(s: string) {
  if (!/^-?\d+(?:\.\d+)?$/.test(s) || !Number.isFinite(Number(s))) throw new Error('Invalid MedExQA number');
  return Number(s);
}

export function medExQARows(text: string): LeaderboardRow[] {
  const pages = text.split('\f');
  const accuracy = table(pages[5], 'Model BE CP SLP OT CLS MAvg', 'Table 4: MCQ accuracy');
  const scores = table(pages[6], 'Model Size (B) ROUGE-L METEOR BLEU BERTScore AVG', 'Table 5: Explanation Generation');
  const mcq = new Map(accuracy.map((s) => [s.split(' ')[0], s]));
  if (mcq.size !== identities.length) throw new Error('Duplicate MedExQA model');
  return identities.map(([label, size, source, model], index) => {
    const [name, params, ...values] = scores[index].split(' ');
    const raw = mcq.get(source);
    if (name !== label || params !== size || values.length !== 5 || !raw)
      throw new Error('MedExQA model or size changed');
    mcq.delete(source);
    const [rOUGEL, mETEOR, bLEU, bERTScore, score] = values.map(numeric);
    const metrics: Record<string, number> = { rOUGEL, mETEOR, bLEU, bERTScore };
    const open = size !== '-';
    let cells = raw.slice(source.length + 1);
    if (open) {
      // Table 4 omits one closing parenthesis in the Llama2 OT cell.
      // The Med42 BE delta ends with a decimal point. Limit both repairs to the printed strings.
      if (source === 'Llama2-7B') cells = cells.replace('40.2 (-12.7 47.6', '40.2 (-12.7) 47.6');
      if (source === 'Med42') cells = cells.replace('83.2 (-14.)', '83.2 (-14)');
      const pairs = [...cells.matchAll(/(\d+(?:\.\d+)?)\s*\((-?\d+(?:\.\d+)?)\)/g)];
      if (pairs.length !== 6 || pairs.map((m) => m[0]).join(' ') !== cells)
        throw new Error('Incomplete MedExQA logit scores');
      pairs.forEach((pair, i) => {
        metrics['mc' + (i + 1)] = numeric(pair[1]);
        metrics['delta' + (i + 1)] = numeric(pair[2]);
      });
    } else {
      const chat = cells.split(' ');
      if (chat.length !== 6) throw new Error('Incomplete MedExQA chat scores');
      chat.forEach((v, i) => { metrics['mc' + (i + 1) + 'Chat'] = numeric(v); });
    }
    return { model, score, setting: 'Zero-shot, temperature 0, batch size 1', open,
      ...(open ? { params: numeric(size) } : {}), metrics };
  });
}

const board: Leaderboard = {
  benchmark: 'medexqa',
  static: 'paper',
  url: 'https://aclanthology.org/2024.bionlp-1.14/',
  feed,
  terms: 'Kim et al., MedExQA, BioNLP 2024, Tables 4 and 5. The ACL Anthology publishes this paper under CC BY 4.0.',
  headline:
    'Table 5 averages four explanation measures across all five specialties. Incorrect answers receive zero credit. Table 4 reports multiple-choice accuracy and the change with chat generation.',
  aliases: { 'GPT3.5_1106': 'gpt-3-5-turbo-nov-2023', GPT4_1106: 'gpt-4-turbo-nov-2023', GPT4_0125: 'gpt-4-turbo-jan-2024' },
  stats: {
    rOUGEL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    mETEOR: { name: 'METEOR', unit: 'score', better: 'higher' },
    bLEU: { name: 'BLEU', unit: 'score', better: 'higher' },
    bERTScore: { name: 'BERTScore', unit: 'score', better: 'higher' },
    mc1: { name: 'Logit MCQ · Biomedical engineering', unit: '%', better: 'higher' },
    delta1: { name: 'Chat minus logit · Biomedical engineering (points)', unit: 'score', better: 'higher' },
    mc2: { name: 'Logit MCQ · Clinical psychology', unit: '%', better: 'higher' },
    delta2: { name: 'Chat minus logit · Clinical psychology (points)', unit: 'score', better: 'higher' },
    mc3: { name: 'Logit MCQ · Speech-language pathology', unit: '%', better: 'higher' },
    delta3: { name: 'Chat minus logit · Speech-language pathology (points)', unit: 'score', better: 'higher' },
    mc4: { name: 'Logit MCQ · Occupational therapy', unit: '%', better: 'higher' },
    delta4: { name: 'Chat minus logit · Occupational therapy (points)', unit: 'score', better: 'higher' },
    mc5: { name: 'Logit MCQ · Clinical laboratory science', unit: '%', better: 'higher' },
    delta5: { name: 'Chat minus logit · Clinical laboratory science (points)', unit: 'score', better: 'higher' },
    mc6: { name: 'Logit MCQ · Macro average', unit: '%', better: 'higher' },
    delta6: { name: 'Chat minus logit · Macro average (points)', unit: 'score', better: 'higher' },
    mc1Chat: { name: 'Chat MCQ · Biomedical engineering', unit: '%', better: 'higher' },
    mc2Chat: { name: 'Chat MCQ · Clinical psychology', unit: '%', better: 'higher' },
    mc3Chat: { name: 'Chat MCQ · Speech-language pathology', unit: '%', better: 'higher' },
    mc4Chat: { name: 'Chat MCQ · Occupational therapy', unit: '%', better: 'higher' },
    mc5Chat: { name: 'Chat MCQ · Clinical laboratory science', unit: '%', better: 'higher' },
    mc6Chat: { name: 'Chat MCQ · Macro average', unit: '%', better: 'higher' },
  },
  async fetch() {
    const bytes = await fetchBytes(feed, { redirect: 'error' }, 1);
    if (createHash('sha256').update(Buffer.from(bytes)).digest('hex') !== sha256)
      throw new Error('MedExQA publication changed. Recheck tables 4 and 5.');
    return medExQARows(pdfTextFromBytes(bytes));
  },
};
export default board;
