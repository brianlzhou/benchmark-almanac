import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-naacl.284.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2311.09721';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  // Section 4.1: Llama-2 uses chat versions; Code-llama and Mistral use instruction-tuned versions.
  if (/^Llama-2-7b$/i.test(s)) return 'Llama-2-7B-Chat';
  if (/^Llama-2-13b$/i.test(s)) return 'Llama-2-13B-Chat';
  if (/^Code-llama-7b$/i.test(s)) return 'CodeLlama-7B-Instruct';
  if (/^Code-llama-13b$/i.test(s)) return 'CodeLlama-13B-Instruct';
  if (/^Code-llama-34b$/i.test(s)) return 'CodeLlama-34B-Instruct';
  if (/^Mistral-7b$/i.test(s)) return guardSnapshot('Mistral-7B-Instruct');
  return guardSnapshot(s);
}

export default {
  benchmark: 'database-agent-qa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from Database-Agent (ACL Anthology 2024.findings-naacl.284, Table 2), licensed under CC BY 4.0.',
  parts: {
    conclusiveMatchRate: { name: 'Conclusive Match Rate', group: 'Sequential', unit: '%', better: 'higher' },
    iterativeInterpretive: { name: 'Iterative Interpretive Match Score', group: 'Iterative', unit: 'score', better: 'higher' },
    iterativeConclusive: { name: 'Iterative Conclusive Match Rate', group: 'Iterative', unit: '%', better: 'higher' },
  },
  stats: {
    genSqlConclusive: { name: 'Generated SQLs (Conclusive)', unit: 'count' },
    genSqlInterpretive: { name: 'Generated SQLs (Interpretive)', unit: 'count' },
    validSqlConclusive: { name: 'Valid SQLs (Conclusive)', unit: 'count', better: 'higher' },
    validSqlInterpretive: { name: 'Valid SQLs (Interpretive)', unit: 'count', better: 'higher' },
  },
  headline:
    'Reference-based Interpretive question Match Score (1 to 5 scale) for the canonical Sequential interaction strategy in Table 2 of the Database-Agent paper (NAACL 2024 Findings), with Conclusive Match Rate (%) and Iterative strategy scores in parts and SQL execution counts in stats. Higher is better.',
  aliases: {
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
    'CodeLlama-34B-Instruct': 'codellama-34b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /LLM\s+Interaction\s+Match Score/i, /Table 2:\s*Reference-based evaluation/i, 4000);
    interface ModeVals {
      mode: 'Sequential' | 'Iterative';
      cMatch: number;
      iMatch: number;
      genC: number;
      genI: number;
      valC: number;
      valI: number;
    }
    const items: ({ type: 'mode'; data: ModeVals } | { type: 'model'; name: string })[] = [];
    for (const rawLine of sec.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      const mm = line.match(
        /^(Sequential|Iterative)\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/,
      );
      if (mm) {
        items.push({
          type: 'mode',
          data: {
            mode: mm[1] as 'Sequential' | 'Iterative',
            cMatch: Number(mm[2]),
            iMatch: Number(mm[3]),
            genC: Number(mm[6]),
            genI: Number(mm[7]),
            valC: Number(mm[8]),
            valI: Number(mm[9]),
          },
        });
        continue;
      }
      if (/^(?:GPT-4|GPT-3\.5-turbo|Llama-2-\d+b|Code-llama-\d+b|Mistral-7b)$/i.test(line)) {
        items.push({ type: 'model', name: line });
      }
    }
    // Each model block in Table 2 appears as: Sequential line, Model name line, Iterative line.
    if (items.length !== 24) throw new Error(`database-agent-qa: expected 24 parsed items (8 models x 3), got ${items.length}`);
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < 24; i += 3) {
      const seqItem = items[i];
      const modItem = items[i + 1];
      const itItem = items[i + 2];
      if (seqItem.type !== 'mode' || seqItem.data.mode !== 'Sequential' || modItem.type !== 'model' || itItem.type !== 'mode' || itItem.data.mode !== 'Iterative') {
        throw new Error(`database-agent-qa: unexpected Table 2 structure at block ${i / 3}`);
      }
      const seq = seqItem.data;
      const it = itItem.data;
      rows.push({
        model: normalizeModel(modItem.name),
        score: seq.iMatch,
        metrics: {
          conclusiveMatchRate: round(seq.cMatch * 100, 1),
          iterativeInterpretive: it.iMatch,
          iterativeConclusive: round(it.cMatch * 100, 1),
          genSqlConclusive: seq.genC,
          genSqlInterpretive: seq.genI,
          validSqlConclusive: seq.valC,
          validSqlInterpretive: seq.valI,
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
