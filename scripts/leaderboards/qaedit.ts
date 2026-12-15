import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.745.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.11177';

export default {
  benchmark: 'qaedit',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from QAEdit (ACL 2025, Table 3), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    wild_rel: { name: 'QAEdit WILD Reliability', group: 'WILD', unit: '%', better: 'higher' },
    wild_gen: { name: 'QAEdit WILD Generalization', group: 'WILD', unit: '%', better: 'higher' },
    syn_rel: { name: 'QAEdit Synthetic Reliability', group: 'Synthetic', unit: '%', better: 'higher' },
    syn_gen: { name: 'QAEdit Synthetic Generalization', group: 'Synthetic', unit: '%', better: 'higher' },
  },
  headline:
    'Mean QAEdit WILD evaluation accuracy (%) averaging Reliability and Generalization across six model-editing methods on Llama-2-7b-chat, Mistral-7B-v0.1, and Llama-3-8b in Table 3 of the QAEdit paper (ACL 2025), converted from 0-to-1 proportions to percentages. Higher is better. Appendix A.5.2 specifies Mistral-7B-v0.1.',
  aliases: {
    'Llama-2-7b-chat': 'llama-2-chat-7b',
    'Mistral-7b': 'mistral-7b-v0-1',
    'Llama-3-8b': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /ZsRE\s+C\s*OUNTER\s*FACT\s+QAEdit/i, /Table 3:/i, 6000);
    const lines = sec.split(/\r?\n/).map((l) => l.slice(0, 132));
    const rows: LeaderboardRow[] = [];

    const methodRe = /^\s*(FT-M|MEND|ROME|MEMIT|GRACE|WISE)\s+(.+)$/;
    const entries: { idx: number; method: string; nums: number[] }[] = [];
    const modelAnchors: { idx: number; name: string }[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const modMatch = line.match(/^\s*(Llama-2-7b-chat|Mistral-7b|Llama-3-8b)\s*$/);
      if (modMatch) {
        modelAnchors.push({ idx: i, name: modMatch[1] });
        continue;
      }
      const mm = line.match(methodRe);
      if (!mm) continue;
      const method = mm[1];
      const nums = (mm[2].match(/\d+\.\d+/g) ?? []).map(Number);
      if (nums.length === 12) {
        entries.push({ idx: i, method, nums });
      } else if (nums.length === 6) {
        // WISE on Llama-2-7b-chat wraps its 6 WILD numbers onto a subsequent indented line
        let wildNums: number[] = [];
        for (let k = i + 1; k <= Math.min(lines.length - 1, i + 3); k++) {
          const cand = (lines[k].match(/\d+\.\d+/g) ?? []).map(Number);
          if (cand.length === 6 && !methodRe.test(lines[k])) {
            wildNums = cand;
            break;
          }
        }
        if (wildNums.length === 6) {
          const merged: number[] = [];
          for (let j = 0; j < 6; j++) merged.push(nums[j], wildNums[j]);
          entries.push({ idx: i, method, nums: merged });
        }
      }
    }

    // Group entries into the 3 blocks: 6 methods for Llama-2-7b-chat, 6 for Mistral-7b, 5 for Llama-3-8b (no MEND)
    const blockModels = ['Llama-2-7b-chat', 'Mistral-7b', 'Llama-3-8b'];
    let blockIdx = 0;
    for (let i = 0; i < entries.length; i++) {
      if (i > 0 && entries[i].method === 'FT-M') blockIdx++;
      const modelName = blockModels[blockIdx] ?? modelAnchors[blockIdx]?.name;
      if (!modelName) continue;
      const [, , , , , , , , synRel, wildRel, synGen, wildGen] = entries[i].nums;
      const sRel = round(synRel * 100, 1);
      const wRel = round(wildRel * 100, 1);
      const sGen = round(synGen * 100, 1);
      const wGen = round(wildGen * 100, 1);
      rows.push({
        model: modelName,
        harness: entries[i].method,
        score: round((wRel + wGen) / 2, 2),
        metrics: {
          wild_rel: wRel,
          wild_gen: wGen,
          syn_rel: sRel,
          syn_gen: sGen,
        },
      });
    }
    if (rows.length < 15) throw new Error(`qaedit: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
