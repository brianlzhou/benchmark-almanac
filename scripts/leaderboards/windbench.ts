import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

// The site's downloadable results table gives more precise token counts than
// the printed results. Paper Table 5 identifies the inference configurations.
const feed = 'https://raw.githubusercontent.com/TTANDDD/WindBench/main/assets/windbench_results.csv';
const settings = new Map([
  ['Claude Opus 5.5', 'max'], ['GPT-6.1-Sol', 'xhigh'], ['Kimi-K3.1-Pro', 'max'], ['Qwen3.8-Max', 'xhigh'],
  ['DeepSeek-V4.1-Flash', 'max'], ['Grok 4.7', 'high'], ['GLM-5.3', 'max'],
  ['Qwen3.5-9B', 'thinking'], ['Qwen3.5-4B', 'thinking'], ['Qwen3-8B', 'thinking'],
]);
const topics = {
  wind_resource_siting: 'Wind resource and siting', turbine_system_loads: 'Turbine systems and loads',
  blade_aerodynamics: 'Blade aerodynamics', drivetrain: 'Drivetrain', control_pitch_yaw: 'Control, pitch and yaw',
  tower_foundation: 'Tower and foundation', grid_connection_power_quality: 'Grid connection and power quality',
  om_diagnostics: 'Operations, maintenance and diagnostics', plant_economics: 'Plant economics',
  environment_ecology: 'Environment and ecology',
};
const parts: Record<string, BoardPart> = {
  calculation_pct: { name: 'Calculation', group: 'Question type', note: '875 questions with numerical answers.' },
  choice_pct: { name: 'Choice', group: 'Question type', note: '125 questions scored by an exact match to the set of correct choices.' },
};
for (const [key, name] of Object.entries(topics)) parts[key] = { name, group: 'Subject' };
const stats: Record<string, BoardStat> = {
  median_tokens: { name: 'Median output length', unit: 'tokens' },
  p90_tokens: { name: '90th percentile output length', unit: 'tokens' },
  wrong_to_correct_ratio: {
    name: 'Incorrect to correct length ratio', unit: 'score',
    note: 'The authors compare median output lengths within difficulty groups and weight the ratios across eligible groups.',
  },
  condition_or_per_doubling: {
    name: 'Odds ratio per doubling of conditions', unit: 'score',
    note: 'The authors estimate how the odds of a correct calculation change when the number of given conditions doubles, adjusting for subject.',
  },
};
const header = ['model', 'category', 'overall_pct', 'ci_low_pct', 'ci_high_pct', 'calculation_pct', 'choice_pct',
  'median_tokens', 'mean_tokens', 'p90_tokens', 'wrong_to_correct_ratio', 'condition_or_per_doubling', ...Object.keys(topics)];
function number(raw: string, max = Infinity) {
  if (!/^\d+(?:\.\d+)?$/.test(raw) || !Number.isFinite(Number(raw)) || Number(raw) > max) {
    throw new Error('Invalid WindBench value');
  }
  return Number(raw);
}
export function windResults(csv: string): LeaderboardRow[] {
  const records = parseCsv(csv);
  if (csv.split(/\r?\n/, 1)[0] !== header.join(',') || new Set(records.map(r => r.model)).size !== records.length ||
      ![...settings.keys()].every(name => records.some(r => r.model === name))) throw new Error('Changed WindBench table');
  return records.map(r => {
    const setting = settings.get(r.model);
    if (!r.model.trim() || r.model !== r.model.trim() ||
        !['Frontier', 'Small open-source'].includes(r.category) ||
        (setting && (setting === 'thinking') !== (r.category === 'Small open-source'))) throw new Error('Check WindBench model groups');
    const score = number(r.overall_pct, 100), low = number(r.ci_low_pct, 100), high = number(r.ci_high_pct, 100);
    if (low > score || score > high) throw new Error('Invalid WindBench confidence interval');
    const metrics: Record<string, number> = {};
    for (const key of Object.keys(parts)) metrics[key] = number(r[key], 100);
    // There are 875 calculations, 125 choice questions, and 100 items per
    // subject. The CSV rounds each format to one decimal place.
    const formats = (7 * metrics.calculation_pct + metrics.choice_pct) / 8;
    const subjects = Object.keys(topics).reduce((sum, k) => sum + metrics[k], 0);
    if (Math.abs(formats - score) > 0.050001 || Math.abs(subjects - 10 * score) > 1e-6) {
      throw new Error('Inconsistent WindBench breakdown');
    }
    metrics.condition_or_per_doubling = number(r.condition_or_per_doubling);
    if (r.wrong_to_correct_ratio) metrics.wrong_to_correct_ratio = number(r.wrong_to_correct_ratio);
    let tokens: number | undefined;
    if (r.median_tokens || r.mean_tokens || r.p90_tokens) {
      tokens = number(r.mean_tokens);
      metrics.median_tokens = number(r.median_tokens);
      metrics.p90_tokens = number(r.p90_tokens);
      if (![tokens, metrics.median_tokens, metrics.p90_tokens].every(v => Number.isSafeInteger(v) && v > 0) ||
          metrics.median_tokens > metrics.p90_tokens) throw new Error('Invalid WindBench output lengths');
    } else if (r.model !== 'GPT-6.1-Sol' && setting) throw new Error('Missing WindBench output lengths');
    const unspecified = r.model === 'DeepSeek-V4.1-Flash' || r.model === 'Qwen3.8-Max';
    return { model: r.model + (unspecified ? ' (snapshot unspecified)' : ''), score, low, high, setting, metrics, tokens };
  });
}
const board: Leaderboard = {
  benchmark: 'windbench', url: 'https://ttanddd.github.io/WindBench/#results', feed,
  terms: 'The WindBench authors publish the evaluation tables under CC BY 4.0 in TTANDDD/WindBench.',
  headline: 'Accuracy on all 1,000 questions, with 95% bootstrap intervals. The three local models used a 32,768-token limit for the output length analysis.',
  parts, stats, exactMetrics: [...Object.keys(stats), ...Object.keys(parts)],
  fetch: async () => windResults(await fetchText(feed)),
};
export default board;
