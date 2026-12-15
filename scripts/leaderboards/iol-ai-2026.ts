// The IOL-AI 2026 competition ranks team submissions by their combined exact-match and chrF score.
// The organizers archived the final standings (all 48 rows) in Cohere-Labs-Community/iol-ai-2026-results
// after iolai.org went offline; scores are already in percentage points (0 to 100).
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/Cohere-Labs-Community/iol-ai-2026-results/main/leaderboard.csv';

const board: Leaderboard = {
  benchmark: 'iol-ai-2026',
  url: 'https://github.com/Cohere-Labs-Community/iol-ai-2026-results',
  feed,
  stats: {
    exactMatch: { name: 'Exact match', unit: '%', better: 'higher' },
    chrF: { name: 'Character F-score', unit: '%', better: 'higher' },
    explanationRate: { name: 'Explanation rate', unit: '%', better: 'higher' },
  },
  terms: 'Public competition results published by the organizers of IOL-AI 2026 at https://github.com/Cohere-Labs-Community/iol-ai-2026-results.',
  harnesses: 'system',
  aliases: {
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Qwen2.5-1.5B-Instruct': 'qwen2-5-1-5b',
    TinyAya: 'tiny-aya-global',
  },
  async fetch() {
    const records = parseCsv(await fetchText(feed));
    if (records.length < 48) throw new Error('Incomplete IOL-AI final standings');
    return records.map((r) => {
      const score = Number(r.score);
      const exactMatch = Number(r.exact_match);
      const chrF = Number(r.chrf);
      const explanationRate = Number(r.explanation_rate_pct);
      if (!r.team || ![score, exactMatch, chrF, explanationRate].every(Number.isFinite)) {
        throw new Error('Incomplete IOL-AI submission');
      }
      const rawModel = (r.model ?? '').trim();
      const quant = rawModel.match(/^(.*\S)\s+(AWQ 4-bit|GGUF)$/);
      return {
        model: quant ? quant[1] : rawModel || r.team,
        harness: r.team,
        submitter: r.team,
        setting: quant ? quant[2] : undefined,
        date: r.submitted_at_utc?.slice(0, 10),
        score,
        metrics: { exactMatch, chrF, explanationRate },
      };
    });
  },
};
export default board;
