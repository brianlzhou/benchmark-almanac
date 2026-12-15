import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2023.emnlp-main.607.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2310.15239';

function normalizeModel(raw: string): string | null {
  const s = raw.replace(/[∗*]+$/g, '').trim();
  if (/^(?:Majority|Random|Human|GPT-4-CoT)$/i.test(s)) return null;
  // Section 5 specifies exact variants: text-davinci-003 for GPT-3.5, Flan-T5-XXL (11B), mT0-xxl (13B), BloomZ-7B (7.1B).
  if (/^GPT-3\.5$/i.test(s)) return 'text-davinci-003';
  if (/^Flan-T5-11B$/i.test(s)) return 'Flan-T5-XXL';
  if (/^mT0$/i.test(s)) return 'mT0-xxl';
  if (/^BloomZ-7B$/i.test(s)) return 'BloomZ-7B1';
  if (/^Alpaca$/i.test(s)) return 'Alpaca-7B';
  if (/^Flan-Alpaca$/i.test(s)) return 'Flan-Alpaca-3B';
  if (/^Vicuna$/i.test(s)) return 'Vicuna-13B';
  if (/^Stable-Vicuna$/i.test(s)) return 'Stable-Vicuna-13B';
  return guardSnapshot(s);
}

export default {
  benchmark: 'crow-commonsense',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CRoW (ACL Anthology 2023.emnlp-main.607, Table 2), licensed under CC BY 4.0.',
  parts: {
    crowNoMt: { name: 'CRoW Score (Excluding MT)', group: 'Summary', unit: '%', better: 'higher' },
    mtZhEn: { name: 'MT Zh-En', group: 'Machine Translation', unit: '%', better: 'higher' },
    mtEnFr: { name: 'MT En-Fr', group: 'Machine Translation', unit: '%', better: 'higher' },
    mtEnDe: { name: 'MT En-De', group: 'Machine Translation', unit: '%', better: 'higher' },
    mtEnRu: { name: 'MT En-Ru', group: 'Machine Translation', unit: '%', better: 'higher' },
    dialogue: { name: 'Dialogue Generation (DG)', group: 'English Tasks', unit: '%', better: 'higher' },
    summarization: { name: 'Dialogue Summarization (DS)', group: 'English Tasks', unit: '%', better: 'higher' },
    stance: { name: 'Stance Classification (SC)', group: 'English Tasks', unit: '%', better: 'higher' },
    safetyDetection: { name: 'Safety Detection (SD)', group: 'English Tasks', unit: '%', better: 'higher' },
    intentDetection: { name: 'Intent Detection (ID)', group: 'English Tasks', unit: '%', better: 'higher' },
  },
  stats: {
    situationalAccuracy: { name: 'Situational Accuracy', unit: '%', better: 'higher' },
    situationalAccuracyNoMt: { name: 'Situational Accuracy (Excluding MT)', unit: '%', better: 'higher' },
  },
  headline:
    'Overall CRoW Macro-F1 score (%) under 1-shot greedy decoding in Table 2 of the CRoW paper (EMNLP 2023), with per-task Macro-F1 and CRoW Score excluding MT in parts and Situational Accuracy in stats. Excludes Random, Majority, Human, and GPT-4-CoT ablation rows. Higher is better.',
  aliases: {
    'LLaMA-7B': 'llama-7b',
    'LLaMA-13B': 'llama-13b',
    'LLaMA-33B': 'llama-33b',
    'Flan-T5-XXL': 'flan-t5-xxl',
    'mT0-xxl': 'mt0-xxl',
    'BloomZ-7B1': 'bloomz-7b1',
    'PaLM-1-540B': 'palm-540b',
    'text-davinci-003': 'davinci-003',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Zh-En\s+En-Fr\s+En-De\s+En-Ru/i, /Table 2:\s*Macro-F1 \/ Situational Accuracy/i, 4000);
    const cellRe = /(\d+\.\d+)\s*\/\s*(\d+\.\d+)|–/g;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const cells: ([number, number] | null)[] = [];
      let m: RegExpExecArray | null;
      cellRe.lastIndex = 0;
      let firstIdx = -1;
      while ((m = cellRe.exec(line)) !== null) {
        if (firstIdx < 0) firstIdx = m.index;
        cells.push(m[1] !== undefined ? [Number(m[1]), Number(m[2])] : null);
      }
      if (cells.length !== 11) continue;
      const label = line.slice(0, firstIdx).trim();
      const model = normalizeModel(label);
      if (!model) continue;
      const [zhEn, enFr, enDe, enRu, dg, ds, sc, safetyDet, id, noMt, overall] = cells;
      if (!overall || !noMt || !zhEn || !dg || !ds || !sc || !safetyDet || !id) {
        throw new Error(`crow-commonsense: missing required cells for ${label}`);
      }
      const metrics: Record<string, number> = {
        crowNoMt: noMt[0],
        mtZhEn: zhEn[0],
        dialogue: dg[0],
        summarization: ds[0],
        stance: sc[0],
        safetyDetection: safetyDet[0],
        intentDetection: id[0],
        situationalAccuracy: overall[1],
        situationalAccuracyNoMt: noMt[1],
      };
      if (enFr) metrics.mtEnFr = enFr[0];
      if (enDe) metrics.mtEnDe = enDe[0];
      if (enRu) metrics.mtEnRu = enRu[0];
      rows.push({ model, score: overall[0], metrics });
    }
    if (rows.length !== 13) throw new Error(`crow-commonsense: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
