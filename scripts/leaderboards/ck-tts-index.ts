// Cekura CK-TTS-Index: composite text-to-speech index (0-100) combining arena win rate, hard-part accuracy and latency.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://benchmarks.cekura.ai/text-to-speech/tts-index';

const board: Leaderboard = {
  benchmark: 'ck-tts-index',
  url: URL,
  feed: URL,
  terms: 'Cekura publishes benchmark methods and results publicly on benchmarks.cekura.ai. The almanac credits Cekura and links the source.',
  stats: {
    winRate: { name: 'CK-TTS Arena win rate', unit: '%', better: 'higher' },
    hardPartAccuracy: { name: 'CK-TTS Auto hard-part accuracy', unit: '%', better: 'higher' },
    ttfaP50Ms: { name: 'Time to first audio p50', unit: 'ms', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find((tbl) => tbl[0]?.some((c) => c.text.includes('CK-TTS-Index')));
    if (!t) throw new Error('Missing CK-TTS-Index table');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.replace(/^\d+\s+/, '').trim();
      const score = num(r[4]?.text);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const winRate = num(r[1]?.text);
      const hardPartAccuracy = num(r[2]?.text);
      const ttfaP50Ms = num(r[3]?.text);
      if (winRate !== undefined) metrics.winRate = winRate;
      if (hardPartAccuracy !== undefined) metrics.hardPartAccuracy = hardPartAccuracy;
      if (ttfaP50Ms !== undefined) metrics.ttfaP50Ms = ttfaP50Ms;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 5) throw new Error(`Expected at least 5 CK-TTS-Index rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
