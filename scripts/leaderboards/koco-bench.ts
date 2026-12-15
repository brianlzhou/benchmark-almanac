import {
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2601.13240';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'Claude-Sonnet-4-5': 'claude-sonnet-4-5',
  'Kimi-K2-Instruct-0905': 'kimi-k2-sep-2025',
  'DeepSeek-V3.1': 'deepseek-v3-1',
  'GPT-5-mini': 'gpt-5-mini',
  'o4-mini': 'o4-mini',
  'Qwen2.5-Coder-32B-Instruct': 'qwen2-5-coder-32b-instruct',
  'Qwen2.5-Coder-7B-Instruct': 'qwen2-5-coder-7b-instruct',
  'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  'Deepseek-Coder-7B': 'deepseek-coder-6-7b',
};

export default {
  benchmark: 'koco-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from KoCo-Bench (arXiv:2601.13240, Table 3 and Appendix K.1), published under the arXiv.org perpetual non-exclusive license.',
  parts: {
    codegen_pass1: { name: 'Code Gen Avg Pass@1', group: 'Summary', unit: '%', better: 'higher' },
    codegen_apr: { name: 'Code Gen Avg Pass Rate', group: 'Summary', unit: '%', better: 'higher' },
    knowledge_acc: { name: 'Knowledge Understanding Avg Acc', group: 'Summary', unit: '%', better: 'higher' },
    rl_pass1: { name: 'RL Frameworks Pass@1', group: 'Domain Code Generation', unit: '%', better: 'higher' },
    agent_pass1: { name: 'Agent Frameworks Pass@1', group: 'Domain Code Generation', unit: '%', better: 'higher' },
    rag_pass1: { name: 'RAG Frameworks Pass@1', group: 'Domain Code Generation', unit: '%', better: 'higher' },
    mo_pass1: { name: 'Model Optimization Pass@1', group: 'Domain Code Generation', unit: '%', better: 'higher' },
    eai_acc: { name: 'Embodied AI Acc', group: 'Domain Knowledge Understanding', unit: '%', better: 'higher' },
    ae_acc: { name: 'Ascend Ecosystem Acc', group: 'Domain Knowledge Understanding', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean across all six emerging software domains (RL, Agent, RAG, and Model Optimization Pass@1, plus Embodied AI and Ascend Ecosystem accuracy, %) on KoCo-Bench from Table 3 of arXiv:2601.13240. Higher is better. Kimi-K2-Instruct is Kimi-K2-Instruct-0905 per Appendix K.1 references, Deepseek-Coder-7B is Deepseek-Coder-7b-Base (6.7B), and undated Gemini-2.5-pro remains unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 3:\s*Performance of LLMs on KoCo-Bench/i.test(t.caption) &&
        t.rows.some((r) => /Claude-Sonnet-4-5/i.test(r.join(' '))),
    );
    if (!tbl) throw new Error('koco-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = (r[1] ?? '').trim();
      if (!raw || /^(Models|Pass@1|RL Frameworks)$/i.test(raw) || /trained before/i.test(r[0] ?? '')) {
        continue;
      }
      // Columns after Models: RL(P@1, APR), Agent(P@1, APR), RAG(P@1, APR), MO(P@1, APR), Avg(P@1, APR), E-AI(ACC), AE(ACC), Avg(ACC)
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 13) continue;
      const [
        rlP1, , agentP1, , ragP1, , moP1, ,
        avgP1, avgApr,
        eaiAcc, aeAcc, avgAcc,
      ] = nums;

      let model: string;
      if (raw === 'Kimi-K2-Instruct') {
        model = 'Kimi-K2-Instruct-0905';
      } else if (ALIASES[raw]) {
        model = raw;
      } else {
        model = guardSnapshot(raw);
      }

      const overall = round((rlP1 + agentP1 + ragP1 + moP1 + eaiAcc + aeAcc) / 6, 2);
      rows.push({
        model,
        score: overall,
        metrics: {
          codegen_pass1: avgP1,
          codegen_apr: avgApr,
          knowledge_acc: avgAcc,
          rl_pass1: rlP1,
          agent_pass1: agentP1,
          rag_pass1: ragP1,
          mo_pass1: moP1,
          eai_acc: eaiAcc,
          ae_acc: aeAcc,
        },
      });
    }
    if (rows.length !== 10) {
      throw new Error(`koco-bench: expected 10 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
