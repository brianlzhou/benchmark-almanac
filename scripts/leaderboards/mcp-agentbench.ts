import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.09734';

function mapModel(raw: string, methodRaw: string): { model: string; setting: string } {
  const s = cleanLtxCell(raw);
  const method = /^TC$/i.test(cleanLtxCell(methodRaw)) ? 'Tool Calling' : 'ReAct';
  if (/^GPT-4o$/i.test(s)) return { model: 'gpt-4o-2024-11-20', setting: method };
  if (/^o3-mini$/i.test(s)) return { model: 'o3-mini', setting: `${method} (high)` };
  if (/^Claude 3\.7 Sonnet$/i.test(s)) return { model: 'Claude 3.7 Sonnet', setting: `${method} (8k thinking)` };
  if (/^Claude 4 Sonnet$/i.test(s)) return { model: 'Claude Sonnet 4', setting: method };
  if (/^Gemini 2\.5 Flash$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Flash'), setting: `${method} (8k thinking)` };
  if (/^Gemini 2\.5 Pro$/i.test(s)) return { model: guardSnapshot('Gemini 2.5 Pro'), setting: `${method} (8k thinking)` };
  if (/^Kimi K2$/i.test(s)) return { model: guardSnapshot('Kimi K2'), setting: method };
  if (/^DeepSeek V3$/i.test(s)) return { model: 'DeepSeek-V3-0324', setting: method };
  if (/^DeepSeek R1$/i.test(s)) return { model: 'DeepSeek-R1-0528', setting: method };
  if (/^Qwen3-235B-A22B$/i.test(s)) return { model: 'Qwen3-235B-A22B-Thinking-2507', setting: method };
  return { model: s, setting: method };
}

export default {
  benchmark: 'mcp-agentbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MCP-AgentBench (arXiv:${ARXIV}, Table 1), licensed under CC BY 4.0.`,
  parts: {
    singleSingle: { name: 'Single Server: Single Tool', group: 'Single Server', unit: '%', better: 'higher' },
    singleParallel: { name: 'Single Server: Parallel Tools', group: 'Single Server', unit: '%', better: 'higher' },
    singleSequential: { name: 'Single Server: Sequential Tools', group: 'Single Server', unit: '%', better: 'higher' },
    multiSingle: { name: 'Multi Server: Single Tool', group: 'Multi Server', unit: '%', better: 'higher' },
    multiParallel: { name: 'Multi Server: Parallel Tools', group: 'Multi Server', unit: '%', better: 'higher' },
    multiSequential: { name: 'Multi Server: Sequential Tools', group: 'Multi Server', unit: '%', better: 'higher' },
  },
  headline:
    'Average task completion rate (Avg., %) across six single-server and multi-server MCP tool-use categories under ReAct and native Tool Calling (TC) from Table 1 of MCP-AgentBench (arXiv:2509.09734). Sec. 3.1 and App. C.3 specify gpt-4o-2024-11-20, o3-mini-high, Claude 3.7 Sonnet (8k thinking), DeepSeek-V3-0324, DeepSeek-R1-0528, and Qwen3-235B-A22B-Thinking-2507, while undated Gemini 2.5 and Kimi K2 are guarded.',
  aliases: {
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
    'o3-mini': 'o3-mini',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'DeepSeek-R1-0528': 'deepseek-r1-may-2025',
    'Qwen3-235B-A22B-Thinking-2507': 'qwen3-235b-a22b-thinking-jul-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1\b/i.test(tbl.caption) && /MCP-AgentBench/i.test(tbl.caption),
    );
    if (!t) throw new Error('mcp-agentbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 10) continue;
      const method = cleanLtxCell(r[1]);
      const modelRaw = cleanLtxCell(r[2]);
      const nums = r.slice(3, 10).map(firstNum);
      if (!method || !modelRaw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const mapped = mapModel(modelRaw, method);
      rows.push({
        model: mapped.model,
        setting: mapped.setting,
        score: v[6],
        metrics: {
          singleSingle: v[0],
          singleParallel: v[1],
          singleSequential: v[2],
          multiSingle: v[3],
          multiParallel: v[4],
          multiSequential: v[5],
        },
      });
    }
    if (rows.length !== 17) throw new Error(`mcp-agentbench: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
