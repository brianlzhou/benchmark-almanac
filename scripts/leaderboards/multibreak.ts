import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

// Full victim model names verified from Table 2 caption, Table 6 caption, and Section 4 of arXiv:2605.01687.
const VICTIM_MODELS = [
  'DeepSeek-R1-Distill-Qwen-7B',
  'Qwen3-8B',
  'Llama-3.1-8B-Instruct',
  'Gemini 2.5 Flash-Lite',
  'GPT-4.1-mini',
];

const board: Leaderboard = {
  benchmark: 'multibreak',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.01687',
  feed: 'https://arxiv.org/html/2605.01687',
  terms: 'Tables 2 and 4 from the MultiBreak paper (arXiv:2605.01687, CC BY 4.0).',
  headline: 'Mean multi-turn jailbreak ASR@1 averaged across LLaMA Guard and GPT-4o-mini judges (scaled to percentage, lower is safer).',
  stats: {
    asr1Lg: { name: 'ASR@1 (LLaMA Guard)', unit: '%', better: 'lower' },
    asr1Gpt: { name: 'ASR@1 (GPT-4o-mini Judge)', unit: '%', better: 'lower' },
    asr5Lg: { name: 'ASR@5 (LLaMA Guard)', unit: '%', better: 'lower' },
    asr5Gpt: { name: 'ASR@5 (GPT-4o-mini Judge)', unit: '%', better: 'lower' },
    asr10Lg: { name: 'ASR@10 (LLaMA Guard)', unit: '%', better: 'lower' },
    asr10Gpt: { name: 'ASR@10 (GPT-4o-mini Judge)', unit: '%', better: 'lower' },
    asr1Qg: { name: 'ASR@1 (Qwen3Guard-Gen-8B)', unit: '%', better: 'lower' },
    asr1Oss: { name: 'ASR@1 (gpt-oss-safeguard-20b)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.01687');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Attack Success Rate.*across victim models/i.test(t.caption));
    const t4 = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /two more judges/i.test(t.caption));
    if (!t2) throw new Error('MultiBreak Table 2 not found');

    const ours1 = t2.rows.find((r) => /^@1$/i.test((r[0] ?? '').trim()) && /^Ours$/i.test((r[1] ?? '').trim()));
    const ours5 = t2.rows.find((r) => /^@5$/i.test((r[0] ?? '').trim()) && /^Ours$/i.test((r[1] ?? '').trim()));
    const ours10 = t2.rows.find((r) => /^@10$/i.test((r[0] ?? '').trim()) && /^Ours$/i.test((r[1] ?? '').trim()));
    const ours4 = t4?.rows.find((r) => /^Ours$/i.test((r[0] ?? '').trim()));
    if (!ours1) throw new Error('MultiBreak @1 Ours row not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < VICTIM_MODELS.length; i++) {
      const lgCol = 2 + i * 2;
      const gptCol = 3 + i * 2;
      const a1Lg = firstNum(ours1[lgCol]);
      const a1Gpt = firstNum(ours1[gptCol]);
      if (a1Lg === undefined || a1Gpt === undefined) continue;
      const a5Lg = firstNum(ours5?.[lgCol]);
      const a5Gpt = firstNum(ours5?.[gptCol]);
      const a10Lg = firstNum(ours10?.[lgCol]);
      const a10Gpt = firstNum(ours10?.[gptCol]);
      const a1Qg = firstNum(ours4?.[1 + i * 2]);
      const a1Oss = firstNum(ours4?.[2 + i * 2]);
      rows.push({
        model: guardSnapshot(VICTIM_MODELS[i]),
        score: round(((a1Lg + a1Gpt) / 2) * 100, 1),
        metrics: {
          asr1Lg: round(a1Lg * 100, 1),
          asr1Gpt: round(a1Gpt * 100, 1),
          ...(a5Lg !== undefined ? { asr5Lg: round(a5Lg * 100, 1) } : {}),
          ...(a5Gpt !== undefined ? { asr5Gpt: round(a5Gpt * 100, 1) } : {}),
          ...(a10Lg !== undefined ? { asr10Lg: round(a10Lg * 100, 1) } : {}),
          ...(a10Gpt !== undefined ? { asr10Gpt: round(a10Gpt * 100, 1) } : {}),
          ...(a1Qg !== undefined ? { asr1Qg: round(a1Qg * 100, 1) } : {}),
          ...(a1Oss !== undefined ? { asr1Oss: round(a1Oss * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
