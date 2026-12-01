// InstructTTSEval (Huang et al., 2025): arXiv HTML Tables 4 (English) and 5 (Chinese) report
// Gemini-judged instruction-following average accuracy (%) plus APS, DSD, and RP subscores.
// Reference audio rows are excluded.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperTables } from '../lib/boards/arxiv-throttled.ts';
import { num } from '../lib/html.ts';

const URL = 'https://arxiv.org/html/2506.16381';

const board: Leaderboard = {
  benchmark: 'instructttseval',
  static: 'paper',
  url: URL,
  feed: `${URL} (Tables 4 and 5, English and Chinese Avg.)`,
  terms: PAPER_TERMS,
  headline: 'Average instruction-following accuracy (%) on InstructTTSEval English and Chinese splits from Tables 4 and 5 of the paper, excluding reference audio.',
  aliases: {
    'gemini-flash': 'gemini-2-5-flash-tts',
    'gemini-pro': 'gemini-2-5-pro-tts',
    'gpt-4o-mini-tts': 'gpt-4o-mini-tts',
  },
  parts: {
    aps: 'Acoustic-Parameter Specification (APS)',
    dsd: 'Descriptive-Style Directive (DSD)',
    rp: 'Role-Play (RP)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = await paperTables(URL);
    const ttsTables = ts.filter(
      (tbl) => tbl[0]?.[0]?.text === 'TTS' && tbl[0]?.some((c) => c.text === 'APS') && tbl[0]?.some((c) => c.text === 'Avg.'),
    );
    if (ttsTables.length < 2) throw new Error('InstructTTSEval Tables 4 and 5 missing');

    const splits: [string, typeof ttsTables[0]][] = [
      ['English', ttsTables[0]],
      ['Chinese', ttsTables[1]],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [lang, t] of splits) {
      for (const r of t.slice(1)) {
        if (r.length < 5) continue;
        const rawModel = r[0].text.replace(/\*+$/, '').trim();
        if (!rawModel || /^reference_audio$/i.test(rawModel)) continue;
        const avg = num(r[4].text);
        if (avg === undefined) continue;
        const metrics: Record<string, number> = {};
        const aps = num(r[1].text);
        const dsd = num(r[2].text);
        const rp = num(r[3].text);
        if (aps !== undefined) metrics.aps = aps;
        if (dsd !== undefined) metrics.dsd = dsd;
        if (rp !== undefined) metrics.rp = rp;
        rows.push({
          model: rawModel,
          score: avg,
          setting: lang,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 10) throw new Error(`Expected at least 10 InstructTTSEval rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
