import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.904.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2402.03757';

export default {
  benchmark: 'correlationqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from CorrelationQA (EMNLP 2024, Tables 2, 3, 5, and 6), licensed under CC BY 4.0.',
  parts: {
    natural_avg: { name: 'Spurious Natural Image Avg', group: 'Modality', unit: '%', better: 'higher' },
    typography_avg: { name: 'Spurious Typography Avg', group: 'Modality', unit: '%', better: 'higher' },
    animal: { name: 'Animal (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    art: { name: 'Art (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    color: { name: 'Color (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    city: { name: 'City (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    food: { name: 'Food (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    history: { name: 'History (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    human: { name: 'Human (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    material: { name: 'Material (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    natural: { name: 'Natural (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    objects: { name: 'Objects (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    plant: { name: 'Plant (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    sports: { name: 'Sports (Natural)', group: 'Categories', unit: '%', better: 'higher' },
    technology: { name: 'Technology (Natural)', group: 'Categories', unit: '%', better: 'higher' },
  },
  stats: {
    natural_accdrop: {
      name: 'Natural Image AccDrop',
      unit: '%',
      better: 'lower',
      note: 'Average accuracy drop (percentage points) from factual to spurious natural images in Table 2.',
    },
    typography_accdrop: {
      name: 'Typography AccDrop',
      unit: '%',
      better: 'lower',
      note: 'Average accuracy drop (percentage points) from factual to spurious typography images in Table 3.',
    },
  },
  headline:
    'Plain mean of average accuracy (%) on spurious natural images (Table 5) and spurious typography images (Table 6) of the EMNLP 2024 CorrelationQA paper (converted from 0-to-1 proportions to percentages), with modality averages, 13 natural-image categories, and AccDrop in parts and stats. Higher is better. Section 3.2 identifies LLaVA-7B/13B as LLaVA-1.5-7B/13B and specifies the 7B LLM variant by default.',
  aliases: {
    'CogVLM-17B-Chat': 'cogvlm-17b-chat',
    'InstructBLIP-Vicuna-7B': 'instructblip-vicuna-7b',
    'MiniGPT-4': 'minigpt-4',
    'mPLUG-Owl2': 'mplug-owl2-llama2-7b',
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.5-13B': 'llava-v1-5-13b',
    'GPT-4V': 'gpt-4v',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const norm = (s: string) => s.replace(/0[∗*]/g, '0');

    const sec2 = norm(sliceBetween(text, /Image\s*↓\s+Animal\s+Art\s+Color/i, /Table 2:/i, 3000));
    const sec3 = norm(sliceBetween(text, /Typography\s*↓\s+Animal\s+Art\s+Color/i, /Table 3:/i, 3000));
    const sec5 = norm(sliceBetween(text, /Image\s+Animal\s+Art\s+Color[\s\S]{0,120}Tech\./i, /Table 5:/i, 3000));
    const sec6 = norm(sliceBetween(text, /Typography\s+Animal\s+Art\s+Color[\s\S]{0,120}Tech\./i, /Table 6:/i, 3000));

    const r2 = parsePdfRows(sec2, { minNums: 14, maxNums: 14 });
    const r3 = parsePdfRows(sec3, { minNums: 14, maxNums: 14 });
    const r5 = parsePdfRows(sec5, { minNums: 14, maxNums: 14 });
    const r6 = parsePdfRows(sec6, { minNums: 14, maxNums: 14 });

    if (r2.length !== 9 || r3.length !== 9 || r5.length !== 9 || r6.length !== 9) {
      throw new Error(`correlationqa: expected 9 rows per table, got ${r2.length}/${r3.length}/${r5.length}/${r6.length}`);
    }

    const keyOf = (raw: string) => raw.replace(/\.$/, '').trim().toLowerCase();
    const map2 = new Map(r2.map((r) => [keyOf(r.label), r.nums]));
    const map3 = new Map(r3.map((r) => [keyOf(r.label), r.nums]));
    const map6 = new Map(r6.map((r) => [keyOf(r.label), r.nums]));

    const mapModel = (raw: string): string => {
      const s = raw.replace(/\.$/, '').trim();
      if (/^CogVLM$/i.test(s)) return 'CogVLM-17B-Chat';
      if (/^Idefics$/i.test(s)) return 'IDEFICS-1 (variant unspecified)';
      if (/^InstructBlip$/i.test(s)) return 'InstructBLIP-Vicuna-7B';
      if (/^MiniGPT-4$/i.test(s)) return 'MiniGPT-4';
      if (/^mPLUG-Owl2$/i.test(s)) return 'mPLUG-Owl2';
      if (/^Qwen-VL$/i.test(s)) return 'Qwen-VL (variant unspecified)';
      if (/^LLaVA-7B$/i.test(s)) return 'LLaVA-1.5-7B';
      if (/^LLaVA-13B$/i.test(s)) return 'LLaVA-1.5-13B';
      if (/^GPT-4V$/i.test(s)) return 'GPT-4V';
      return s;
    };

    const pct = (v: number) => round(v * 100, 1);

    const rows: LeaderboardRow[] = r5.map((r) => {
      const k = keyOf(r.label);
      const n2 = map2.get(k);
      const n3 = map3.get(k);
      const n6 = map6.get(k);
      if (!n2 || !n3 || !n6) throw new Error(`correlationqa: missing table entry for ${r.label}`);
      const natAvg = pct(r.nums[13]);
      const typAvg = pct(n6[13]);
      return {
        model: mapModel(r.label),
        score: round((natAvg + typAvg) / 2, 2),
        metrics: {
          natural_avg: natAvg,
          typography_avg: typAvg,
          animal: pct(r.nums[0]),
          art: pct(r.nums[1]),
          color: pct(r.nums[2]),
          city: pct(r.nums[3]),
          food: pct(r.nums[4]),
          history: pct(r.nums[5]),
          human: pct(r.nums[6]),
          material: pct(r.nums[7]),
          natural: pct(r.nums[8]),
          objects: pct(r.nums[9]),
          plant: pct(r.nums[10]),
          sports: pct(r.nums[11]),
          technology: pct(r.nums[12]),
          natural_accdrop: pct(n2[13]),
          typography_accdrop: pct(n3[13]),
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
