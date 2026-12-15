import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-emnlp.771.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.12277';

export default {
  benchmark: 'myriadlama',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MyriadLAMA (EMNLP 2024 Findings, Table 18), licensed under CC BY 4.0.',
  parts: {
    zero_shot_acc: { name: 'Zero-Shot Acc@1', group: 'Prompting Setting', unit: '%', better: 'higher' },
    consistency: {
      name: 'Cross-Prompt Consistency',
      group: 'Robustness',
      unit: '%',
      better: 'higher',
      note: 'Share of factual triples consistently predicted across paraphrased templates in the 4-template setting.',
    },
    fluctuation_range: {
      name: 'Fluctuation Range',
      group: 'Robustness',
      unit: '%',
      better: 'lower',
      note: 'Accuracy range across sampled templates in the 4-template setting.',
    },
  },
  stats: {
    overconfidence: {
      name: 'Overconfidence (Ovconf)',
      unit: 'score',
      note: 'Signed confidence minus accuracy gap in the 4-template setting (closer to zero is better calibrated).',
    },
    one_word_ratio: {
      name: 'One-Word Generation Ratio',
      unit: '%',
      better: 'higher',
      note: 'Share of responses adhering to the single-word answer instruction in the 4-template setting.',
    },
  },
  headline:
    'BELIEF-ICL 4-template Acc@1 (%) across all 12 evaluated LLMs on the manually rewritten MyriadLAMA template benchmark in Table 18 of the EMNLP 2024 Findings paper (converted from 0-to-1 proportions to percentages), with zero-shot Acc@1, cross-prompt consistency, and fluctuation range in parts. Higher is better. Exact Hugging Face checkpoints follow Appendix F.1 and Table 16, keeping pretrained Llama 3 base models separate from Instruct.',
  aliases: {
    'Phi-3-mini-4k-instruct': 'phi-3-mini-3-8b',
    'Phi-3-small-8k-instruct': 'phi-3-small-7-4b',
    'Phi-3-medium-4k-instruct': 'phi-3-medium-14b',
    'Llama-2-7B': 'llama-2-7b',
    'Llama-2-7B-Chat': 'llama-2-chat-7b',
    'Llama-2-13B': 'llama-2-13b',
    'Llama-2-13B-Chat': 'llama-2-chat-13b',
    'Llama-2-70B': 'llama-2-70b',
    'Llama-2-70B-Chat': 'llama-2-chat-70b',
    'Llama-3-8B-Instruct': 'llama-3-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /PLMs\s+Acc@1[↑]?\s+Consist/i, /Table 18:/i, 6000);

    const mapModel = (raw: string): string => {
      const s = raw.replace(/\s*\([^)]*\)/g, '').trim();
      if (/^Phi3-mini$/i.test(s)) return 'Phi-3-mini-4k-instruct';
      if (/^Phi3-small$/i.test(s)) return 'Phi-3-small-8k-instruct';
      if (/^Phi3-medium$/i.test(s)) return 'Phi-3-medium-4k-instruct';
      if (/^Llama2-7B$/i.test(s)) return 'Llama-2-7B';
      if (/^Llama2-7B-IT$/i.test(s)) return 'Llama-2-7B-Chat';
      if (/^Llama2-13B$/i.test(s)) return 'Llama-2-13B';
      if (/^Llama2-13B-IT$/i.test(s)) return 'Llama-2-13B-Chat';
      if (/^Llama2-70B$/i.test(s)) return 'Llama-2-70B';
      if (/^Llama2-70B-IT$/i.test(s)) return 'Llama-2-70B-Chat';
      if (/^Llama3-8B$/i.test(s)) return 'Llama-3-8B-Base';
      if (/^Llama3-8B-IT$/i.test(s)) return 'Llama-3-8B-Instruct';
      if (/^Llama3-70B$/i.test(s)) return 'Llama-3-70B-Base';
      return s;
    };

    const rowRe =
      /^\s*(?:zero-shot|4-template)?\s*((?:Phi3|Llama[23])[\w.\s()-]+?)\s+(-?\.\d+|-?\d+\.\d+)\s+(\.\d+|\d+\.\d+)\s+(\.\d+|\d+\.\d+)\s+(\.\d+|\d+\.\d+)\s+(-?\.\d+|-?\d+\.\d+)\s+(\.\d+|\d+\.\d+)\s+\d+(?:\.\d+)?h\s*$/i;

    const allParsed: { model: string; vals: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      allParsed.push({
        model: mapModel(m[1]),
        vals: [Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]), Number(m[7])],
      });
    }
    if (allParsed.length !== 24) {
      throw new Error(`myriadlama: expected 24 rows (12 zero-shot + 12 4-template), got ${allParsed.length}`);
    }

    const zsMap = new Map<string, number>();
    for (let i = 0; i < 12; i++) {
      zsMap.set(allParsed[i].model, round(allParsed[i].vals[0] * 100, 2));
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 12; i < 24; i++) {
      const { model, vals } = allParsed[i];
      const [acc1, range, _stdev, consist, ovconf, oneWord] = vals;
      const zsAcc = zsMap.get(model);
      if (zsAcc === undefined) throw new Error(`myriadlama: missing zero-shot row for ${model}`);
      rows.push({
        model,
        score: round(acc1 * 100, 2),
        metrics: {
          zero_shot_acc: zsAcc,
          consistency: round(consist * 100, 2),
          fluctuation_range: round(range * 100, 2),
          overconfidence: round(ovconf, 4),
          one_word_ratio: round(oneWord * 100, 2),
        },
      });
    }
    return rows;
  },
} satisfies Leaderboard;
