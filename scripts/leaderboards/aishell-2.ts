// AISHELL-2 on FunASR's official CER benchmark table. Headline score is test_ios CER (%), the
// standard AISHELL-2 primary test split; test_android and test_mic CER are kept in parts.
// Development split (dev_ios) is excluded.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://github.com/modelscope/FunASR/blob/main/benchmarks/benchmark_pipeline_cer.md';
const FEED = 'https://raw.githubusercontent.com/modelscope/FunASR/main/benchmarks/benchmark_pipeline_cer.md';

const board: Leaderboard = {
  benchmark: 'aishell-2',
  host: 'FunASR',
  url: URL,
  feed: FEED,
  terms: 'FunASR (ModelScope, MIT license) publishes this public ASR benchmark table. The almanac credits and links FunASR.',
  headline: 'Character error rate (%) on AISHELL-2 test_ios from FunASR, where lower is better, with test_android and test_mic in parts.',
  parts: {
    testAndroid: 'test_android CER',
    testMic: 'test_mic CER',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = tables(md).find((tbl) => tbl.some((r) => r.some((c) => c.text === 'test_ios') && r.some((c) => c.text === 'test_android')));
    if (!t) throw new Error('FunASR benchmark_pipeline_cer.md missing AISHELL-2 table');
    const subRowIdx = t.findIndex((r) => r.some((c) => c.text === 'test_ios'));
    const subHead = t[subRowIdx].map((c) => c.text);
    const iosIdx = subHead.indexOf('test_ios');
    const androidIdx = subHead.indexOf('test_android');
    const micIdx = subHead.indexOf('test_mic');
    if (iosIdx < 0) throw new Error('FunASR table missing test_ios column');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(subRowIdx + 1)) {
      const model = (r[0]?.text ?? '').trim();
      const mode = (r[1]?.text ?? '').trim();
      const score = num(r[iosIdx]?.text ?? '');
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const android = androidIdx >= 0 ? num(r[androidIdx]?.text ?? '') : undefined;
      const mic = micIdx >= 0 ? num(r[micIdx]?.text ?? '') : undefined;
      if (android !== undefined) metrics.testAndroid = android;
      if (mic !== undefined) metrics.testMic = mic;
      rows.push({
        model,
        score,
        ...(mode ? { setting: mode } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`Expected at least 5 AISHELL-2 rows on FunASR, got ${rows.length}`);
    return rows;
  },
};
export default board;
