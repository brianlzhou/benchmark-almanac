import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { chartRows } from './transcribed-chart.ts';

// Page 9, Tables 3 and 4. The authors pair two tasks per cell in the README.
// The report gives each task a separate row and specifies the inference mode.
const report = 'https://raw.githubusercontent.com/Tencent-Hunyuan/Hunyuan-A13B/main/report/Hunyuan_A13B_Technical_Report.pdf';
const fingerprint = 'fb65faa6ead1de01ee59c9cdc1545dc04c3057f0ffcb32fdc10844b0fc02fac0';
const scores = {
  LengthCtrl: [55.4, 53.9],
  InsCtrl: [71.9, 68.9],
  ComplexNLU: [61.2, 54.5],
  'Word-Task': [62.9, 53.4],
} as const;
type Task = keyof typeof scores;

export async function hunyuanResults(task: Task): Promise<LeaderboardRow[]> {
  const [slow, fast] = scores[task];
  return chartRows(report, fingerprint, [
    { model: 'Hunyuan-A13B-Instruct', score: slow, setting: 'Slow thinking' },
    { model: 'Hunyuan-A13B-Instruct', score: fast, setting: 'Fast thinking' },
  ]);
}

export function hunyuanBoard(benchmark: string, task: Task): Leaderboard {
  return {
    benchmark,
    static: 'paper',
    url: 'https://github.com/Tencent-Hunyuan/Hunyuan-A13B/blob/main/report/Hunyuan_A13B_Technical_Report.pdf',
    feed: report,
    terms: 'Tencent publishes these results in its Hunyuan-A13B technical report on GitHub.',
    headline: 'Tencent reports ' + task + ' scores for slow thinking in Table 3 and fast thinking in Table 4.',
    aliases: { 'Hunyuan-A13B-Instruct': 'hunyuan-a13b' },
    fetch: () => hunyuanResults(task),
  };
}
