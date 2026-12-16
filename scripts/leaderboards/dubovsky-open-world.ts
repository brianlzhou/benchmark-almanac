import type { Leaderboard } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { check, digest, dubovskyRows, type DubovskyFeed } from '../lib/boards/dubovsky.ts';

const feed = 'https://dubovskylabs.com/data/gta-benchmark.json';

// The author records times and prices as prose under each entry. Keep first
// outputs separate from longer projects and check that the same note still applies.
// The date and protocol fields come directly from the feed on each sync.
type Detail = [string, Record<string, number>, string?];
const details = new Map<string, Detail>([
  ['Claude Opus 5.5', ['cd69ffa14e25e5ec', { corrections: 0, elapsedSeconds: 35 * 3600 + 49 * 60, context: 693900 }]],
  ['GPT-6.3 Astra', ['f219df9b6f75b32e', { firstSeconds: 1447, firstCost: 14.49, activeSeconds: 30900, projectCost: 1973.74, totalTokens: 2246000000 }]],
  ['Claude Fable 5.2', ['a04c3b593622435a', { messages: 123, phaseActive: 43200, phaseElapsed: 124560, activeSeconds: 72000, elapsedSeconds: 155880, projectCost: 1437.64 }]],
  ['Claude Fable 5.1', ['f6c78e0df76045eb', { approxFirst: 6600, reportedCost: 50, context: 623000 }]],
  ['GPT-6.2 Astra', ['b3dbfe0a4e970638', { firstSeconds: 1516, firstCost: 18.61, activeSeconds: 9816, projectCost: 182.87 }]],
  ['Claude Fable 5', ['f16fada6de0b2d37', { corrections: 1, approxFirst: 4800 }]],
  ['GPT-6.2 Sol', ['9d098b798f227ea7', { firstSeconds: 1274, firstCost: 5.11, changeRequests: 8 }, 'ultra']],
  ['Gemini 4 Neon', ['2a4de6afdde87598', { firstSeconds: 1716, firstCost: 5.21, projectCost: 46.57 }, 'xhigh']],
  ['Claude Opus 5', ['2bccb78e774e1f27', { corrections: 1 }]],
  ['DeepSeek V4.1 Flash 1017', ['58bec012694d40a4', { reportedSeconds: 6540, reportedCost: 1.2, context: 246200,
    reportCount: 25, costMin: 16, costMax: 17, tokensMin: 920000000, tokensMax: 970000000 }, 'OpenRouter']],
  ['GPT-6 Astra', ['b67b47f4c72a10d8', { corrections: 3, firstSeconds: 2100 }]],
  ['GLM 5.3 Flash', ['2125a1ed4db8591d', { corrections: 2, approxFirst: 3840 }]],
  ['Kimi K3', ['9e499a42ea32238d', { corrections: 1, approxFirst: 14400, reportedCost: 89 }]],
  ['GPT-5.6 Sol', ['284093aef10b94f5', { corrections: 2 }]],
  ['Qwen 3.8 Flash Q2', ['aba3a3270295413c', { corrections: 21, approxFirst: 15180 }, 'Q2']],
  ['Qwen4-35B-A3B', ['a5ae3ec22fc7b934', { firstActive: 3016, userPrompts: 12 }, 'local oQ4e-mtp']],
  ['Inkling 2 Mini', ['206a177b445dc891', { firstActive: 6802, userPrompts: 63, compactions: 4 }, 'local oQ4e-mtp']],
  ['Gemini 3.8 Flash', ['33fd580ca83d855e', { corrections: 2, approxFirst: 780, reportedCost: 1.79 }]],
  ['Qwen 3.8 27B', ['c18a1274f31142b2', { corrections: 6, firstSeconds: 13920 }]],
  ['Qwen 3.6 27B ThinkingCap', ['ce121f0d8892a8ff', { approxFirst: 4620 }, 'ThinkingCap GGUF']],
]);

const variants: Record<string, [string, string]> = {
  'Qwen 3.8 27B': ['qwen3-8-27b', 'Qwen/Qwen3.8-27B@'],
  'Qwen 3.8 Flash Q2': ['qwen3-8-flash-next', 'Qwen/Qwen3.8-Flash-Next@'],
  'Qwen4-35B-A3B': ['qwen4-35b-a3b', 'Qwen4-35B-A3B-oQ4e-mtp '],
  'Inkling 2 Mini': ['inkling-2-mini', 'Inkling-2-Mini-oQ4e-mtp '],
  'DeepSeek V4 Flash 0731 DS4 Q2': ['deepseek-v4-flash-0731', 'deepseek-ai/DeepSeek-V4-Flash-0731@'],
  'Qwen 3.6 27B ThinkingCap': ['thinkingcap-qwen3-6-27b', 'bottlecapai/ThinkingCap-Qwen3.6-27B-GGUF@'],
  'Gemini 4 Neon': ['gemini-4-neon', 'gemini-4-neon-xhigh '],
};

export function openWorldResults(data: DubovskyFeed) {
  return dubovskyRows(data, 'gta', (r, row, metrics, settings) => {
    // The English table and its JSON-LD link to this version of the first demo.
    if (row.link === 'https://dubovskylabs.com/sk/neon-palms-claude-opus-5-5/index.html') {
      row.link = 'https://dubovskylabs.com/neon-palms-claude-opus-5-5/index.html';
    }
    const ev = r.evaluation.en;
    check(ev.playability === 'Playable' || ev.playability === 'Unplayable', 'unknown playability');
    metrics.playable = ev.playability === 'Playable' ? 1 : 0;
    const pair = Object.hasOwn(variants, r.model) ? variants[r.model] : undefined;
    if (pair) check(r.modelId === pair[0] && r.modelSource?.modelRevision.startsWith(pair[1]), 'changed model variant');
    const note = details.get(r.model);
    if (note) {
      check(digest(ev.note) === note[0], 'changed timing or correction note for ' + r.model);
      Object.assign(metrics, note[1]);
      if (note[2]) settings.unshift(note[2]);
    }
    if (r.model === 'GPT-6.2 Sol') row.harness = 'Codex';
    if (r.model === 'DeepSeek V4 Flash 0731 DS4 Q2') settings.unshift('DS4 Q2');
    if (r.runtime.en === 'Open-weight (OpenRouter)') settings.unshift('OpenRouter');
    for (const { kind, text } of r.requirements?.en ?? []) {
      const match = /^≈?([0-9.]+) (GB|TB)( \/ 100K)?$/.exec(text);
      check(match && Number(match[1]) > 0 && ['weights', 'context'].includes(kind), 'unknown memory requirement');
      check((kind === 'context') === !!match[3], 'changed context size');
      const key = kind === 'weights' ? 'weightGB' : 'contextGB';
      check(!Object.hasOwn(metrics, key), 'duplicate memory requirement');
      metrics[key] = Number(match[1]) * (match[2] === 'TB' ? 1000 : 1);
    }
  });
}

const board: Leaderboard = {
  benchmark: 'dubovsky-open-world',
  url: 'https://dubovskylabs.com/gta-benchmark/',
  feed,
  terms: 'Dubovsky Labs links this public JSON from its Open-world results page.',
  aliases: {
    'Qwen 3.8 Flash Q2': 'qwen3-8-flash-next',
    'DeepSeek V4 Flash 0731 DS4 Q2': 'deepseek-v4-flash-0731',
  },
  harnesses: 'system',
  headline: 'Marek Dubovsky ranks the final games by how well they meet the brief, playability and bugs. First place is best. The author allows follow-up prompts.',
  stats: {
    playable: { name: 'Playable', unit: 'count', better: 'higher', note: 'We encode the author’s “Playable” as 1 and “Unplayable” as 0.' },
    followUpRecords: { name: 'Published follow-up records', unit: 'count', note: 'An entry can group several messages. Zero means no records appear under the result.' },
    corrections: { name: 'Corrections in the notes', unit: 'count', note: 'The author can describe corrections even when the page lists no individual follow-up records.' },
    userPrompts: { name: 'User prompts including the first', unit: 'count' },
    messages: { name: 'Messages including administration', unit: 'count' },
    changeRequests: { name: 'Follow-ups requesting changes', unit: 'count' },
    reportCount: { name: 'Follow-ups in the report', unit: 'count', note: 'The DeepSeek report gives 25. The published notes contain 26 records.' },
    compactions: { name: 'Context compactions', unit: 'count' },
    firstSeconds: { name: 'Time after the first prompt', unit: 'seconds', note: 'The Gemini 4 Neon time excludes the browser wait.' },
    approxFirst: { name: 'Approximate time after the first prompt', unit: 'seconds' },
    firstActive: { name: 'Active time after the first prompt', unit: 'seconds' },
    activeSeconds: { name: 'Active project time', unit: 'seconds', note: 'Includes the original run and follow-up work. GPT-6.3 Astra excludes report preparation.' },
    elapsedSeconds: { name: 'Elapsed project time', unit: 'seconds' },
    phaseActive: { name: 'Initial phase active time', unit: 'seconds', note: 'The author includes follow-up work on Claude Fable 5.2.' },
    phaseElapsed: { name: 'Initial phase elapsed time', unit: 'seconds', note: 'The author includes follow-up work on Claude Fable 5.2.' },
    reportedSeconds: { name: 'Time with unspecified scope', unit: 'seconds' },
    firstCost: { name: 'Estimated first output cost', unit: 'usd' },
    projectCost: { name: 'Estimated project API cost', unit: 'usd', note: 'Gemini covers the main model only. GPT-6.3 Astra excludes report preparation.' },
    reportedCost: { name: 'Other reported cost', unit: 'usd', note: 'The author does not give a consistent scope for these figures.' },
    costMin: { name: 'Project cost estimate, low', unit: 'usd' },
    costMax: { name: 'Project cost estimate, high', unit: 'usd' },
    totalTokens: { name: 'Tokens processed during development', unit: 'tokens' },
    tokensMin: { name: 'Processed token estimate, low', unit: 'tokens' },
    tokensMax: { name: 'Processed token estimate, high', unit: 'tokens' },
    context: { name: 'Reported context size', unit: 'tokens' },
    weightGB: { name: 'Reference weight size', unit: 'gb', note: 'The author reports reference artifacts and estimates separately from total memory use.' },
    contextGB: { name: 'Cache or state at 100K tokens', unit: 'gb', note: 'The author estimates memory for one sequence in the reference runtime.' },
  },
  exactMetrics: ['projectCost', 'firstCost', 'totalTokens', 'elapsedSeconds', 'phaseElapsed', 'context'],
  async fetch() { return openWorldResults(await fetchJson<DubovskyFeed>(feed)); },
};
export default board;
