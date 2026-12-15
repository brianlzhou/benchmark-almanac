import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1683.pdf';

function normalizeAffName(raw: string): string {
  const s = cleanCell(raw)
    .replace(/\bL\s+LAMA\s*-/gi, 'Llama-')
    .replace(/\bM\s+INISTRAL\s*-/gi, 'Ministral-')
    .replace(/\bQ\s+WEN\s*3\.5-/gi, 'Qwen3.5-')
    .replace(/\bQ\s+WEN\s*3-/gi, 'Qwen3-')
    .replace(/\bN\s+EMOTRON\s*-/gi, 'Nemotron-')
    .replace(/\bG\s+EMMA\s*-/gi, 'Gemma-')
    .replace(/\bP\s+HI\s*-4-14B\b/gi, 'Phi-4')
    .replace(/\bP\s+HI\s*-/gi, 'Phi-')
    .replace(/\bD\s+EEP\s*S\s*EEK\s*-V4-F\s+LASH\b/gi, 'DeepSeek-V4-Flash')
    .replace(/\bD\s+EEP\s*S\s*EEK\s*-V4-P\s+RO\b/gi, 'DeepSeek-V4-Pro')
    .replace(/\bGPT-5-\s*MINI\b/gi, 'GPT-5-mini')
    .replace(/\bM\s+INI\s*M\s*AX\s*-M2\.5\b/gi, 'MiniMax-M2.5')
    .replace(/\bG\s+EMINI\s*-2\.5-F\s+LASH\b/gi, 'Gemini 2.5 Flash')
    .replace(/\bG\s+EMINI\s*-2\.5-P\s+RO\b/gi, 'Gemini 2.5 Pro')
    .replace(/\s+/g, ' ')
    .trim();
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'affordance20q',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1683/',
  feed: FEED,
  terms: 'Table 1 from the Affordance20Q Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Standalone (Vanilla) game success rate (%) across 1,009 Affordance20Q games (Table 1), with average turns and KARI rule-integrated success rate and turns in stats.',
  stats: {
    vanillaTurns: { name: 'Vanilla Average Turns', unit: 'count' },
    kariSr: { name: 'KARI Rule-Integrated Success Rate', unit: '%', better: 'higher' },
    kariTurns: { name: 'KARI Average Turns', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Vanilla\s+\+KARI[\s\S]{0,120}?Questioner\s+SR\s+Turns/, /Table 1:\s*Main results on A/, 3500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]{2,28}?)\s{2,}(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)[↑↓]\d+\.\d\s+(\d+\.\d)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw) || /^(?:O\s*PTIMAL|H\s*UMAN|F\s*IX\s*20Q)$/i.test(raw)) continue;
      rows.push({
        model: normalizeAffName(raw),
        score: Number(m[2]),
        metrics: {
          vanillaTurns: Number(m[3]),
          kariSr: Number(m[4]),
          kariTurns: Number(m[5]),
        },
      });
    }
    if (rows.length < 15) throw new Error(`Affordance20Q Table 1 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
