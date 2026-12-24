// WildlifeBench tests unaided species knowledge. Its JSON gives the equally weighted combined score, task breakdowns, confidence intervals and API usage.
import type { Leaderboard } from './types.ts';
import { fetchJson, today } from '../lib/util.ts';
import { wildlifeTables, type WildlifeData } from '../lib/boards/wildlife-knowledge.ts';

const FEED = "https://wildlifebench.org/data/wildlife-knowledge/results.json";
// These are the main results. The separate other_levels array includes lower reasoning runs.
const defaults = [
  ['google/gemini-4-neon', 'Gemini 4 Neon *', 'kaggle', 'high', 'gemini-4-neon'],
  ['openai/gpt-6.3-astra', 'OpenAI GPT-6.3 Astra *', 'kaggle', 'high', 'gpt-6-3-astra'],
  ['meta/muse-spark-1.3', 'Muse Spark 1.3', 'openrouter', 'max', 'muse-spark-1-3'],
  ['openai/gpt-6.1-sol', 'OpenAI GPT-6.1 Sol', 'openrouter', 'max', 'gpt-6-1-sol'],
  ['google/gemini-3.8-flash', 'Gemini 3.8 Flash *', 'kaggle', 'high', 'gemini-3-8-flash'],
  ['anthropic/claude-opus-5-5-default', 'Claude Opus 5.5 *', 'kaggle', 'high', 'claude-opus-5-5'],
  ['openai/gpt-6.2-sol', 'OpenAI GPT-6.2 Sol *', 'kaggle', 'high', 'gpt-6-2-sol'],
  ['google/gemini-4-argon', 'Gemini 4 Argon', 'openrouter', 'high', 'gemini-4-argon'],
  ['google/gemini-4-hydrogen', 'Gemini 4 Hydrogen *', 'kaggle', 'high', 'gemini-4-hydrogen'],
  ['x-ai/grok-4.7', 'Grok 4.7', 'openrouter', 'xhigh', 'grok-4-7'],
  ['anthropic/claude-sonnet-5-5-default', 'Claude Sonnet 5.5 *', 'kaggle', 'high', 'claude-sonnet-5-5'],
  ['google/gemini-3.1-flash-lite-preview', 'Gemini 3.1 Flash-Lite Preview *', 'kaggle', 'high', null],
  ['google/gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite *', 'kaggle', 'high', 'gemini-3-5-flash-lite'],
  ['openai/gpt-6-luna', 'OpenAI GPT-6 Luna *', 'kaggle', 'high', 'gpt-6-luna'],
  ['qwen/qwen3.8-2.4t-a95b', 'Qwen3.8 2.4T A95B', 'openrouter', 'xhigh', 'qwen3-8-2-4t-a95b'],
  ['mistralai/mistral-large-4-0', 'Mistral Large 4', 'openrouter', 'high', 'mistral-large-4'],
  ['anthropic/claude-haiku-5.5', 'Claude Haiku 5.5', 'openrouter', 'max', 'claude-haiku-5-5'],
  ['openai/gpt-5.4-nano-2026-03-17', 'OpenAI GPT-5.4 nano *', 'kaggle', 'high', 'gpt-5-4-nano'],
  ['openai/gpt-oss-120b', 'gpt-oss-120b *', 'kaggle', 'high', 'gpt-oss-120b'],
  ['google/gemma-4-31b-it', 'Gemma 4 31B *', 'kaggle', 'own', 'gemma-4-31b-it'],
  ['google/gemma-4-26b-a4b-it', 'Gemma 4 26B *', 'kaggle', 'own', 'gemma-4-26b-a4b'],
] as const;
const board: Leaderboard = {
  benchmark: "wildlifebench-wildlife-knowledge",
  url: "https://wildlifebench.org/wildlife-knowledge/",
  feed: FEED,
  terms: "The disclaimer describes research and informational use. I found no explicit redistribution license for the scores or a leaderboard update date. https://wildlifebench.org/disclaimer/ The robots file allows this feed for the importer.",
  aliasesOnly: true,
  aliases: Object.fromEntries(defaults.flatMap(([, name, , , id]) => id ? [[name, id]] : [])),
  parts: {"task1": "Taxonomy", "task2": "Existence", "task3": "Red List", "task4": "Native range", "task5": "Introduced range", "task6": "Checklists", "task7": "Common names", "task8": "Authority", "task9": "Invasive species", "task10": "Nomenclature", "P2.fictitious_detected": "Invented names rejected", "P2.real_recognised": "Real names accepted", "P2.red_list_balanced": "Mean accuracy across categories", "P7.standard_name": "Standard English name", "P3.recorded_alien": "Recorded as alien, invasive or not"},
  chart: {
    title: 'Cost and performance',
    note: 'Combined score against reported API cost per question, matching the Cost and performance scatter chart on WildlifeBench.',
    x: { key: 'cost', label: 'Cost per question', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Combined score', unit: '%', better: 'higher' },
  },
  async fetch() {
    return (await board.fetchWithTables!(name => board.aliases?.[name], today())).rows;
  },
  async fetchWithTables(resolve, retrieved) {
    const d = await fetchJson<WildlifeData>(FEED);
    if (d.schema !== 'wildlifebench.knowledge_evidence.v1' || d.models.length < defaults.length ||
        new Set(d.models.map(m => m.id)).size !== d.models.length || new Set(d.models.map(m => m.display_name)).size !== d.models.length ||
        !defaults.every(([id, name, route, effort]) => d.models.some(m =>
          m.id === id && m.display_name === name && m.route === route && m.reasoning === effort)))
      throw new Error('Missing or changed Wildlife Knowledge V1 results');
    const rows = d.models.map(m => {
      if (!m.id || !['kaggle', 'openrouter'].includes(m.route) || !['high', 'xhigh', 'max', 'own'].includes(m.reasoning) ||
          typeof m.open_weights !== 'boolean' || !Number.isFinite(m.cost_per_100_usd) || m.cost_per_100_usd < 0 ||
          !Number.isFinite(m.mean_output_tokens) || m.mean_output_tokens <= 0 ||
          [m.combined, ...Object.values(m.tasks), ...Object.values(m.parts)].some(({ value, low, high }) =>
            ![low, value, high].every(Number.isFinite) || low < 0 || low > value || value > high || high > 1))
        throw new Error('Invalid Wildlife Knowledge setting, usage or interval');
      const route = m.route === 'kaggle' ? 'Kaggle' : 'OpenRouter';
      const metrics: Record<string, number> = {};
      for (const [key,result] of [...Object.entries(m.tasks).map(([id,r]) => ['task'+id,r] as const), ...Object.entries(m.parts)]) {
        metrics[key] = 100 * result.value; metrics[key+'Low'] = 100 * result.low; metrics[key+'High'] = 100 * result.high;
      }
      const { value,low,high } = m.combined;
      if (!m.display_name || ![value,low,high,...Object.values(metrics)].every(Number.isFinite) || Object.keys(board.parts!).some(k => !(k in metrics))) throw new Error('Invalid wildlife score');
      return { model: m.display_name, score: value*100, low: low*100, high: high*100, trials: 1, setting: 'Zero-shot, single pass; ' + route + '; reasoning ' + m.reasoning,
        open: m.open_weights, cost: m.cost_per_100_usd / 100, tokens: m.mean_output_tokens, metrics };
    });
    return { rows, tables: { [board.benchmark]: wildlifeTables(d, resolve, FEED, retrieved) } };
  },
};
export default board;
