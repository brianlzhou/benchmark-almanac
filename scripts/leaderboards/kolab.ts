// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// Kolab benchmarks multimodal models on recognizing (Experiment 1a) and forecasting (Experiment 1b) whether professionals adopt, modify or reject AI suggestions in workflow videos.
// Table 5 reports video-only Macro-F1 scores across 6 models (skipping the Majority-class baseline).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2610.21109v1';
const r3 = (v: number) => Math.round(v * 1000) / 1000;

function meanVal(cell: string | undefined): number | undefined {
  return num((cell ?? '').split(/\\pm|±/)[0]);
}

const board: Leaderboard = {
  benchmark: 'kolab',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.21109',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2610.21109 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen3-VL-30B-A3B': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3-VL-32B': 'qwen3-vl-32b-instruct',
  },
  headline: 'The paper reports AI adoption recognition (Experiment 1a) and forecasting (Experiment 1b) Macro-F1 separately in Table 5 without a combined average, so this is the plain mean of both video-only Macro-F1 scores.',
  parts: {
    recognitionF1: { name: 'Adoption recognition F1 (1a)', unit: 'score', better: 'higher' },
    forecastingF1: { name: 'Adoption forecasting F1 (1b)', unit: 'score', better: 'higher' },
  },
  stats: {
    commonRecognitionF1: { name: 'Recognition F1 on 279 common instances', unit: 'score', better: 'higher' },
    commonForecastingF1: { name: 'Forecasting F1 on 349 common instances', unit: 'score', better: 'higher' },
    commonRecognitionRuns: { name: 'Recognition runs on 279 common instances', unit: 'count' },
    commonForecastingRuns: { name: 'Forecasting runs on 349 common instances', unit: 'count' },
    forecastingPrecision: { name: 'Forecasting precision (1b)', unit: 'score', better: 'higher' },
    forecastingRecall: { name: 'Forecasting recall (1b)', unit: 'score', better: 'higher' },
    adoptF1: { name: 'Adopt F1 (1b)', unit: 'score', better: 'higher' },
    modifyF1: { name: 'Modify F1 (1b)', unit: 'score', better: 'higher' },
    rejectF1: { name: 'Reject F1 (1b)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = flatPaperTables(html).map(grid);
    // Tables 11 and 12 identify the full video-only rows. Tables 15 and 16 rescore smaller common sets.
    const table = (id: string) => {
      const fig = html.split('<figure ').find((f) => f.split('>', 1)[0].includes('id="' + id + '"'));
      const cells = fig && flatPaperTables(fig.split('</figure>')[0])[0];
      if (!cells) throw new Error('Kolab missing ' + id);
      return grid(cells);
    };
    const full = [table('A1.T11'), table('A1.T12')];
    const common = [table('A1.T15'), table('A1.T16')];
    const names: Record<string, string> = {
      'Claude Opus 5.5': 'Claude',
      'GPT-6 Astra': 'GPT-6-Astra',
      'Gemini 3.1 Pro': 'Gemini-3.1-Pro-Preview',
      'Gemini 3.8 Flash': 'Gemini-3.8-Flash',
      'Qwen3-VL-30B-A3B': 'Qwen3-VL-30B-A3B-Instruct',
      'Qwen3-VL-32B': 'Qwen3-VL-32B-Instruct',
    };
    const t = ts.find((g) => g[0]?.[1] === '1a: Recognition' && g[0]?.[2] === '1b: Forecasting' && g[1]?.[0] === 'Model');
    if (!t) throw new Error('Kolab Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '')
        .replace(/\\bullet/g, '')
        .replace(/[+†*]+$/g, '')
        .trim();
      if (!raw || /^Majority/i.test(raw)) continue;
      const recF1 = meanVal(r[1]);
      const foreF1 = meanVal(r[4]);
      if (recF1 === undefined || foreF1 === undefined) continue;
      const metrics: Record<string, number> = {
        recognitionF1: recF1,
        forecastingF1: foreF1,
      };
      const extras: [string, number][] = [
        ['forecastingPrecision', 2],
        ['forecastingRecall', 3],
        ['adoptF1', 5],
        ['modifyF1', 6],
        ['rejectF1', 7],
      ];
      for (const [k, i] of extras) {
        const v = meanVal(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      // The Table 5 caption says three runs. Claude has no spreads and GPT-6 Astra has only one.
      // Never transfer the common-set counts to the full video-only score.
      const trials = /mean.*?std over 3 runs per model/.test(html.split('id="S5.T5"')[1]?.split('</figure>')[0] ?? '') &&
        [r[1], r[4]].every((v) => /\\pm|±/.test(v)) ? 3 : undefined;
      for (const [i, kind] of ['Recognition', 'Forecasting'].entries()) {
        const source = full[i].find((v) => v[0] === names[raw] && v[1] === 'video-only');
        const row = common[i].find((v) => v[0] === names[raw]);
        if (!row || !source || meanVal(source[4]) !== [recF1, foreF1][i] || common[i][0].join('|') !== 'Model|F1|Runs') {
          throw new Error('Kolab common-set label mismatch for ' + raw);
        }
        if (!/^\d+\.\d+$/.test(row[1]) || !/^[1-9]\d*$/.test(row[2])) {
          throw new Error('Invalid Kolab subset result for ' + raw);
        }
        metrics['common' + kind + 'F1'] = Number(row[1]);
        metrics['common' + kind + 'Runs'] = Number(row[2]);
        const sd = source[4].split(/\\pm|±/)[1];
        if (sd) metrics[i === 0 ? 'recognitionF1Sd' : 'forecastingF1Sd'] = Number(sd);
      }
      rows.push({
        model: raw,
        ...(trials ? { trials } : {}),
        setting: 'Video only',
        score: r3((recF1 + foreF1) / 2),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
