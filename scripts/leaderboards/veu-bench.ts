// VEU-Bench evaluates video LLMs on 19 video editing understanding tasks spanning recognition,
// reasoning, and judgment. Table 2 reports combined Score_all (out of 5) alongside recognition
// score Score_mc (out of 5) and open-ended reasoning/judging score Score_oe (out of 5) across
// 11 existing Vid-LLMs and the authors' Oscars-7B model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://openaccess.thecvf.com/content/CVPR2025/papers/Li_VEU-Bench_Towards_Comprehensive_Understanding_of_Video_Editing_CVPR_2025_paper.pdf';

const models = [
  'Gemini-1.5-Pro',
  'GPT-4o',
  'InternLM-X-7B',
  'InternVL2-8B',
  'LLaVA-OV-7B',
  'LLaVA-Video-7B',
  'Video-CCAM-7B',
  'VideoLLaMA2-7B',
  'VILA-8B',
  'Oryx-7B',
  'Qwen2-VL-7B',
  'Oscars-7B',
] as const;

const board: Leaderboard = {
  benchmark: 'veu-bench',
  static: 'paper',
  url: 'https://labazh.github.io/VEU-Bench.github.io/',
  feed,
  terms: 'CVF provides open access to this conference paper at https://openaccess.thecvf.com/CVPR2025.',
  aliases: {
    'LLaVA-OV-7B': 'llava-onevision-7b',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
  },
  parts: {
    recognition: { name: 'Recognition (Score_mc)', unit: 'score' },
    openEnded: { name: 'Reasoning and Judging (Score_oe)', unit: 'score' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2. The performance of current state-of-the-art Vid-LLMs')[1]?.split('prompts for each model')[0];
    if (!section?.includes('Scoremc') || !section.includes('Scoreall')) {
      throw new Error('Missing VEU-Bench Table 2');
    }
    const parseRow = (label: string): number[] => {
      const line = section.split('\n').find((l) => l.trimStart().startsWith(label));
      if (!line) throw new Error(`Missing row ${label} in VEU-Bench Table 2`);
      const clean = line.replace(/\(\+[0-9.]+\)/g, '');
      const nums = [...clean.matchAll(/\b\d+\.\d+\b/g)].map((m) => Number(m[0]));
      if (nums.length !== models.length) throw new Error(`Expected ${models.length} values in ${label}, got ${nums.length}`);
      return nums;
    };
    const mc = parseRow('Scoremc');
    const oe = parseRow('Scoreoe');
    const all = parseRow('Scoreall');
    const rows: LeaderboardRow[] = models.map((model, i) => ({
      model,
      score: all[i],
      metrics: { recognition: mc[i], openEnded: oe[i] },
    }));
    return checked(rows, 12);
  },
};

export default board;
