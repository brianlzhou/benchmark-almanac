import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

// Full model names verified from Section 4 of arXiv:2605.00969.
const NAME_MAP: Record<string, string> = {
  'Gemini-2-5-flash': 'Gemini 2.5 Flash',
  'Gemini-2-5-pro': 'Gemini 2.5 Pro',
  'Gemma-3n-8b': 'Gemma 3n E4B',
  'Phi4-mm': 'Phi-4-multimodal',
  'Qwen-omni-7b': 'Qwen2.5-Omni-7B',
  'Gpt4o-audio': 'GPT-4o-Audio',
};

const board: Leaderboard = {
  benchmark: 'medmosaic',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.00969',
  feed: 'https://arxiv.org/html/2605.00969',
  terms: 'Table 1 from the MedMosaic paper (arXiv:2605.00969, CC BY 4.0).',
  headline: 'Weighted average accuracy across all 46,701 medical audio QA pairs spanning 10 speech and physiological sound categories.',
  parts: {
    mcqLongForm: 'MCQ Long-Form',
    mcqCough: 'MCQ Sound (Cough)',
    mcqHeart: 'MCQ Sound (Heart)',
    mcqLung: 'MCQ Sound (Lung)',
    mcqSpeech: 'MCQ Speech',
    mcqSpeechSound: 'MCQ Speech+Sound',
    multiTurn: 'Multi-Turn',
    oeSpeech: 'Open-Ended Speech',
    oeSpeechSound: 'Open-Ended Speech+Sound',
    voiceQa: 'Voice QA',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.00969');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Accuracy of evaluated models on MedMosaic/i.test(t.caption));
    if (!tbl) throw new Error('MedMosaic Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const weighted = firstNum(r[1]);
      if (weighted === undefined) continue;
      const keys = [
        'mcqLongForm', 'mcqCough', 'mcqHeart', 'mcqLung', 'mcqSpeech',
        'mcqSpeechSound', 'multiTurn', 'oeSpeech', 'oeSpeechSound', 'voiceQa',
      ] as const;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) metrics[keys[i]] = v;
      }
      const mapped = NAME_MAP[raw] ?? raw;
      rows.push({
        model: guardSnapshot(mapped),
        score: weighted,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
