import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.01174';

const MODEL_MAP: Record<string, string> = {
  'OpenSora-v2': 'Open-Sora 2.0',
  'Veo3': 'Veo 3',
  'GPT-o4 mini': 'o4-mini',
};

const CRITIC_MODEL = guardSnapshot('Gemini-2.5 Pro');

export default {
  benchmark: 'mmmc-code2video',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Code2Video / MMMC (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'The paper reports Aesthetics Avg and TeachQuiz separately on a 0 to 100 scale, so this is their unweighted mean from Table 1, with Aesthetics sub-dimensions and TeachQuiz in parts and generation time and token usage in stats.',
  harnesses: 'system',
  parts: {
    aesthetics: { name: 'Aesthetics Avg', group: 'Dimension' },
    teachQuiz: { name: 'TeachQuiz', group: 'Dimension' },
    elementLayout: { name: 'Element Layout', group: 'Aesthetics' },
    attractiveness: { name: 'Attractiveness', group: 'Aesthetics' },
    logicFlow: { name: 'Logic Flow', group: 'Aesthetics' },
    visualConsistency: { name: 'Visual Consistency', group: 'Aesthetics' },
    accuracyDepth: { name: 'Accuracy & Depth', group: 'Aesthetics' },
  },
  stats: {
    genTime: { name: 'Average Generation Time', unit: 'minutes', better: 'lower' },
    avgTokensK: { name: 'Average Token Consumption', unit: 'thousands', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /Efficiency, Aesthetics, and TeachQuiz/i.test(x.caption),
    );
    if (!t) throw new Error('mmmc-code2video: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Human-made|Pixel-based|Code LLM|Code2Video Agent/i.test(raw)) continue;
      const aesAvg = firstNum(r[8]);
      const quiz = firstNum(r[9]);
      if (aesAvg === undefined || quiz === undefined) continue;

      let harness: string | undefined;
      let modelRaw = raw;
      const c2v = raw.match(/^Code2Video\s+(.+)$/i);
      if (c2v) {
        harness = 'Code2Video';
        modelRaw = c2v[1].trim();
      }
      const model = guardSnapshot(MODEL_MAP[modelRaw] ?? modelRaw);

      // Section 5.1 states Gemini-2.5 Pro serves as the Critic across all Code2Video runs.
      const models =
        harness === 'Code2Video' && model !== CRITIC_MODEL ? [model, CRITIC_MODEL] : undefined;

      const metrics: Record<string, number> = {
        aesthetics: round(aesAvg, 2),
        teachQuiz: round(quiz, 2),
      };
      const time = firstNum(r[1]);
      const tokK = firstNum(r[2]);
      if (time !== undefined) metrics.genTime = round(time, 2);
      if (tokK !== undefined) metrics.avgTokensK = round(tokK, 2);

      const subCols: [string, number][] = [
        ['elementLayout', 3],
        ['attractiveness', 4],
        ['logicFlow', 5],
        ['visualConsistency', 6],
        ['accuracyDepth', 7],
      ];
      for (const [k, idx] of subCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      rows.push({
        model,
        ...(models ? { models } : {}),
        ...(harness ? { harness } : {}),
        score: round((aesAvg + quiz) / 2, 2),
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`mmmc-code2video: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
