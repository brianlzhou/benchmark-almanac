// OlmoBaseEval (Ai2 Olmicro technical report, Appendix Table 16): five-cluster average (%) for
// Olmicro and 35 external open base models (excluding the two rows missing a cluster where the
// report leaves Average blank). Keeps all five cluster averages in parts, active parameter counts
// in params, and published training token totals in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://allenai.org/papers/olmicro';

function parseParamsB(raw: string): number | undefined {
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)([MB])$/i);
  if (!m) return undefined;
  const val = Number(m[1]);
  if (!Number.isFinite(val) || val <= 0) return undefined;
  return m[2].toUpperCase() === 'M' ? Math.round((val / 1000) * 10000) / 10000 : val;
}

function parseTrainTokensT(raw: string): number | undefined {
  const m = raw.trim().match(/^(\d+(?:\.\d+)?)([BT])$/i);
  if (!m) return undefined;
  const val = Number(m[1]);
  if (!Number.isFinite(val) || val <= 0) return undefined;
  return m[2].toUpperCase() === 'B' ? Math.round((val / 1000) * 10000) / 10000 : val;
}

const board: Leaderboard = {
  benchmark: 'olmobaseeval',
  static: 'paper',
  url: URL,
  feed: `${URL} (Appendix Table 16, Base suite average)`,
  terms: 'Allen Institute for AI publishes the Olmicro technical report publicly. The almanac credits and links Ai2.',
  headline: 'Plain mean (%) across the five OlmoBaseEval task clusters from Appendix Table 16 of the Ai2 Olmicro report.',
  aliases: {
    'Gemma 3 270M': 'gemma-3-270m-base',
    'Gemma 3 1B': 'gemma-3-1b-pt',
    'Gemma 3 4B': 'gemma-3-4b-pt',
    'Gemma 4 E2B': 'gemma-4-e2b-base',
    'Gemma 4 E4B': 'gemma-4-e4b-base',
    'Qwen3 4B': 'qwen3-4b-base',
    'Qwen3.5 0.8B': 'qwen3-5-0-8b-base',
    'Qwen3.5 2B': 'qwen3-5-2b-base',
    'Qwen3.5 4B': 'qwen3-5-4b-base',
  },
  parts: {
    mcStem: 'MC STEM',
    mcNonStem: 'MC non-STEM',
    genQa: 'Gen QA',
    math: 'Math',
    code: 'Code',
  },
  stats: {
    trainTokensT: { name: 'Training tokens (trillions)', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const captionIdx = raw.indexOf('Table 16 Base results for all models.');
    if (captionIdx < 0) throw new Error('Olmicro PDF Table 16 caption missing');
    const headIdx = raw.lastIndexOf('MC non-STEM', captionIdx);
    const startIdx = headIdx >= 0 ? headIdx : raw.lastIndexOf('Average', captionIdx);
    if (startIdx < 0) throw new Error('Olmicro PDF Table 16 header missing');

    const rows: LeaderboardRow[] = [];
    for (const line of raw.slice(startIdx, captionIdx).split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9 ._-]*?(?:\s*\(20\d{2}\))?)\s+(\d+(?:\.\d+)?[MB])\s+(\d+(?:\.\d+)?[BT]|–|-)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+|–|-)\s+(\d+\.\d+|–|-)\s+(\d+\.\d+|–|-)\s*$/,
      );
      if (!m) continue;
      const avgStr = m[9];
      if (!/^\d+\.\d+$/.test(avgStr)) continue;
      let rawModel = m[1].replace(/\s+/g, ' ').replace(/\s*\(20\d{2}\)$/, '').trim();
      // Keep base OLMo 2 1B distinct from olmo-2-1b-instruct in data/models.json
      if (rawModel === 'OLMo 2 1B') rawModel = 'OLMo 2 1B (base)';
      const params = parseParamsB(m[2]);
      const trainTokensT = parseTrainTokensT(m[3]);
      const metrics: Record<string, number> = {
        mcStem: Number(m[4]),
        mcNonStem: Number(m[5]),
        genQa: Number(m[6]),
        math: Number(m[7]),
        code: Number(m[8]),
        ...(trainTokensT !== undefined ? { trainTokensT } : {}),
      };
      rows.push({
        model: rawModel,
        score: Number(avgStr),
        ...(params !== undefined ? { params } : {}),
        metrics,
      });
    }
    if (rows.length < 35) throw new Error(`Expected at least 35 complete OlmoBaseEval Table 16 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
