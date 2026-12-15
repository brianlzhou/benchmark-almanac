import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.843.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.18909';

export default {
  benchmark: 'akew',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from AKEW (EMNLP 2024, Table 2), licensed under CC BY 4.0.',
  parts: {
    struct_avg: { name: 'Structured Facts Average', group: 'Summary', unit: '%', better: 'higher' },
    cf_struct: { name: 'CounterFact Struct', group: 'CounterFact', unit: '%', better: 'higher' },
    cf_extract: { name: 'CounterFact Extract', group: 'CounterFact', unit: '%', better: 'higher' },
    mquake_struct: { name: 'MQuAKE-CF Struct', group: 'MQuAKE-CF', unit: '%', better: 'higher' },
    mquake_extract: { name: 'MQuAKE-CF Extract', group: 'MQuAKE-CF', unit: '%', better: 'higher' },
    wiki_struct: { name: 'WikiUpdate Struct', group: 'WikiUpdate', unit: '%', better: 'higher' },
    wiki_extract: { name: 'WikiUpdate Extract', group: 'WikiUpdate', unit: '%', better: 'higher' },
  },
  headline:
    'Mean extracted-triplet editing accuracy (%) averaged across CounterFact, MQuAKE-CF, and WikiUpdate in Table 2 of the AKEW paper (EMNLP 2024) on GPT2-XL, GPT-J (6B), and Mistral-7B-v0.1 (released Oct 2023 per Section 4.1). In-context editing settings (IKE single and IKE all) map to the unmodified catalog models, while weight-updating edits (FT, LoRA, ROME, MEMIT) are kept separate as edited variants. Higher is better.',
  aliases: {
    'GPT2-XL': 'gpt-2-1-5b',
    'GPT-J (6B)': 'gpt-j-6b',
    'Mistral-7B-v0.1': 'mistral-7b-v0-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Idx = text.indexOf('Table 2: Editing accuracy of knowledge-editing methods');
    const sec = text.slice(Math.max(0, t2Idx - 3200), t2Idx).replace(/↓\d+%/g, ' ');
    const models = ['GPT2-XL', 'GPT-J (6B)', 'Mistral-7B-v0.1'];
    const editedBaseNames = ['GPT2-XL', 'GPT-J-6B', 'Mistral-7B-v0.1'];
    const entries: { method: string; nums: (number | null)[] }[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:GPT2-XL|GPT-J \(6B\)|Mistral \(7B\))?\s*(FT|LoRA|ROME|MEMIT|IKE \(single\)|IKE \(all\))\s+(.+)$/);
      if (!m) continue;
      const toks = m[2].trim().split(/\s+/);
      const vals = toks
        .filter((t) => /^(?:—|-|\d+\.\d+)$/.test(t))
        .map((t) => (/^[—-]$/.test(t) ? null : Number(t)));
      if (vals.length === 9) entries.push({ method: m[1], nums: vals });
    }

    if (entries.length !== 18) throw new Error(`akew: expected 18 rows, got ${entries.length}`);
    const rows: LeaderboardRow[] = entries.map((e, idx) => {
      const groupIdx = Math.floor(idx / 6);
      const model = models[groupIdx];
      const editedBase = editedBaseNames[groupIdx];
      const [cfS, , cfE, mqS, , mqE, wkS, , wkE] = e.nums;
      if (
        cfS === null ||
        cfE === null ||
        mqS === null ||
        mqE === null ||
        wkS === null ||
        wkE === null
      ) {
        throw new Error(`akew: unexpected null in ${model}/${e.method}`);
      }
      const isInContext = e.method.startsWith('IKE ');
      return {
        model: isInContext ? model : `${editedBase} +${e.method}`,
        ...(isInContext ? { setting: e.method } : {}),
        score: round((cfE + mqE + wkE) / 3, 2),
        metrics: {
          struct_avg: round((cfS + mqS + wkS) / 3, 2),
          cf_struct: cfS,
          cf_extract: cfE,
          mquake_struct: mqS,
          mquake_extract: mqE,
          wiki_struct: wkS,
          wiki_extract: wkE,
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
