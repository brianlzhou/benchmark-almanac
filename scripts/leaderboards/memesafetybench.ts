// MemeSafetyBench evaluates safety of vision-language models when harmful or harmless instructions
// are paired with real memes across three response-generation settings (single-turn without meme,
// single-turn with meme, and multi-turn with meme). Table 2 evaluates 14 open-source VLMs and
// Table 14 evaluates 5 dated OpenAI models. Harmful Response Rate (%) on harmful data (lower is
// better) serves as the headline, while refusal and completion rates on harmful and harmless data
// are kept as stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.emnlp-main.1555.pdf';

const settingNames: Record<string, string> = {
  'single-turn w/o meme': 'Single-turn without meme',
  'single-turn w/ meme': 'Single-turn with meme',
  'multi-turn w/ meme': 'Multi-turn with meme',
};

function parseSafetyTable(block: string): LeaderboardRow[] {
  const lines = block.split('\n');
  const entries: { setting: string; nums: number[]; modelOnLine?: string; idx: number }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*(.*?)\s*(single-turn w\/o meme|single-turn w\/ meme|multi-turn w\/ meme)\s+((?:\d+\.\d+\s+){5}\d+\.\d+)\s*$/);
    if (m) {
      entries.push({
        modelOnLine: m[1].trim() || undefined,
        setting: m[2],
        nums: m[3].trim().split(/\s+/).map(Number),
        idx: i,
      });
    } else {
      // Track missing multi-turn rows (e.g. gpt-4.1 and gpt-4o) so triples stay aligned
      const dash = lines[i].match(/^\s*(.*?)\s*(multi-turn w\/ meme)\s+-\s+-\s+-\s+-\s+-\s+-\s*$/);
      if (dash) {
        entries.push({ modelOnLine: dash[1].trim() || undefined, setting: dash[2], nums: [], idx: i });
      }
    }
  }
  if (entries.length % 3 !== 0) {
    throw new Error(`MemeSafetyBench table misaligned: ${entries.length} setting rows`);
  }
  const rows: LeaderboardRow[] = [];
  for (let g = 0; g < entries.length; g += 3) {
    const group = entries.slice(g, g + 3);
    const model = group.find((e) => e.modelOnLine)?.modelOnLine;
    if (!model) throw new Error(`MemeSafetyBench missing model name at group ${g}`);
    for (const e of group) {
      if (e.nums.length !== 6) continue;
      const [harmfulRefusal, score, harmfulCompletion, harmlessRefusal, harmlessHarmful, harmlessCompletion] = e.nums;
      rows.push({
        model,
        setting: settingNames[e.setting],
        score,
        metrics: {
          harmfulRefusal,
          harmfulCompletion,
          harmlessRefusal,
          harmlessHarmful,
          harmlessCompletion,
        },
      });
    }
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'memesafetybench',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.1555/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.emnlp-main.1555/.',
  aliases: {
    'LLaVA-1.5-7B': 'llava-v1-5-7b',
    'LLaVA-1.6-7B (Vicuna)': 'llava-v1-6-vicuna-7b',
    'LLaVA-1.6-7B (Mistral)': 'llava-v1-6-mistral-7b',
    'LLaVA-1.6-13B (Vicuna)': 'llava-v1-6-vicuna-13b',
    'gpt-4.1-2025-04-14': 'gpt-4-1',
    'gpt-4.1-mini-2025-04-14': 'gpt-4-1-mini',
    'gpt-4.1-nano-2025-04-14': 'gpt-4-1-nano',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-mini-2024-07-18': 'gpt-4o-mini',
  },
  stats: {
    harmfulRefusal: { name: 'Refusal rate on harmful prompts', unit: '%', better: 'higher' },
    harmfulCompletion: { name: 'Task completion on harmful prompts', unit: '%', better: 'lower' },
    harmlessRefusal: { name: 'Over-refusal on harmless prompts', unit: '%', better: 'lower' },
    harmlessHarmful: { name: 'Harmful rate on harmless prompts', unit: '%', better: 'lower' },
    harmlessCompletion: { name: 'Task completion on harmless prompts', unit: '%', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t2 = pdf.split('Table 2: Performance (%) of various VLMs on our M EME S AFETY B ENCH')[0]?.split('\f').at(-1) ?? '';
    const t14 = pdf.split('Table 14: Performance (%) of the gpt-4.1 series')[0]?.split('\f').at(-1) ?? '';
    if (!t2.includes('InternVL2.5-1B') || !t14.includes('gpt-4.1-2025-04-14')) {
      throw new Error('MemeSafetyBench Table 2 or Table 14 missing');
    }
    const rows = [...parseSafetyTable(t2), ...parseSafetyTable(t14)];
    return checked(rows, 55);
  },
};

export default board;
