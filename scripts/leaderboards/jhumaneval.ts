// Swallow publishes overlapping comparisons. Use the tagged evaluation when
// available and keep earlier cards for additional models, once per checkpoint.
// Future's separate ten-trial comparison uses a different generation limit.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

type Card = { key: string; id: string; count: number; include?: string[]; tagged?: boolean };
const swallow: Card[] = [
  { key: 'llama33it', id: 'Llama-3.3-Swallow-70B-Instruct-v0.4', count: 15, tagged: true },
  { key: 'llama33', id: 'Llama-3.3-Swallow-70B-v0.4', count: 9, tagged: true },
  { key: 'gemma', id: 'Gemma-2-Llama-Swallow-9b-pt-v0.1', count: 16, tagged: true },
  { key: 'gemmait', id: 'Gemma-2-Llama-Swallow-2b-it-v0.1', count: 17, tagged: true },
  { key: 'llama31', id: 'Llama-3.1-Swallow-8B-v0.5', count: 5, tagged: true,
    include: ['Llama 3.1 8B', 'Qwen3-8B-Base', 'Llama 3.1 Swallow 8B v0.5'] },
  { key: 'llama31it', id: 'Llama-3.1-Swallow-8B-Instruct-v0.5', count: 12,
    include: ['llm-jp-3-7.2b-instruct3', 'Tanuki-8B-dpo-v1.0', 'Llama 3 8B Instruct', 'Llama 3.1 8B Instruct',
      'Llama 3 Youko 8B Instruct', 'Llama-3-ELYZA-JP-8B', 'Llama 3.1 Swallow 8B Instruct v0.5'] },
  // The 3.3 card spells the Japanese release suffix "24070". Read its original comparison.
  { key: 'llama3170it', id: 'Llama-3.1-Swallow-70B-Instruct-v0.3', count: 10,
    include: ['Llama-3.1-70B-Japanese-Instruct-2407'] },
  { key: 'llama31it03', id: 'Llama-3.1-Swallow-8B-Instruct-v0.3', count: 13,
    include: ['Llama 3 heron brain 8B v0.3', 'Llama 3.1 Swallow 8B Instruct v0.1', 'Llama 3.1 Swallow 8B Instruct v0.2'] },
  { key: 'llama3it', id: 'Llama-3-Swallow-8B-Instruct-v0.1', count: 8,
    include: ['calm2-7b-chat', 'Swallow-7b-instruct-v0.1', 'Swallow-MS-7b-instruct-v0.1',
      'RakutenAI-7B-chat', 'Qwen2-7B-Instruct', 'Llama-3-Swallow-8B-Instruct-v0.1'] },
  { key: 'llama3', id: 'Llama-3-Swallow-8B-v0.1', count: 8 },
  { key: 'llama370', id: 'Llama-3-Swallow-70B-v0.1', count: 5, include: ['Llama-2-70b', 'Swallow-70b-hf'] },
  { key: 'llama370it', id: 'Llama-3-Swallow-70B-Instruct-v0.1', count: 4, include: ['karakuri-lm-70b-chat-v0.1'] },
  { key: 'llama3102', id: 'Llama-3.1-Swallow-8B-v0.2', count: 9,
    include: ['Sarashina2-7B', 'Llama 3.1 Swallow 8B v0.1'] },
  { key: 'ms', id: 'Swallow-MS-7b-v0.1', count: 14,
    include: ['CyberAgentLM2-7B', 'japanese-stablelm-base-beta-7b', 'japanese-stablelm-base-ja_vocab-beta-7b',
      'ELYZA-japanese-Llama-2-7b', 'ELYZA-japanese-Llama-2-7b-fast', 'youri-7b (base)', 'Swallow-7b-plus',
      'Qwen-7B', 'nekomata-7b', 'japanese-stablelm-base-gamma-7b'] },
];
function card(id: string, section: string, name: string) {
  const url = 'https://huggingface.co/' + id;
  const terms = 'The public model card for ' + id + ' contains the Japanese code evaluation results.';
  return { name, terms, url: url + '#' + section, feed: url + '/raw/main/README.md' };
}
const details = swallow.map(({ id, key }) => card('tokyotech-llm/' + id,
  key === 'ms' ? 'code-generation-tasks' : 'japanese-tasks', 'Swallow Project, ' + id));
const future = card('future-architect/Llama-3.1-Future-Code-Ja-8B', 'code-completion-japanese', 'Future Architect');
const harness = 'Code Generation LM Evaluation Harness';
// These bare names would resolve to the same IDs as explicitly tuned models.
// Keep the base scores visible without attributing them to those catalog entries.
const baseCheckpoints = new Set([
  'Qwen2-72B', 'Qwen2.5-72B', 'Llama 3 70B', 'Qwen/Qwen2.5-7B', 'google/gemma-2-9b',
  'Qwen/Qwen2.5-32B', 'Llama 3.1 8B', 'Meta-Llama-3-8B',
]);
function percent(value: string): number {
  if (!/^(?:0\.\d+|1\.0+)$/.test(value)) throw new Error('Invalid JHumanEval pass@1');
  return Number(value + 'e2');
}

function comparison(text: string, spec: Card, link: string): LeaderboardRow[] {
  const ms = spec.key === 'ms';
  const sections = text.split(ms ? /^### Code generation tasks\s*$/m : /^### Japanese tasks\s*$/m);
  if (sections.length !== 2 || !text.includes('commit #0261c52') || !text.includes('JHumanEval [') ||
      (spec.tagged && !text.includes('tagged as `v202411`'))) throw new Error('Changed Swallow evaluation on ' + spec.id);
  const tables = markdownTables(sections[1].split(/^##+ /m)[0]).filter(t => t[0]?.includes('JHumanEval'));
  if (tables.length !== 1) throw new Error('Missing or ambiguous JHumanEval results');
  const [columns, ...body] = tables[0];
  const index = columns.indexOf('JHumanEval');
  const size = columns.indexOf('Size');
  const shots = ms ? undefined : body.shift();
  const metrics = body.shift();
  if (columns[0] !== 'Model' || index !== columns.lastIndexOf('JHumanEval') ||
      (ms ? columns.join('|') !== 'Model|Size|JHumanEval|HumanEval' :
        shots?.[index] !== '0-shot' || columns[index + 1] !== 'Ja Avg') ||
      metrics?.[index] !== 'pass@1' || body.length !== spec.count) throw new Error('Changed JHumanEval table on ' + spec.id);
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const fields of body) {
    const name = fields[0];
    if (!name || seen.has(name) || fields.length !== columns.length ||
        (size >= 0 && !/^\d+B$/.test(fields[size]))) throw new Error('Unexpected Swallow row on ' + spec.id);
    seen.add(name);
    const score = percent(fields[index]);
    if (spec.key === 'llama33it' && name === 'Llama-3.1-70B-Japanese-Instruct-24070') continue;
    if (spec.include && !spec.include.includes(name)) continue;
    const api = name.match(/^GPT-.* \((gpt-[^)]+)\)$/)?.[1];
    const group = /instruct|-it-/i.test(spec.id) ? 'instruction-tuned' : 'base';
    if (baseCheckpoints.has(name) && group !== 'base') throw new Error('Recheck Swallow checkpoint ' + name);
    const model = api ?? (baseCheckpoints.has(name) ? name + ' (base checkpoint)' : name);
    const settings = ms ? 'Swallow MS, pass@1' : spec.tagged ? 'Swallow v202411, 0-shot' : 'Swallow, 0-shot';
    // The public local generation script does not document API decoding.
    const local = spec.tagged && !api;
    rows.push({ model, score, link, harness,
      setting: settings + (api ? '' : ', ' + group) + (local ? ', unstripped, T 0.2, top-p 0.95, max length 1024' : ''),
      ...(local ? { trials: 10 } : {}),
      ...(size >= 0 ? { params: Number(fields[size].slice(0, -1)) } : {}),
      ...(spec === swallow[0] ? {} : { source: spec.key }) });
  }
  if (rows.length !== (spec.include?.length ?? spec.count - (spec === swallow[0] ? 1 : 0))) {
    throw new Error('Changed JHumanEval roster on ' + spec.id);
  }
  return rows;
}

function futureCode(text: string): LeaderboardRow[] {
  const sections = text.split(/^### Code completion \(Japanese\)\s*$/m);
  if (sections.length !== 2 || !text.includes('Temperature: 0.2') || !text.includes('Top-p: 0.95') ||
      !text.includes('Maximum number of new tokens: 512') || !text.includes('bigcode-evaluation-harness')) {
    throw new Error('Changed Future Code settings');
  }
  const section = sections[1].split(/^### /m)[0];
  const tables = markdownTables(section);
  const [header, ...body] = tables[0] ?? [];
  // JMultiPL-E provides the other languages. JHumanEval is Python only.
  if (!section.includes('kogi-jwu/jhumaneval') || !section.includes('tohoku-nlp/JMultiPL-E') ||
      !section.includes('pass@1 with 10 trials') || tables.length !== 1 || body.length !== 7 ||
      header?.slice(0, 4).join('|') !== 'model|size|py|cpp' || header.lastIndexOf('py') !== 2) {
    throw new Error('Changed Future Code tasks');
  }
  return body.map(fields => {
    const [name, size, py] = fields;
    if (!name || !/^\d+B$/.test(size) || fields.length !== header.length) throw new Error('Invalid Future Code entry');
    const label = name + ' ' + size;
    // The table gives no chat/base variant for these comparison systems.
    const model = ['Llama 3.1', 'Qwen2.5', 'Qwen2.5-Coder', 'Gemma 2', 'Qwen3'].includes(name)
      ? label + ' (checkpoint unspecified)' : label;
    return { model, params: Number(size.slice(0, -1)), score: percent(py), trials: 10,
      setting: 'Future Code, T 0.2, top-p 0.95, 512 new tokens', source: 'future', link: future.url, harness };
  });
}
const board: Leaderboard = {
  benchmark: 'jhumaneval',
  host: 'Swallow Project',
  url: details[0].url,
  feed: details[0].feed,
  terms: details[0].terms,
  sources: { ...Object.fromEntries(swallow.slice(1).map(({ key }, i) => [key, details[i + 1]])), future },
  reference: [harness],
  headline: 'Python pass@1 (%) on the Japanese HumanEval test. Swallow and Future Architect report separate decoding settings.',
  async fetch() {
    const rows: LeaderboardRow[] = [];
    for (const [index, spec] of swallow.entries()) {
      const { feed, url } = details[index];
      rows.push(...comparison(await fetchText(feed), spec, url));
    }
    rows.push(...futureCode(await fetchText(future.feed)));
    return rows;
  },
};
export default board;
