// The project table lists named products alongside zero-shot and Google Search baselines.
import type { BoardStat, Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { nextFlight, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { percentage, resultRows } from '../lib/boards/official-table-columns.ts';

const url = 'https://bear-cubs.github.io/';
type Details = { category: string; model: string; accuracy: { all: string; text_only: string; multimodal: string };
  answer_label: Record<string, string>; average_time: Record<string, string> };

// Read the data behind the page's Answer label and Average time controls as JSON only.
function details(html: string) {
  const found: Details[][] = [];
  function visit(value: unknown): void {
    if (!value || typeof value !== 'object') return;
    if ('data' in value && Array.isArray(value.data) && value.data.length &&
        value.data.every(r => r?.answer_label && r.accuracy && r.average_time)) found.push(value.data);
    else for (const child of Object.values(value)) visit(child);
  }
  for (const line of nextFlight(html).split('\n')) {
    if (line.startsWith('0:') && line.includes('answer_label')) visit(JSON.parse(line.slice(2)));
  }
  if (found.length !== 1) throw new Error('BearCubs: expected one expanded table');
  return found[0];
}

function duration(value: string) {
  if (value === '---') return null;
  const duration = /^(\d+):([0-5]\d)$/.exec(value);
  if (!duration) throw new Error('BearCubs: malformed average time');
  return Number(duration[1]) * 60 + Number(duration[2]);
}

// https://arxiv.org/abs/2503.07919, Tables 2, 9 and 10. Each row contains the
// matching live values, all-question source counts, text and multimodal details
// and, for R1, the separate reproducibility experiment. All times are seconds.
// Table 9 prints 16.58 for ChatGPT Agent. Reading it as 16:58 recovers the
// published overall 25:55 from one text response (43:49) and two multimodal.
const original = new Map<string, (number | null)[][]>(Object.entries({
  'GPT-4o zero-shot': [[2.7,5.4,0.0,3,53,55,0,null,null,null],[null,null,null],[3,30,23,0,null,null,null,null,null,null],[0,23,32,0,null,null,null,null,null,null]],
  'DeepSeek R1 zero-shot': [[8.1,10.7,5.5,9,82,19,1,null,null,null],[null,null,null],[6,38,12,0,null,null,null,null,null,null],[3,44,7,1,null,null,null,null,null,null],[7.2,5.4,5.4,5.4,0.8]],
  'GPT-4o + Google Search': [[0.0,0.0,0.0,0,4,0,107,null,null,null],[0,0,0],[0,4,0,52,null,null,null,0,0,0],[0,0,0,55,null,null,null,0,0,0]],
  'DeepSeek R1 + Google Search': [[1.8,3.6,0.0,2,16,0,93,null,null,null],[1,0,1],[2,8,0,46,null,null,null,1,0,1],[0,8,0,47,null,null,null,0,0,0],[1.8,0.9,2.7,2.7,0.7]],
  'Perplexity sonar-pro': [[5.4,8.9,1.8,6,30,58,17,null,null,null],[2,4,0],[5,19,26,6,null,null,null,1,4,0],[1,11,32,11,null,null,null,1,0,0]],
  'Grok3 DeepSearch': [[11.7,21.4,1.8,13,95,2,1,69,84,125],[3,8,2],[12,42,2,0,67,90,null,2,8,2],[1,53,0,1,85,80,null,1,0,0]],
  'OpenAI Deep Research': [[36.0,60.7,10.9,40,69,1,1,277,540,238],[5,25,10],[34,21,0,1,252,512,null,0,24,10],[6,48,1,0,418,552,238,5,1,0]],
  'Google Deep Research': [[23.4,42.9,3.6,26,39,46,0,261,240,279],[1,25,0],[24,13,19,0,262,253,313,0,24,0],[2,26,27,0,255,233,256,1,1,0]],
  'Convergence AI Proxy': [[12.6,16.1,9.1,14,44,34,19,112,161,324],[0,13,1],[9,26,14,7,125,156,251,0,8,1],[5,18,20,12,89,168,642,0,5,0]],
  'Anthropic Computer Use': [[14.4,19.6,9.1,16,22,73,0,144,155,215],[0,14,2],[11,12,33,0,169,147,201,0,9,2],[5,10,40,0,89,165,227,0,5,0]],
  'OpenAI Operator': [[23.4,33.9,12.7,26,43,13,29,179,238,486],[1,24,1],[19,24,3,10,193,231,444,0,18,1],[7,19,10,19,141,246,499,1,6,0]],
  'ChatGPT Agent': [[65.8,76.8,54.5,73,30,3,5,556,974,1555],[1,72,0],[43,10,1,2,389,726,2629,0,43,0],[30,20,2,3,795,1099,1018,1,29,0]],
}));

const keys = ['correct', 'wrong', 'uncertain', 'none', 'timeCorrect', 'timeWrong', 'timeUncertain',
  'ungrounded', 'primary', 'secondary'];
const stats: Record<string, BoardStat> = {};
for (const [prefix, group] of [['', 'All'], ['text_', 'Text only'], ['mm_', 'Multimodal']]) {
  const labels = ['Correct', 'Wrong', 'Uncertain', 'No answer', 'Average time when correct',
    'Average time when wrong', 'Average time when uncertain', 'Correct without a source',
    'Correct with a primary source', 'Correct with a secondary source'];
  keys.forEach((key, i) => {
    stats[prefix + key] = { name: group + ' · ' + labels[i], unit: key.startsWith('time') ? 'seconds' : 'count' };
  });
}
const repeats = ['run1', 'run2', 'run3', 'run4', 'runSD'];
for (const [i, key] of repeats.entries()) {
  stats[key] = { name: 'Reproducibility · ' + (i === 4 ? 'accuracy standard deviation' : 'accuracy on run ' + (i + 1)),
    unit: '%', note: 'The authors ran a separate four-trial experiment across Fireworks AI and OpenRouter in Table 10.' };
}

const board: Leaderboard = {
  benchmark: 'bearcubs', url, feed: url,
  terms: 'The project publishes aggregate accuracy publicly and restricts access to gold answers, which the importer does not use.',
  headline: 'Accuracy on 111 questions. Tables 9 and 10 add results by question type, sources of correct answers and a separate repeatability test.',
  aliases: { 'Perplexity sonar-pro': 'sonar-pro', 'GPT-4o-2024-11-20': 'gpt-4o-nov-2024' },
  parts: { text: 'Text Only', multimodal: 'Multimodal' }, stats,
  async fetch() {
    const html = await fetchText(url);
    const data = tables(html).map(t => t.map(row => row.map(c => c.text)));
    const accuracy = data.filter(t => t[0]?.join('|') === '||Accuracy').map(t => t.slice(1));
    const runs = resultRows(accuracy, 'Category|Model|All|Text Only|Multimodal');
    const expanded = details(html);
    if (runs.length !== expanded.length) throw new Error('BearCubs: inconsistent table lengths');
    return checkedRows(runs.filter(([category]) => category !== 'Human').map(([category, label, all, text, mm]) => {
      const matches = expanded.filter(r => r.model === label && r.category === category);
      if (matches.length !== 1) throw new Error('BearCubs: missing or duplicate expanded run');
      const { accuracy: a, answer_label: counts, average_time: times } = matches[0];
      if (all !== a.all || text !== a.text_only || mm !== a.multimodal) throw new Error('BearCubs: accuracy mismatch');
      const score = percentage(all);
      const metrics: Record<string, number> = { text: percentage(text), multimodal: percentage(mm) };
      const labels = keys.slice(0, 4).map(key => {
        if (typeof counts[key] !== 'string' || !/^\d+$/.test(counts[key])) throw new Error('BearCubs: invalid answer count');
        return Number(counts[key]);
      });
      const durations = keys.slice(0, 3).map(key => duration(times[key]));
      const answers = [score, metrics.text, metrics.multimodal].map((percent, i) => {
        const total = [111, 56, 55][i];
        const n = Math.round(percent * total / 100);
        if (Math.abs(n * 100 / total - percent) > 0.050001) throw new Error('BearCubs: inconsistent percentage');
        return n;
      });
      if (labels.reduce((a, b) => a + b) !== 111 || labels[0] !== answers[0] || answers[0] !== answers[1] + answers[2]) {
        throw new Error('BearCubs: inconsistent answer counts');
      }
      function append(prefix: string, columns: string[], values: (number | null)[]) {
        if (columns.length !== values.length) throw new Error('BearCubs: invalid column count');
        values.forEach((n, i) => { if (n !== null) metrics[prefix + columns[i]] = n; });
      }
      append('', keys.slice(0, 7), [...labels, ...durations]);
      const supplement = original.get(label);
      const published = supplement && JSON.stringify(supplement[0]) === JSON.stringify([score, metrics.text, metrics.multimodal, ...labels, ...durations]);
      if (published) {
        append('', keys.slice(7), supplement[1]);
        append('text_', keys, supplement[2]);
        append('mm_', keys, supplement[3]);
        if (supplement[4]) append('', repeats, supplement[4]);
      }
      const baseline = category === 'LLM baselines' && /^(.*?) (zero-shot|\+ Google Search)$/.exec(label);
      // Google Deep Research is a different product from OpenAI deep research.
      // Operator's web product score must not credit the underlying CUA model.
      const model = label === 'Google Deep Research' ? 'Google Deep Research (snapshot unspecified)'
        : label === 'OpenAI Operator' ? 'OpenAI Operator (web product)'
        : published && baseline && baseline[1] === 'GPT-4o' ? 'GPT-4o-2024-11-20'
        : guardFrontierSnapshot(baseline ? baseline[1] : label);
      const setting = baseline ? category + ', ' + baseline[2] : category;
      return { model, setting, score, metrics };
    }), 12, 'BearCubs');
  },
};
export default board;
