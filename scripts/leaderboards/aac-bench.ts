import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://hieugiaosu.github.io/AAC-Bench/';
const geminiConfig = 'https://raw.githubusercontent.com/hieugiaosu/AAC-Bench/main/code/models/gemini-3.8-live.yaml';
const policy = ['initiative', 'verbosity', 'delivery', 'addressee', 'disclosure'];
const conditions = ['A', 'B', 'C', 'D', 'E', "E'"];
const gemini = 'Gemini-3.8-Live';
const roster = new Map<string, [string, string, string, string?]>([
  ['MiMo-V2.6-Flash', ['Xiaomi', '309B (15B act.)', 'XiaomiMiMo/MiMo-V2.6-Flash', 'mimo-v2-6-flash']],
  [gemini, ['Google', '-', 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-3-8-live-extended-thinking/', 'gemini-3-8-live']],
  ['Qwen3-Omni-30B', ['Alibaba Qwen', '30B (3B act.)', 'Qwen/Qwen3-Omni-30B-A3B-Instruct', 'qwen3-omni-30b-a3b']],
  ['Step-Audio-R1.1', ['StepFun', '33B', 'stepfun-ai/Step-Audio-R1.1', 'step-audio-r1-1']],
  ['Phi-4-MM', ['Microsoft', '5.6B', 'microsoft/Phi-4-multimodal-instruct', 'phi-4-multimodal']],
  ['Qwen2.5-Omni-7B', ['Alibaba Qwen', '7B', 'Qwen/Qwen2.5-Omni-7B', 'qwen2-5-omni-7b']],
  ['Kimi-Audio-7B', ['Moonshot AI', '7B', 'moonshotai/Kimi-Audio-7B-Instruct', 'kimi-audio-7b-instruct']],
]);

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('AAC-Bench: ' + why);
}

function fields(o: unknown, keys: string[]): asserts o is Record<string, unknown> {
  check(o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).length === keys.length &&
    keys.every(k => Object.hasOwn(o, k)), 'missing or unexpected fields');
}
function rate(n: unknown): number {
  check(typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 100, 'invalid percentage');
  return n;
}
function checkPolicy(values: unknown, score: number): asserts values is Record<string, unknown> {
  fields(values, policy);
  // Check the five rounded values against the reported macro. Never replace the reported score.
  const sum = policy.reduce((s, k) => s + rate(values[k]), 0);
  check(Math.abs(sum - score * 5) <= 0.50000001, 'policy scores disagree with macro');
}

export function aacBenchRows(page: string, config: string): LeaderboardRow[] {
  // The announcement link mentions Extended Thinking. The runner names the actual Live endpoint.
  const options = config.trim().split(/\r?\n/).filter(line => !/^#|^\s*$/.test(line));
  const fieldsInConfig = options.map(line => line.split(': ')[0]).sort().join('|');
  check(fieldsInConfig === 'api_model|backend|key_rest_s|max_concurrency|output|prompt|retries|sessions_per_key|temperature|text_turn|timeout_s' &&
    ['backend: gemini_live','api_model: gemini-3.8-live','output: tool','prompt: {}','temperature: 0.0',
      'text_turn: client_content'].every(line => options.includes(line)), 'changed Gemini API configuration');
  const body = page.replace(/<!--[\s\S]*?-->|<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  const blocks = [...body.matchAll(/<script id="page-data" type="application\/json">([\s\S]*?)<\/script>/g)];
  check(blocks.length === 1 && body.split('id="page-data"').length === 2, 'page-data block');
  check(body.includes('AAC-F1 (%) with the full audio scene as input, unless noted.') &&
    body.includes('A: the full audio scene. B: background audio, request as text. C: the user\'s speech as audio, the scene as text.') &&
    body.includes('D: everything as text. E: the user\'s speech only. E′: the request text only.') &&
    body.includes('an invalid or missing answer counts as wrong.') &&
    body.includes('["f1", "AAC-F1", 1]'), 'input conditions or scoring rule');
  let data: unknown;
  let count = 0;
  try {
    data = JSON.parse(blocks[0][1], (_, v) => {
      if (v && typeof v === 'object' && !Array.isArray(v)) count += Object.keys(v).length;
      return v;
    });
  } catch { throw new Error('AAC-Bench: malformed page-data'); }
  const names = [...blocks[0][1].matchAll(/"(?:[^"\\]|\\.)*"\s*(:)?/g)].filter(m => m[1]);
  check(names.length === count, 'duplicate property');
  fields(data, ['models','humans','n_all','n_lab','answers','policies','samples']);
  check(data.n_all === 2254 && data.n_lab === 523 && data.answers === 1065 &&
    JSON.stringify(data.policies) === JSON.stringify(policy), 'scope changed');
  check(Array.isArray(data.humans) && data.humans.length === 2, 'human references');
  const humans = new Set(['Human (majority)', 'Human (at least 1)']);
  const lab = ['f1_lab','r_lab','p_lab','far_lab'];
  for (const h of data.humans) {
    fields(h, ['name',...lab,'per']);
    check(typeof h.name === 'string' && humans.delete(h.name), 'human reference name');
    for (const k of lab) rate(h[k]);
    checkPolicy(h.per, rate(h.f1_lab));
  }
  const pending = new Map(roster);
  check(Array.isArray(data.models) && data.models.length === pending.size, 'model count');
  const rows: LeaderboardRow[] = [];
  for (const m of data.models) {
    fields(m, ['name','org','open','params','url','f1','p','r','far',...lab,'cond','per','key_mix','key_bg']);
    check(typeof m.name === 'string', 'model label');
    const model = m.name;
    const item = pending.get(model);
    check(item && m.org === item[0] && m.params === item[1] && m.open === (model !== gemini) &&
      m.url === (model === gemini ? '' : 'https://huggingface.co/') + item[2], 'duplicate, unknown or changed model');
    pending.delete(model);
    const size = /^([\d.]+)B(?: \((\d+)B act\.\))?$/.exec(item[1]);
    const score = rate(m.f1);
    fields(m.cond, conditions);
    fields(m.per, ['A','D']);
    check(m.cond.A === score, 'audio score disagrees with condition A');
    checkPolicy(m.per.A, score);
    checkPolicy(m.per.D, rate(m.cond.D));
    const metrics: Record<string, number> = {
      recall: rate(m.r), precision: rate(m.p), falseAlarm: rate(m.far),
      labeled: rate(m.f1_lab), labeledRecall: rate(m.r_lab), labeledPrecision: rate(m.p_lab), labeledFalseAlarm: rate(m.far_lab),
    };
    if (size?.[2]) metrics.activeParams = +size[2];
    // The other input conditions and the listening probe are distinct from the full-audio ranking.
    for (const [i, key] of ['backgroundText','speechText','textScene','speechOnly','requestText'].entries()) {
      metrics[key] = rate(m.cond[conditions[i + 1]]);
    }
    for (const k of policy) {
      metrics[k] = rate(m.per.A[k]);
      metrics['text_' + k] = rate(m.per.D[k]);
    }
    metrics.keyMix = rate(m.key_mix);
    metrics.keyBackground = rate(m.key_bg);
    rows.push({ model, score, setting: 'A · full audio', open: m.open, ...(size ? { params: +size[1] } : {}), metrics, preserveSourceNumbers: true });
  }
  return rows;
}

const percent = (name: string) => ({ name, unit: '%', better: 'higher' as const });
export default {
  benchmark: 'aac-bench', url: url + '#leaderboard', feed: url,
  terms: 'The project publishes rankings as HTML, Markdown and CSV. The CC BY 4.0 notice covers the dataset.',
  aliasesOnly: true, aliases: Object.fromEntries([...roster].flatMap(([label, [, , , id]]) => id ? [[label, id]] : [])),
  parts: { labeled: { name: 'Human-labeled clips', note: 'The subset contains 523 clips with 1,065 human answers.' } },
  stats: {
    recall: percent('Action recall'), precision: percent('Action precision'),
    falseAlarm: { name: 'False alarm rate', unit: '%', better: 'lower' },
    labeledRecall: percent('Recall on 523 labeled clips'), labeledPrecision: percent('Precision on 523 labeled clips'),
    labeledFalseAlarm: { name: 'False alarm rate on 523 labeled clips', unit: '%', better: 'lower' },
    activeParams: { name: 'Active parameters', unit: 'billions' },
    backgroundText: percent('B · AAC-F1 with background audio and a written request'),
    speechText: percent('C · AAC-F1 with speech and a written scene'),
    textScene: percent('D · AAC-F1 with all inputs as text'),
    speechOnly: percent('E · AAC-F1 with speech only'),
    requestText: percent('E′ · AAC-F1 with the written request only'),
    ...Object.fromEntries(policy.flatMap(k => [[k, percent('A · ' + k + ' F1 with full audio')],
      ['text_' + k, percent('D · ' + k + ' F1 with all inputs as text')]])),
    keyMix: percent('Listening probe with speech'), keyBackground: percent('Listening probe without speech'),
  },
  async fetch() { return aacBenchRows(await fetchText(url), await fetchText(geminiConfig)); },
} satisfies Leaderboard;
