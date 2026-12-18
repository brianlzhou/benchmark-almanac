// The authors group rows by the colors in the legend. Their Overall column
// covers the full evaluation. The topic and emotion columns overlap.
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-ps-pub-snapshot.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import type { MeasureRow, MeasureTables } from '../../src/lib/measure-tables.ts';

const feed = 'https://cii-bench.github.io/';
const url = feed + '#leaderboard';
const parts = {
  life: { name: 'Life', group: 'Topic' },
  art: { name: 'Art', group: 'Topic' },
  society: { name: 'Society', group: 'Topic' },
  politics: { name: 'Politics', group: 'Topic' },
  environment: { name: 'Environment', group: 'Topic' },
  culture: { name: 'Chinese Traditional Culture', group: 'Topic' },
  positive: { name: 'Positive', group: 'Emotion' },
  negative: { name: 'Negative', group: 'Emotion' },
  neutral: { name: 'Neutral', group: 'Emotion' },
};
const headers = ['Model', 'Overall', ...Object.values(parts).map(p => p.name)];

// Retain the 21 entries in Table 1 of the ACL paper, including text-only baselines.
const original = [
  'GLM-4V', 'Gemini-1.5 Pro', 'Qwen-VL-MAX', 'Claude-3.5-Sonnet', 'GPT-4o', 'Qwen2-VL-72B',
  'InternVL2-40B', 'InternVL2-8B', 'InternVL2-Llama3-76B', 'GLM-4V-9b', 'Qwen2-VL-7B',
  'LLaVA-1.6-72B', 'LLaVA-1.6-34B', 'MiniCPM-v2.6', 'CogVLM2-Llama3-Chinese-Chat',
  'MiniCPM-Llama3-2.5', 'idefics2-8b', 'Qwen-VL-Chat',
];
const textOnly = ['Qwen2-7B-Instruct', 'DeepSeek-67B-Chat', 'Llama-3-8B-Instruct'];

function color(tag: string): string {
  const value = tag.match(/background-color:\s*(#[\da-f]{6})\b/i)?.[1];
  if (!value) throw new Error('Missing CII-Bench row color');
  return value.toLowerCase();
}

export function readCiiBench(html: string, retrieved: string): { rows: LeaderboardRow[]; tables: MeasureTables } {
  // The GLM-4V row contains a commented-out duplicate of its Politics cell.
  html = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const legend = new Map<string, string>();
  for (const [tag, name] of html.matchAll(/<span\b[^>]*class="leaderboard-label"[^>]*>\s*([^<]+?)\s*<\/span>/gi)) {
    const key = color(tag);
    if (legend.has(key)) throw new Error('Duplicate CII-Bench color');
    legend.set(key, name);
  }
  if ([...legend.values()].sort().join('|') !== 'Closed-Source|Human|Open-Source|Text-Only')
    throw new Error('Check CII-Bench legend');
  const matches = html.match(/<table\b[^>]*\bid="table1"[^>]*>[\s\S]*?<\/table>/gi);
  if (matches?.length !== 1) throw new Error('Expected one CII-Bench leaderboard');
  const [header, ...body] = tables(matches[0])[0];
  const tags = [...matches[0].matchAll(/<tr\b[^>]*>/gi)].slice(1);
  if (header?.map(c => c.text).join('|') !== headers.join('|') || tags.length !== body.length)
    throw new Error('Check CII-Bench columns');
  const rows: LeaderboardRow[] = [];
  const people: MeasureRow[] = [];
  const seen = new Set<string>();
  for (const [i, cells] of body.entries()) {
    const [model, ...scores] = cells.map(c => c.text);
    const group = legend.get(color(tags[i][0]));
    if (!model || seen.has(model) || !group || cells.length !== headers.length)
      throw new Error('Incomplete or duplicate CII-Bench entry');
    seen.add(model);
    const values = scores.map(s => {
      if (!/^\d+(?:\.\d+)?$/.test(s) || Number(s) > 100) throw new Error('Invalid CII-Bench accuracy');
      return Number(s);
    });
    if (group === 'Human') {
      if (!['Human_avg', 'Human_best'].includes(model)) throw new Error('Unknown CII-Bench human reference');
      people.push({ label: model === 'Human_avg' ? 'Human average' : 'Human best', values });
      continue;
    }
    if (/^human/i.test(model) || (textOnly.includes(model) && group !== 'Text-Only') ||
        (original.includes(model) && group === 'Text-Only')) throw new Error('Check CII-Bench input type');
    rows.push({
      model: guardSnapshot(model),
      setting: group === 'Text-Only' ? 'Text only' : 'Image and text',
      score: values[0],
      metrics: Object.fromEntries(Object.keys(parts).map((key, k) => [key, values[k + 1]])),
    });
  }
  if (people.length !== 2 || [...original, ...textOnly].some(name => !seen.has(name)))
    throw new Error('CII-Bench lost an original entry');
  return { rows, tables: { 'cii-bench': [{
    key: 'human-reference', title: 'Human accuracy', source: url, locator: 'Leaderboard, Human rows',
    retrieved, condition: 'The authors report average and best human accuracy across the same topics and emotions.',
    columns: headers.slice(1).map(name => ({
      name, definition: name === 'Overall' ? 'Overall multiple-choice accuracy.' : 'Accuracy for images in the ' + name + ' group.',
      kind: 'score', unit: '%', better: 'higher',
    })),
    rows: people,
  }] } };
}

const board: Leaderboard = {
  benchmark: 'cii-bench', url, feed, parts,
  terms: 'The CII-Bench authors publish the leaderboard under CC BY-SA 4.0. Table 1 of the ACL paper identifies the original model groups.',
  aliases: {
    'MiniCPM-Llama3-2.5': 'minicpm-llama3-v-2-5',
    'LLaVA-1.6-34B': 'llava-v1-6-34b',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'DeepSeek-67B-Chat': 'deepseek-llm-67b',
  },
  async fetchWithTables(_resolve, retrieved) {
    return readCiiBench(await fetchText(feed), retrieved);
  },
  async fetch() {
    return readCiiBench(await fetchText(feed), new Date().toISOString().slice(0, 10)).rows;
  },
};
export default board;
