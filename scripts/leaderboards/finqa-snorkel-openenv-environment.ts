import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const page = 'https://snorkel.ai/blog/building-finqa-an-open-rl-environment-for-financial-reasoning-agents/';
// The article's Model/Score table links to the archived SnorkelFinance
// benchmark. Only the six figures below refer directly to FinQA.
const plots = {
  'Metrics': ['Step Error Free Rate', 'Efficient Tool Use', 'Model Correctness', 'Hallucination Rate'],
  'Per Tool Success Rates': ['get_descriptions', 'get_table_info', 'sql_query', 'calculator'],
  'API/Recursion/Completion': ['Recursion Success Rate', 'Completion Rate (LLM)', 'API Success Rate'],
};
const names = ['Claude/Opus-4.6', 'OpenAI/GPT-5.2'];

export function parseFinQA(html: string): LeaderboardRow[] {
  const title = /<div class="fq-h">FinQA ([^<]+?) for ([^<]+)<\/div>([\s\S]*?)<\/ul>/g;
  const series = [...html.matchAll(title)];
  if (series.length !== 6 || !html.includes('290 expert-curated') ||
      !html.includes('h-beyond-accuracy-multi-axis-evaluation')) throw Error('Missing FinQA figures');
  return names.map(model => {
    const values: Record<string, number> = {};
    for (const [name, keys] of Object.entries(plots)) {
      const panels = series.filter(r => r[1] === name && r[2] === model);
      if (panels.length !== 1) throw Error('Changed FinQA figure');
      const bars = [...panels[0][3].matchAll(/<li style="--v:([\d.]+)">([\s\S]*?)<\/li>/g)];
      if (bars.length !== keys.length) throw Error('Missing FinQA bar');
      bars.forEach((bar, i) => {
        const key = text((bar[2].match(/<span class="fq-l">([\s\S]+?)<\/span>/)?.[1] ?? '').replaceAll('<wbr>', ''));
        const value = Number(bar[2].match(/<b>(\d+(?:\.\d+)?)%<\/b>/)?.[1]);
        if (keys[i] !== key || !Number.isFinite(value) || value < 0 || value > 100 || value !== Number(bar[1]))
          throw Error('Bad FinQA label or bar value');
        values[key] = value;
      });
    }
    const { 'Model Correctness': score, ...metrics } = values;
    return { model, setting: 'FinQA OpenEnv', score, metrics };
  });
}
const board: Leaderboard = {
  benchmark: 'finqa-snorkel-openenv-environment',
  url: page + '#h-beyond-accuracy-multi-axis-evaluation', feed: page, static: 'paper',
  terms: 'Snorkel AI publishes these FinQA evaluation charts in its March 2026 research article.',
  headline: 'Model correctness measures whether the final answer matches the reference answer. Snorkel reports tool use and completion rates separately.',
  aliases: { 'Claude/Opus-4.6': 'claude-opus-4-6', 'OpenAI/GPT-5.2': 'gpt-5-2' },
  stats: {
    'Step Error Free Rate': { name: 'Steps without errors', unit: '%', better: 'higher' },
    'Efficient Tool Use': { name: 'Efficient tool use', unit: '%', better: 'higher' },
    'Hallucination Rate': { name: 'Hallucination rate', unit: '%', better: 'lower' },
    get_descriptions: { name: 'get_descriptions success rate', unit: '%', better: 'higher' },
    get_table_info: { name: 'get_table_info success rate', unit: '%', better: 'higher' },
    sql_query: { name: 'sql_query success rate', unit: '%', better: 'higher' },
    calculator: { name: 'Calculator success rate', unit: '%', better: 'higher' },
    'Recursion Success Rate': { name: 'Recursion success rate', unit: '%', better: 'higher' },
    'Completion Rate (LLM)': { name: 'Model completion rate', unit: '%', better: 'higher' },
    'API Success Rate': { name: 'API success rate', unit: '%', better: 'higher' },
  },
  async fetch() { return parseFinQA(await fetchText(page, {}, 1)); },
};
export default board;
