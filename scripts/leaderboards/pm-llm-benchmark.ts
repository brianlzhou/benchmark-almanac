// The maintained v2.2 board supplies a point total, eight category columns and
// a detailed heading for each row. The earlier paper's 1–10 means use a different
// edition and judge. They cannot be merged into this ranking.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

const root = 'fit-alessandro-berti/pm-llm-benchmark';
const file = 'leaderboard_gpt-5.4.md';
const fields = ['PCo', 'CC', 'PMo', 'PQ', 'HG', 'FA', 'OPT', 'VI'];
const header = ['Model', 'Score', 'OS', 'LRM', ...fields.slice(0, 7), ':nerd_face: VI'];

// Exact differences between summary labels and the associated detail headings.
// Only the latter preserve every mode and snapshot. Never join on the score alone.
const detailLabels: Record<string, string> = {
  "deepseekdeepseek-v4-flash-0731": "deepseek-v4-flash-0731",
  "deepseekdeepseek-v3.2-speciale-thinking": "deepseek-v3.2-speciale-thinking",
  "deepseekdeepseek-v4-pro": "deepseek-v4-pro",
  "qwenqwen3.7-max": "qwen3.7-max",
  "qwenqwen3.6-plusfree": "qwen3.6-plus",
  "qwenqwen3.7-plus": "qwen3.7-plus",
  "qwenqwen3.6-max-preview": "qwen3.6-max-preview",
  "grok-4.20-multi-agent-experimental-beta-0304": "grok-4.20-multi-agent",
  "deepseekdeepseek-v4-flash": "deepseek-v4-flash",
  "qwenqwen3.6-27b": "qwen3.6-27b",
  "deepseekdeepseek-v3.2-thinking": "deepseek-v3.2-thinking",
  "claude-sonnet-4-5-thinking-20250929": "claude-sonnet-4-5-thinking",
  "qwenqwen3.5-397b-a17b": "qwen3.5-397b-a17b",
  "grok-4.20-experimental-beta-0304-reasoning": "grok-4.20-experimental-beta-0304",
  "qwenqwen3.5-27b": "qwen3.5-27b",
  "qwenqwen3.7-flash": "qwen3.7-flash",
  "qwenqwen3.6-flash": "qwen3.6-flash",
  "nvidianemotron-3-ultra-550b-a55b": "nemotron-3-ultra-550b-a55b",
  "inclusionailing-2.6-1tfree": "inclusionailing-2.6-1t",
  "qwenqwen3.5-122b-a10b": "qwen3.5-122b-a10b",
  "qwenqwen3.6-35b-a3b": "qwen3.6-35b-a3b",
  "Meta-Muse-Spark-20260409": "Muse-Spark-20260409",
  "qwenqwen3.5-35b-a3b": "qwen3.5-35b-a3b",
  "nvidiallama-3.3-nemotron-super-49b-v1.5-thinking": "nemotron-super-49b-v1.5-thinking",
  "gemini-3.1-flash-lite-preview-nothink": "gemini-3.1-flash-lite-preview",
  "gemini-3.1-flash-lite-preview-thinkhigh": "gemini-3.1-flash-lite-preview",
  "grok-4.20-experimental-beta-0304-non-reasoning": "grok-4.20-experimental-beta-0304",
  "qwenqwen3-next-80b-a3b-instruct": "qwen3-next-80b-a3b-instruct",
  "poolsidelaguna-xs.2free": "poolsidelaguna-xs.2",
  "poolsidelaguna-m.1free": "poolsidelaguna-m.1",
  "qwenqwen3-30b-a3b-instruct-2507": "qwen3-30b-a3b-instruct-2507",
  "meta-llamallama-4-maverick": "llama-4-maverick",
  "nvidiaNVIDIA-Nemotron-3-Super-120B-A12B": "nemotron-3-super-120b-a12b",
  "microsoftphi-4": "phi-4",
  "nvidiaNemotron-3-Nano-Omni-30B-A3B-Reasoning": "nemotron-3-nano-omni-30b-a3b",
  "meta-llamallama-4-scout": "llama-4-scout"
};

function points(cell: string): number {
  const m = /^(?::mage_woman: )?(\d+(?:\.\d+)?)$/.exec(cell);
  if (!m || !Number.isFinite(Number(m[1]))) throw new Error('Unexpected PM-LLM points');
  return Number(m[1]);
}
function flag(cell: string): boolean {
  if (cell === ':white_check_mark:') return true;
  if (cell === ':x:') return false;
  throw new Error('Unexpected PM-LLM flag');
}

function identity(summary: string, detail: string) {
  if (detail !== summary && detailLabels[detail] !== summary) throw new Error('PM-LLM label mismatch: ' + summary);
  let model = summary;
  const settings = ['1-shot'];
  if (detail === 'grok-4.20-multi-agent-experimental-beta-0304') model = detail;
  if (detail === 'claude-sonnet-4-5-thinking-20250929') model = detail;
  if (detail === 'nvidiallama-3.3-nemotron-super-49b-v1.5-thinking') model = 'Llama-3.3-Nemotron-Super-49B-v1.5-thinking';
  if (detail === 'nvidiaNemotron-3-Nano-Omni-30B-A3B-Reasoning') settings.push('Reasoning');
  if (detail.endsWith('free') && !summary.endsWith('free')) settings.push('free');
  // Two repeated labels in the summary have distinct, explicitly named modes.
  if (summary === 'grok-4.20-experimental-beta-0304' || summary === 'gemini-3.1-flash-lite-preview') {
    if (detail === summary) throw new Error('Missing PM-LLM run mode');
    settings.push(detail.slice(summary.length + 1));
  }
  const grok = /^(grok-4(?:-1)?-fast)-(non-reasoning|reasoning)$/.exec(model);
  if (grok) {
    model = grok[1];
    settings.push(grok[2]);
  }
  const effort = /-(XHIGH|HIGH|NONE|thinkhigh|thinklow|nothink)$/.exec(model);
  if (effort) {
    settings.push(effort[1]);
    model = model.slice(0, -effort[0].length);
  }
  if (/-thinking(?:-\d{8})?$/.test(model)) {
    settings.push('thinking');
    model = model.replace(/-thinking(?=-\d{8}$|$)/, '');
  }
  return { model: guardSnapshot(model, { postAug2026: true }), setting: settings.join(', ') };
}

const board: Leaderboard = {
  benchmark: 'pm-llm-benchmark',
  url: 'https://github.com/' + root + '/blob/HEAD/' + file,
  feed: 'https://raw.githubusercontent.com/' + root + '/HEAD/' + file,
  terms: 'The authors publish aggregate results in their public PM-LLM-Benchmark repository.',
  headline: 'The v2.2 board reports one-shot scores in points with GPT-5.4 as judge. The authors report visual interpretation separately.',
  parts: {
    PCo: 'Process context', CC: 'Conformance checking', PMo: 'Process modeling',
    PQ: 'Process querying', HG: 'Hypothesis generation', FA: 'Fairness',
    OPT: 'Process optimization', VI: 'Visual interpretation',
  },
  stats: { lrm: { name: 'LRM flag', unit: 'score', note: 'A value of 1 means the authors mark this run as a reasoning model.' } },
  async fetch() {
    const source = await fetchText(board.feed);
    const title = /^## Overall Leaderboard \(1-shot; gpt-5\.4 used as a judge\)\s*$/gm;
    if ([...source.matchAll(title)].length !== 1) throw new Error('PM-LLM evaluation changed');
    const summary = source.split(title)[1].split(/^### /m)[0];
    const tables = markdownTables(summary);
    if (tables.length !== 1 || JSON.stringify(tables[0][0]) !== JSON.stringify(header)) throw new Error('Unexpected PM-LLM columns');
    const details = [...source.matchAll(/^### (\S+)\s*=>\s*([\d.]+) points\s*$/gm)];
    const data = tables[0].slice(1);
    if (!data.length || details.length !== data.length) throw new Error('Incomplete PM-LLM ranking');
    const seen = new Set<string>();
    return data.map((cells, index): LeaderboardRow => {
      const [label, total, os, lrm, ...values] = cells;
      if (!label || values.length !== fields.length) throw new Error('Incomplete PM-LLM row');
      const [, detail, confirmation] = details[index];
      const {model, setting} = identity(label, detail);
      const score = points(total);
      if (score !== points(confirmation)) throw new Error('PM-LLM total disagrees with details');
      const key = JSON.stringify([model, setting]);
      if (seen.has(key)) throw new Error('Repeated PM-LLM run ' + key);
      seen.add(key);
      const metrics = Object.fromEntries(fields.map((key, j) => [key, points(values[j])]));
      metrics.lrm = Number(flag(lrm));
      return { model, setting, score, open: flag(os), metrics };
    });
  },
};
export default board;
