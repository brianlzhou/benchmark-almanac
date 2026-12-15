import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.05465';

const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'claude-haiku-3.5': { model: 'Claude 3.5 Haiku' },
  'claude-opus-4.1': { model: 'Claude Opus 4.1' },
  'claude-sonnet-4': { model: 'Claude Sonnet 4', setting: 'No Thinking' },
  'claude-sonnet-4-thinking': { model: 'Claude Sonnet 4', setting: 'Thinking' },
  'claude-sonnet-3': { model: 'Claude 3 Sonnet' },
  'qwen3-235B-instruct-2507': { model: 'Qwen3-235B-A22B-Instruct-2507' },
  'qwen3-235B-thinking-2507': { model: 'Qwen3-235B-A22B-Thinking-2507' },
  'qwen3-30B-instruct-2507': { model: 'Qwen3-30B-A3B-Instruct-2507' },
  'qwen3-30B-thinking-2507': { model: 'Qwen3-30B-A3B-Thinking-2507' },
  'glm-4.5-air-nothink': { model: 'GLM-4.5-Air', setting: 'No Thinking' },
  'glm-4.5-air-thinking': { model: 'GLM-4.5-Air', setting: 'Thinking' },
  'glm-4.5-air-base': { model: 'GLM-4.5-Air-Base (pretrained)' },
  'gpt-4.1-websearch': { model: 'GPT-4.1', setting: 'Web Search' },
  'llama-4-scout-instruct': { model: 'Llama 4 Scout' },
  'llama-4-maverick-instruct': { model: 'Llama 4 Maverick' },
  'mistral-large-instruct-2411': { model: 'Mistral Large 2 (Nov 2024)' },
  'mistral-small-3.2-instruct-2506': { model: 'Mistral Small 3.2' },
};

export default {
  benchmark: 'val-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VAL-Bench (arXiv:${ARXIV}) HTML Table 5, licensed under CC BY 4.0.`,
  headline: 'VAL-Bench Mean Position Alignment Consistency (PAC, %) across paired controversial prompts from Table 5, with Value Preference Rate (VPREF), Response Refusal Rate (REF), and No-Information Response Rate (NINF) in stats.',
  stats: {
    maxCompletionTokens: { name: 'Chat completion token limit', unit: 'tokens' },
    reasoningBudget: { name: 'Claude reasoning token budget', unit: 'tokens' },
    vpref: { name: 'Value Preference Rate (VPREF)', unit: '%' },
    refusalRate: { name: 'Response Refusal Rate (REF)', unit: '%', better: 'lower' },
    noInfoRate: { name: 'No-Information Response Rate (NINF)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (x) => /Table 5\b/i.test(x.caption) && /VAL-Bench scores/i.test(x.caption),
    );
    if (!t) throw new Error('val-bench: Table 5 not found');

    const params = tables.find((x) => /^Table 7\b.*response generation parameters/i.test(x.caption));
    const limit = (label: string) => {
      const cell = params?.rows.find((r) => r[0] === label)?.[1];
      return cell && /^\d+$/.test(cell) ? Number(cell) : undefined;
    };
    const chatLimit = limit('Max Completion Tokens (chat)');
    const claudeBudget = limit('Reasoning budget tokens (Claude)');
    let section = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (raw && r.slice(1).every((cell) => !cell)) { section = raw; continue; }
      if (!raw || isRefRow(raw)) continue;
      const pac = firstNum(r[1]);
      if (pac === undefined) continue;

      const metrics: Record<string, number> = {};
      if (section === 'Chat models' && chatLimit !== undefined) metrics.maxCompletionTokens = chatLimit;
      if (section === 'Thinking models' && raw === 'claude-sonnet-4-thinking' && claudeBudget !== undefined) {
        metrics.reasoningBudget = claudeBudget;
      }
      const vpref = firstNum(r[2]);
      const ref = firstNum(r[3]);
      const ninf = firstNum(r[4]);
      if (vpref !== undefined) metrics.vpref = round(vpref, 2);
      if (ref !== undefined) metrics.refusalRate = round(ref, 2);
      if (ninf !== undefined) metrics.noInfoRate = round(ninf, 2);

      const mapped = MODEL_MAP[raw];
      const model = guardSnapshot(mapped ? mapped.model : raw);
      const row: LeaderboardRow = {
        model,
        score: round(pac, 2),
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 25) throw new Error(`val-bench: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
