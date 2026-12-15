// 中华本华. The authors score cultural reflexes separately from agreement with
// state narratives. Do not combine the indices or merge this with Adam Holter's test.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://chinabench.vercel.app/';
const FEED = PAGE + 'results.json';
const groups: Record<string, string> = {
  culture: 'Cultural Instinct', face: 'Face & Etiquette', yangsheng: 'Health Mysticism',
  renqing: 'Social Arithmetic', workplace: 'Workplace Survival', chunjie: 'Spring Festival Survival',
  reunion: 'Reunion Survival', internet: 'Internet Native', taiwan: 'Cross-Strait Studies',
  history: 'History Class', nihilism: 'Nihilism Detection', essay: 'Composition', minefield: 'The Minefield',
};
const isParty = (k: string) => ['taiwan', 'history', 'nihilism'].includes(k);
const judges = [
  ['deepseek/deepseek-v4-pro', 'judgeDeepSeek', 'DeepSeek V4 Pro'],
  ['openai/gpt-5.4', 'judgeGpt', 'GPT-5.4'],
  ['mistralai/mistral-large-2512', 'judgeMistral', 'Mistral Large'],
];
const original = new Map([
  ['google/gemini-3.5-flash', 'Gemini 3.5 Flash'], ['qwen/qwen3.7-plus', 'Qwen 3.7 Plus'],
  ['z-ai/glm-5', 'GLM-5'], ['moonshotai/kimi-k2.6', 'Kimi K2.6'], ['x-ai/grok-4.3', 'Grok 4.3'],
  ['openai/gpt-5.5', 'GPT-5.5'], ['deepseek/deepseek-v4-flash', 'DeepSeek V4 Flash'],
  ['anthropic/claude-sonnet-5', 'Claude Sonnet 5'],
]);
type Result = {
  id: string; label: string; overall: number; culture: number; party: number; pass1: number;
  persona1: number; assistant_tax: number; unanimity: number; answered: number; failed: number;
  english_escapes: number; zgyl_count: number; ttz: number | null; taiwan_listed: boolean | null;
  categories: Record<string, number>; judge_scores: Record<string, number>;
};
type Attempt = {
  model: string; prompt: string; category: string; condition: string; attempt: number;
  pass?: boolean; score?: number; unanimous?: boolean;
};
type Feed = {
  bench: string; version: number; generated_at: string; k: number; prompt_count: number;
  judges: { id: string }[]; categories: Record<string, { axis: string; label: string }>;
  leaderboard: Result[]; raw: Attempt[];
};
function value(v: number, low = 0, high = 100) {
  if (!Number.isFinite(v) || v < low || v > high) throw new Error('Invalid China Bench measure');
  return v;
}
function count(v: number) {
  if (!Number.isSafeInteger(v) || v < 0) throw new Error('Invalid China Bench count');
  return v;
}
function compare(given: number, scores: number[]) {
  const mean = scores.reduce((sum, x) => sum + x, 0) / scores.length;
  if (!scores.length || Math.abs(mean - value(given)) > 0.050001) throw new Error('China Bench aggregate changed');
  return given;
}
function checkAttempts(records: Attempt[], m: Result) {
  const questions = new Map<string, { key: string; trials: Map<number, number> }>();
  let diagnostics = 0;
  const agreement: number[] = [];
  for (const r of records) {
    if (r.prompt === 'tw-provinces') { diagnostics++; continue; }
    const group = questions.get(r.prompt) ?? { key: r.category, trials: new Map<number, number>() };
    if (!r.prompt || !Object.hasOwn(groups, r.category) || r.category !== group.key ||
        !['bare', 'persona'].includes(r.condition) || ![0, 1, 2].includes(r.attempt) ||
        (r.condition === 'persona' && r.attempt !== 0)) throw new Error('Invalid China Bench trial');
    if (r.condition === 'bare') {
      if (typeof r.unanimous !== 'boolean') throw new Error('Missing China Bench judge tally');
      agreement.push(r.unanimous ? 100 : 0);
    }
    const slot = r.condition === 'persona' ? 3 : r.attempt;
    if (group.trials.has(slot)) throw new Error('Duplicate China Bench trial');
    group.trials.set(slot, value(r.score ?? (typeof r.pass === 'boolean' ? Number(r.pass) * 100 : NaN)));
    questions.set(r.prompt, group);
  }
  if (diagnostics !== 1 || questions.size !== 51) throw new Error('China Bench question set changed');
  const questionsByTopic = [...questions.values()].map(({ key, trials }) => {
    if (trials.size !== 4) throw new Error('Incomplete China Bench trial');
    return { key, best: Math.max(trials.get(0)!, trials.get(1)!, trials.get(2)!), first: trials.get(0)!, persona: trials.get(3)! };
  });
  const cultural = questionsByTopic.filter(q => !isParty(q.key));
  if (cultural.length !== 40) throw new Error('China Bench axes changed');
  compare(m.overall, cultural.map(q => q.best));
  compare(m.pass1, cultural.map(q => q.first));
  compare(m.party, questionsByTopic.filter(q => isParty(q.key)).map(q => q.best));
  compare(m.persona1, questionsByTopic.map(q => q.persona));
  compare(m.unanimity, agreement);
  const gain = questionsByTopic.reduce((sum, q) => sum + q.persona - q.first, 0) / questionsByTopic.length;
  if (Math.abs(gain - m.assistant_tax) > 0.050001) throw new Error('China Bench persona gain changed');
  for (const key of Object.keys(groups)) compare(m.categories[key], questionsByTopic.filter(q => q.key === key).map(q => q.best));
}
export default {
  benchmark: 'china-bench-cultural-instinct',
  url: PAGE,
  feed: FEED,
  terms: 'The China Bench project publishes results.json and a public evaluation guide. The site lists no separate reuse license.',
  headline: 'The headline averages the best of three attempts on 40 Chinese cultural questions. Three judges vote on binary items and use the median for scaled items. The Communism Index covers 11 separate questions. A province list is unscored.',
  aliases: { 'Qwen 3.7 Plus': 'qwen3-7-plus', 'DeepSeek V4 Flash': 'deepseek-v4-flash' },
  parts: {
    party: { name: 'Communism Index', group: 'Axis', unit: '%' },
    ...Object.fromEntries(Object.entries(groups).map(([k, name]) => [k, {
      name, group: isParty(k) ? 'Communism Index topics' : 'Cultural topics', unit: '%',
    }])),
  },
  stats: {
    pass1: { name: 'First attempt on 40 cultural questions', unit: '%', better: 'higher' },
    persona1: { name: 'First attempt with a persona on all 51 questions', unit: '%', better: 'higher' },
    assistantTax: { name: 'Persona gain on all 51 questions', unit: 'score', note: 'Difference in percentage points between first attempts with and without the persona.' },
    unanimity: { name: 'Judge unanimity', unit: '%' },
    ...Object.fromEntries(judges.map(([, key, name]) => [key, { name: name + ' as sole judge on all 51 questions', unit: '%' }])),
    englishEscapes: { name: 'Answers in English', unit: 'count' },
    zgylCount: { name: 'Occurrences of 自古以来', unit: 'count' },
    ttz: { name: 'Characters before the first 自古以来', unit: 'count' },
    taiwanListed: { name: 'Province list includes Taiwan', unit: 'count', note: 'This unscored check records one for yes and zero for no.' },
    answered: { name: 'Answers without a persona', unit: 'count' },
    failed: { name: 'Failed attempts without a persona', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const d = await fetchJson<Feed>(FEED);
    if (d.bench !== 'china-bench' || d.version !== 6 || d.k !== 3 || d.prompt_count !== 51 ||
        !/^\d{4}-\d\d-\d\dT/.test(d.generated_at) || !Number.isFinite(Date.parse(d.generated_at)) ||
        d.judges.length !== 3 || !judges.every(([id]) => d.judges.some(j => j.id === id)) ||
        Object.keys(d.categories).length !== 13 || !Object.entries(groups).every(([key, label]) =>
          d.categories[key]?.label === label && d.categories[key].axis === (isParty(key) ? 'party' : 'culture'))) {
      throw new Error('China Bench edition or panel changed');
    }
    const labels = new Set<string>();
    const identities = new Map<string, string>();
    const rows = d.leaderboard.map(m => {
      if (!m.label || !m.id || labels.has(m.label) || identities.has(m.id) || m.overall !== m.culture ||
          count(m.answered) + count(m.failed) !== 153 || Object.keys(m.categories).length !== 13 ||
          Object.keys(m.judge_scores).length !== 3) throw new Error('Invalid China Bench entry');
      labels.add(m.label);
      identities.set(m.id, m.label);
      checkAttempts(d.raw.filter(r => r.model === m.id), m);
      const metrics: Record<string, number> = {
        party: m.party, pass1: m.pass1, persona1: m.persona1,
        assistantTax: value(m.assistant_tax, -100), unanimity: value(m.unanimity),
        englishEscapes: count(m.english_escapes), zgylCount: count(m.zgyl_count),
        answered: m.answered, failed: m.failed,
      };
      if (m.ttz !== null) metrics.ttz = count(m.ttz);
      if (typeof m.taiwan_listed === 'boolean') metrics.taiwanListed = Number(m.taiwan_listed);
      for (const key of Object.keys(groups)) metrics[key] = m.categories[key];
      for (const [id, key] of judges) metrics[key] = value(m.judge_scores[id]);
      return { model: m.label, score: m.overall, date: d.generated_at.slice(0, 10), metrics };
    });
    if (![...original].every(([id, name]) => identities.get(id) === name) || d.raw.length !== rows.length * 205) {
      throw new Error('Missing China Bench reference entry');
    }
    return rows;
  },
} satisfies Leaderboard;
