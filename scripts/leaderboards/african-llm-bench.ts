import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, count, numberIn, plainCsv, requireSummary } from '../lib/boards/public-result-tables.ts';

const feed = 'https://huggingface.co/datasets/victortimi/african-llm-bench/raw/main/leaderboard.csv';
const groups = { knowledge: 'Knowledge', reasoning: 'Reasoning', understanding: 'Understanding', translation: 'Translation', writing: 'Writing' };
const languages = { yo: 'Yorùbá', ig: 'Igbo', ha: 'Hausa', sw: 'Kiswahili', pcm: 'Nigerian Pidgin' };
const header = 'model,label,org,open_weights,thinking,rank,overall,overall_se,group,lang,score,se,cost_per_1k_answers_usd,no_answer_pct';

export function africanRows(text: string) {
  const systems = new Map<string, Map<string, string[]>>();
  for (const row of plainCsv(text, header)) {
    const [id, label, org, open, thinking, , , , group, language] = row;
    requireSummary(id && label && org && ['True', 'False'].includes(open) && ['True', 'False'].includes(thinking), 'Model metadata');
    requireSummary((group === 'all' || Object.hasOwn(groups, group)) &&
      (language === 'all' || Object.hasOwn(languages, language)), 'Africa group or language');
    if (!systems.has(id)) systems.set(id, new Map());
    const by = systems.get(id)!;
    const key = group + '/' + language;
    requireSummary(!by.has(key), 'Repeated model, group and language');
    by.set(key, row);
  }
  const rows: LeaderboardRow[] = [];
  for (const [id, by] of systems) {
    const o = by.get('all/all');
    requireSummary(o && o[6] === o[10] && o[7] === o[11], 'Overall and standard error');
    for (const r of by.values()) {
      requireSummary([1, 2, 3, 4, 5, 6, 7, 12, 13].every((i) => o[i] === r[i]), 'Inconsistent model metadata');
      if (r[11]) numberIn(r[11]);
    }
    if (id === 'nllb-200-3.3b') {
      // Its apparent overall score covers only translation.
      requireSummary(by.size === 14 && by.get('translation/all')?.[10] === o[6] &&
        ['knowledge', 'reasoning', 'understanding', 'writing'].every((g) => by.get(g + '/all')?.[10] === ''), 'NLLB scope');
      continue;
    }
    requireSummary(by.size === 33, 'Full benchmark matrix');
    const value = (group: string, language: string) => {
      const row = by.get(group + '/' + language);
      requireSummary(row, 'Missing group or language');
      return numberIn(row[10]);
    };
    const metrics: Record<string, number> = {
      publishedRank: count(o[5], systems.size), overallSE: numberIn(o[7]), noAnswer: numberIn(o[13]),
    };
    requireSummary(metrics.publishedRank >= 1, 'Rank');
    // The authors encode unpriced local runs as zero.
    const usd = numberIn(o[12], 0, Infinity);
    if (usd > 0) metrics.costPerThousand = usd;
    for (const key of Object.keys(groups)) {
      metrics[key] = value(key, 'all');
      for (const language of Object.keys(languages)) {
        if (language === 'pcm' && key !== 'understanding' && key !== 'writing') continue;
        value(key, language);
      }
    }
    for (const key of Object.keys(languages)) metrics[key] = value('all', key);
    rows.push({ model: o[1], score: value('all', 'all'), open: o[3] === 'True',
      setting: o[4] === 'True' ? 'Thinking' : 'No thinking', metrics, preserveScorePrecision: true });
  }
  return checked(rows, 20);
}

export default {
  benchmark: 'african-llm-bench',
  url: 'https://huggingface.co/datasets/victortimi/african-llm-bench', feed,
  terms: 'The authors publish this aggregate CSV with their public dataset.',
  headline: 'The overall score covers five groups and uses a 0–100 scale above chance. NLLB-200 has translation scores only.',
  parts: {
    ...Object.fromEntries(Object.entries(groups).map(([k, name]) => [k, { name, group: 'Task group' }])),
    ...Object.fromEntries(Object.entries(languages).map(([k, name]) => [k, { name, group: 'Language' }])),
  },
  stats: {
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower', note: 'The authors allow ties.' },
    overallSE: { name: 'Overall standard error', unit: 'score' },
    noAnswer: { name: 'No answer', unit: '%', better: 'lower' },
    costPerThousand: { name: 'Cost per 1,000 answers', unit: 'usd', better: 'lower',
      note: 'The authors use list prices for reported token usage. They give no price for local runs.' },
  },
  exactMetrics: ['costPerThousand', 'overallSE', 'noAnswer', ...Object.keys(groups), ...Object.keys(languages)],
  async fetch() { return africanRows(await fetchText(feed)); },
} satisfies Leaderboard;
