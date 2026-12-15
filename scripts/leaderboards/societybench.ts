// SocietyBench (arXiv:2608.04009, Tables 2 and 8): real-world societal event forecasting and timeline
// calibration across five events (Wuhan Lib., US-Iran, TikTok, SMCI, Trump Tariff), reporting overall
// score for six frontier LLMs plus three agent orchestrations on Doubao-Seed-2.0-Pro.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2608.04009';
const leadNum = (s: string | undefined) => num((s ?? '').split('_')[0]);

const board: Leaderboard = {
  benchmark: 'societybench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.04009',
  feed: FEED,
  terms: PAPER_TERMS,
  harnesses: 'system',
  headline: 'Overall SocietyBench score (mean of calibration and temporal axes across five events, higher is better) from Tables 2 and 8.',
  parts: {
    calibration: 'Average Calibration',
    temporal: 'Average Temporal',
  },
  stats: {
    logLossRescaled: { name: 'Rescaled log-loss', unit: 'score', note: 'Alternative calibration scoring formula in Table 5.' },
    wuhanCalibration: { name: 'Wuhan Lib. calibration', unit: 'score', better: 'higher' },
    wuhanTemporal: { name: 'Wuhan Lib. temporal', unit: 'score', better: 'higher' },
    usIranCalibration: { name: 'US-Iran calibration', unit: 'score', better: 'higher' },
    usIranTemporal: { name: 'US-Iran temporal', unit: 'score', better: 'higher' },
    tikTokCalibration: { name: 'TikTok calibration', unit: 'score', better: 'higher' },
    tikTokTemporal: { name: 'TikTok temporal', unit: 'score', better: 'higher' },
    smciCalibration: { name: 'SMCI calibration', unit: 'score', better: 'higher' },
    smciTemporal: { name: 'SMCI temporal', unit: 'score', better: 'higher' },
    tariffCalibration: { name: 'Trump Tariff calibration', unit: 'score', better: 'higher' },
    tariffTemporal: { name: 'Trump Tariff temporal', unit: 'score', better: 'higher' },
  },
  aliases: {
    'GPT-5.5': 'gpt-5-5',
    'Gemini-3.5-Flash': 'gemini-3-5-flash',
    'Claude-Opus-4.8': 'claude-opus-4-8',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'Kimi-K2.5': 'kimi-k2-5',
    'Doubao-Seed-2.0-Pro': 'doubao-seed-2-0-pro',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const all = inlinePaperTables(html);
    const formulas = all.find((t) => t[0]?.join('|') === 'Calibration scoring formula|Doubao|GPT|Gap');
    const logLoss = formulas?.find((r) => r[0] === 'Log-loss (rescaled)');
    const original = formulas?.find((r) => r[0]?.startsWith('Weighted MAE (ours'));
    const tables = all.filter(
      (t) => t.length >= 6 && t[0]?.length === 14 && /Wuhan Lib/i.test(t[0]?.join(' ') ?? '') && /Overall/i.test(t[1]?.[13] ?? ''),
    );
    if (tables.length < 1) throw new Error('SocietyBench Table 2 not found');
    const events = ['wuhan', 'usIran', 'tikTok', 'smci', 'tariff'];
    function eventScores(row: string[]): Record<string, number> {
      const scores: Record<string, number> = {};
      events.forEach((key, i) => {
        // Table 8 subscripts are differences from the base, separate from the score.
        const cal = leadNum(row[1 + 2 * i]);
        const time = leadNum(row[2 + 2 * i]);
        if (cal !== undefined) scores[key + 'Calibration'] = cal;
        if (time !== undefined) scores[key + 'Temporal'] = time;
      });
      return scores;
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tables[0].slice(2)) {
      const model = (r[0] ?? '').trim();
      const overall = leadNum(r[13]);
      if (!model || overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const cal = leadNum(r[11]); if (cal !== undefined) metrics.calibration = cal;
      const tmp = leadNum(r[12]); if (tmp !== undefined) metrics.temporal = tmp;
      Object.assign(metrics, eventScores(r));
      const col = model === 'Doubao-Seed-2.0-Pro' ? 1 : model === 'GPT-5.5' ? 2 : undefined;
      if (col && logLoss && original && cal !== undefined && leadNum(original[col]) === cal) {
        const value = leadNum(logLoss[col]);
        if (value !== undefined) metrics.logLossRescaled = value;
      }
      rows.push({ model, score: overall, metrics });
    }
    if (tables.length >= 2) {
      for (const r of tables[1].slice(2)) {
        const harness = (r[0] ?? '').trim();
        if (!harness || /^Doubao/i.test(harness)) continue;
        const overall = leadNum(r[13]);
        if (overall === undefined) continue;
        const metrics: Record<string, number> = {};
        const cal = leadNum(r[11]); if (cal !== undefined) metrics.calibration = cal;
        const tmp = leadNum(r[12]); if (tmp !== undefined) metrics.temporal = tmp;
        Object.assign(metrics, eventScores(r));
        rows.push({ model: 'Doubao-Seed-2.0-Pro', harness, score: overall, metrics });
      }
    }
    return checked(rows, 9);
  },
};

export default board;
