import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { mdBoard, percent, requireBoard, unique, value } from '../lib/boards/published-rankings.ts';

const url = 'https://huggingface.co/datasets/swe-need/swe-need-bench';
const feed = url + '/raw/main/README.md';

export function needRows(readme: string): LeaderboardRow[] {
  requireBoard(readme.includes('Coding Agent Evaluation (`pass@1` on 101 Tasks)') &&
    readme.includes('Also serves as the fixed calibration solver'), '101-task pass@1 or calibration scope');
  const rows = mdBoard(readme, ['Model', 'Harness', 'Overall', 'Python', 'TS', 'JS', 'Go', 'Rust', 'Mean Tokens (In/Out)']);
  let calibration = 0;
  const out = rows.map(([label, harness, overall, py, ts, js, go, rust, usage]): LeaderboardRow => {
    const marked = label.endsWith('<sup>†</sup>');
    const model = label.replace(/<sup>†<\/sup>$/, '');
    requireBoard(!model.includes('<') && harness && marked === (model === 'DeepSeek-V4.1-Flash-1017'), 'model or calibration mark');
    if (marked) calibration++;
    const pair = usage.match(/^([\d.]+)M\s*\/\s*([\d.]+)k$/);
    requireBoard(pair, 'mean input and output token units');
    const input = Math.round(value(pair[1], 0, Infinity) * 1e6);
    const tokens = Math.round(value(pair[2], 0, Infinity) * 1000);
    requireBoard(Number.isSafeInteger(input) && Number.isSafeInteger(tokens) && input > 0 && tokens > 0, 'mean token counts');
    return {
      model, harness, ...(marked ? { setting: 'Calibration solver' } : {}), score: percent(overall), tokens,
      preserveScorePrecision: true,
      metrics: { python: percent(py), typescript: percent(ts), javascript: percent(js), go: percent(go), rust: percent(rust), inputTokens: input },
    };
  });
  requireBoard(calibration === 1, 'calibration solver coverage');
  return unique(out, 6);
}

export default {
  benchmark: 'swe-need-bench', url, feed, harnesses: 'system',
  terms: 'FudanSELab publishes this comparison on the public SWE-Need-Bench dataset card.',
  headline: 'Each agent runs 101 tasks at pass@1. DeepSeek-V4.1-Flash-1017 also served as the calibration solver.',
  parts: { python: 'Python', typescript: 'TypeScript', javascript: 'JavaScript', go: 'Go', rust: 'Rust' },
  stats: { inputTokens: { name: 'Mean input tokens', unit: 'tokens', better: 'lower' } },
  exactMetrics: ['inputTokens'],
  async fetch() { return needRows(await fetchText(feed)); },
} satisfies Leaderboard;
