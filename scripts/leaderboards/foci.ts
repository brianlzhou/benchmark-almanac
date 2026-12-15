import { parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.154.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.14496';

export default {
  benchmark: 'foci',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FOCI (EMNLP 2024, Table 2), licensed under CC BY 4.0.',
  parts: {
    in_food: { name: 'IN-Food', group: 'ImageNet-21k Subsets', unit: '%', better: 'higher' },
    in_artifact: { name: 'IN-Artifact', group: 'ImageNet-21k Subsets', unit: '%', better: 'higher' },
    in_animal: { name: 'IN-Animal', group: 'ImageNet-21k Subsets', unit: '%', better: 'higher' },
    in_plant: { name: 'IN-Plant', group: 'ImageNet-21k Subsets', unit: '%', better: 'higher' },
    aircraft: { name: 'FGVC-Aircraft', group: 'Established Datasets', unit: '%', better: 'higher' },
    flowers102: { name: 'Flowers102', group: 'Established Datasets', unit: '%', better: 'higher' },
    food101: { name: 'Food101', group: 'Established Datasets', unit: '%', better: 'higher' },
    oxford_pet: { name: 'Oxford-Pet', group: 'Established Datasets', unit: '%', better: 'higher' },
    stanford_cars: { name: 'Stanford-Cars', group: 'Established Datasets', unit: '%', better: 'higher' },
  },
  headline:
    'Average multiple-choice object classification accuracy (%) across all nine FOCI datasets in Table 2 of the EMNLP 2024 paper, with per-dataset accuracies in parts. Higher is better. Exact Hugging Face checkpoints follow Table 4 in Appendix A.',
  aliases: {
    'IDEFICS-9B-Instruct': 'idefics-9b-instruct',
    'Idefics2-8B': 'idefics2-8b',
    'BLIP-2-Flan-T5-XL': 'blip2-flan-t5-xl',
    'InstructBLIP-Flan-T5-XL': 'instructblip-flan-t5-xl',
    'InstructBLIP-Vicuna-7B': 'instructblip-vicuna-7b',
    'InternLM-XComposer2-VL-7B': 'internlm-xcomposer2-vl-7b',
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-v1.6-Mistral-7B': 'llava-v1-6-mistral-7b',
    'Phi-3-vision-128k-instruct': 'phi-3-vision-128k-instruct',
    'Qwen-VL-Chat': 'qwen-vl-chat',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+IN-Food\s+IN-Artifact\s+IN-Animal/i, /Table 2:/i, 3000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });

    const mapModel = (raw: string): string => {
      if (/^Idefics-1$/i.test(raw)) return 'IDEFICS-9B-Instruct';
      if (/^Idefics-2$/i.test(raw)) return 'Idefics2-8B';
      if (/^BLIP-2 Flan-T5-XL$/i.test(raw)) return 'BLIP-2-Flan-T5-XL';
      if (/^InstructBLIP Flan-T5-XL$/i.test(raw)) return 'InstructBLIP-Flan-T5-XL';
      if (/^InstructBLIP Vicuna$/i.test(raw)) return 'InstructBLIP-Vicuna-7B';
      if (/^InternLM XComposer 2$/i.test(raw)) return 'InternLM-XComposer2-VL-7B';
      if (/^LLaVA 1\.5$/i.test(raw)) return 'LLaVA-1.5-7B';
      if (/^LLaVA-Next$/i.test(raw)) return 'LLaVA-v1.6-Mistral-7B';
      if (/^MobileVLM v2$/i.test(raw)) return 'MobileVLM-V2-7B';
      if (/^Pali-Gemma$/i.test(raw)) return 'PaliGemma-3B-mix-224';
      if (/^Phi-3-Vision$/i.test(raw)) return 'Phi-3-vision-128k-instruct';
      if (/^Qwen-VL-Chat$/i.test(raw)) return 'Qwen-VL-Chat';
      return raw;
    };

    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [inFood, inArt, inAnim, inPlant, air, flow, food, pet, cars, avg] = r.nums;
      return {
        model: mapModel(r.label),
        score: avg,
        metrics: {
          in_food: inFood,
          in_artifact: inArt,
          in_animal: inAnim,
          in_plant: inPlant,
          aircraft: air,
          flowers102: flow,
          food101: food,
          oxford_pet: pet,
          stanford_cars: cars,
        },
      };
    });
    if (rows.length !== 12) throw new Error(`foci: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
