// GenEval 2 (Meta FAIR, UW, UCLA, and Ai2) results from Tables 2, 6, and 7 of arXiv:2512.16853.
// Headline is Soft-TIFA_AM (VQA atom-level accuracy, %) without prompt rewriting from Table 6,
// alongside Soft-TIFA_GM (VQA prompt-level accuracy) and human atom-level and prompt-level scores
// in stats, plus the five compositional skill accuracies from Table 7 in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2512.16853';
const HTML = 'https://arxiv.org/html/2512.16853';

const FULL_NAME: Record<string, string> = {
  'SD 2.1': 'Stable Diffusion 2.1',
  'SD2.1': 'Stable Diffusion 2.1',
  'SDXL': 'SDXL',
  'SD3': 'Stable Diffusion 3 Medium',
  'SD3.5-large': 'Stable Diffusion 3.5 Large',
  'Flux': 'FLUX.1-dev',
  'Bagel+CoT': 'BAGEL-7B-MoT',
  'Qwen': 'Qwen-Image',
  'Gemini': 'Gemini 2.5 Flash Image',
};

const board: Leaderboard = {
  benchmark: 'geneval-2',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Tables 6 and 7)`,
  terms: PAPER_TERMS,
  parts: {
    object: { name: 'Object', group: 'Skill' },
    attribute: { name: 'Attribute', group: 'Skill' },
    count: { name: 'Count', group: 'Skill' },
    position: { name: 'Position', group: 'Skill' },
    verb: { name: 'Verb', group: 'Skill' },
  },
  stats: {
    softTifaGm: { name: 'Soft-TIFA prompt-level accuracy', unit: '%', better: 'higher' },
    humanAtom: { name: 'Human atom-level accuracy', unit: '%', better: 'higher' },
    humanPrompt: { name: 'Human prompt-level accuracy', unit: '%', better: 'higher' },
  },
  aliases: {},
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const tSoft = tables.find(
      (g) => g[0]?.[0] === 'Model' && g[1]?.[2]?.includes('TIFA') && g[1]?.[4]?.includes('TIFA'),
    );
    const tSkill = tables.find(
      (g) => g[1]?.[0] === 'Model' && g[1]?.[1] === 'Object' && g[1]?.[5] === 'Verb',
    );
    if (!tSoft || !tSkill) throw new Error('GenEval 2 tables not found');

    const skillsByModel = new Map<string, Record<string, number>>();
    for (const r of tSkill.slice(2)) {
      if (r.length < 6 || !/^\d+(?:\.\d+)?$/.test(r[1]?.trim() ?? '')) continue;
      const name = FULL_NAME[r[0].trim()] ?? r[0].trim();
      skillsByModel.set(name, {
        object: numberCell(r[1]),
        attribute: numberCell(r[2]),
        count: numberCell(r[3]),
        position: numberCell(r[4]),
        verb: numberCell(r[5]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tSoft.slice(2)) {
      if (r.length < 5 || !/^\d+(?:\.\d+)?$/.test(r[2]?.trim() ?? '')) continue;
      const raw = r[0].trim();
      const model = FULL_NAME[raw] ?? raw;
      const setting = raw === 'Bagel+CoT' ? 'Chain-of-thought' : undefined;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: numberCell(r[2]),
        metrics: {
          softTifaGm: numberCell(r[4]),
          humanAtom: numberCell(r[1]),
          humanPrompt: numberCell(r[3]),
          ...(skillsByModel.get(model) ?? {}),
        },
      });
    }
    return checked(rows, 8);
  },
};
export default board;
