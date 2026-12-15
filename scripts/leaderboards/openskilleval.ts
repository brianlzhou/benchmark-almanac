import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.23657';

// Section 3 explicitly maps each model to its CLI agent harness and identifies "DeepSeek V4"
// as DeepSeek V4 Pro (paper v2 dated May 28, 2026, pre-Aug 2026 -> deepseek-v4-pro).
const AGENT_META: Record<string, { model: string; harness: string }> = {
  'Claude Opus 4.6': { model: 'Claude Opus 4.6', harness: 'Claude Code' },
  'Claude Sonnet 4.6': { model: 'Claude Sonnet 4.6', harness: 'Claude Code' },
  'GPT-5.5': { model: 'GPT-5.5', harness: 'Codex' },
  'GPT-5.3-codex': { model: 'GPT-5.3-codex', harness: 'Codex' },
  'GPT-5.2': { model: 'GPT-5.2', harness: 'Codex' },
  'Gemini 3.1 Pro': { model: 'Gemini 3.1 Pro', harness: 'Gemini CLI' },
  'DeepSeek V4': { model: 'DeepSeek-V4-Pro', harness: 'Claude Code' },
  'GLM-5.1': { model: 'GLM-5.1', harness: 'Claude Code' },
  'Kimi K2.6': { model: 'Kimi K2.6', harness: 'Kimi Code' },
  'MiniMax M2.7': { model: 'MiniMax M2.7', harness: 'Claude Code' },
};

const SECTION_KEY: [RegExp, string][] = [
  [/Presentation Generation/i, 'pptGeneration'],
  [/Poster Generation/i, 'posterGeneration'],
  [/Data Visualization/i, 'dataVisualization'],
  [/Report Generation/i, 'reportGeneration'],
  [/Front-end Web Design/i, 'webDesign'],
];

export default {
  benchmark: 'openskilleval',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OpenSkillEval (arXiv:${ARXIV}) HTML Table 1 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Overall average rubric score (1 to 5 scale) across all five skill-augmented agent task categories from Table 1, with per-category task averages in parts.',
  aliases: {
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'GPT-5.5': 'gpt-5-5',
    'GPT-5.3-codex': 'gpt-5-3-codex',
    'GPT-5.2': 'gpt-5-2',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'DeepSeek-V4-Pro': 'deepseek-v4-pro',
    'GLM-5.1': 'glm-5-1',
    'Kimi K2.6': 'kimi-k2-6',
    'MiniMax M2.7': 'minimax-m2-7',
  },
  parts: {
    pptGeneration: { name: 'Presentation Generation' },
    posterGeneration: { name: 'Poster Generation' },
    dataVisualization: { name: 'Data Visualization' },
    reportGeneration: { name: 'Report Generation' },
    webDesign: { name: 'Front-End Web Design' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /Per-task evaluation scores by agent/i.test(x.caption),
    );
    if (!t) throw new Error('openskilleval: Table 1 not found');

    const header = t.rows[0] ?? [];
    const agents = header.slice(1).map((h) => h.trim()).filter(Boolean);
    if (agents.length < 10) throw new Error(`openskilleval: expected 10 agent columns, got ${agents.length}`);

    const perAgentMetrics: Record<string, number>[] = agents.map(() => ({}));
    const overallScores: (number | undefined)[] = agents.map(() => undefined);

    let curSection: string | undefined;
    for (const r of t.rows.slice(1)) {
      const label = (r[0] ?? '').trim();
      if (!label) continue;

      const secMatch = SECTION_KEY.find(([re]) => re.test(label));
      if (secMatch) {
        curSection = secMatch[1];
        continue;
      }

      if (/^Task avg\.?$/i.test(label) && curSection) {
        for (let i = 0; i < agents.length; i++) {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) perAgentMetrics[i][curSection] = round(v, 2);
        }
      } else if (/^Overall avg\.?$/i.test(label)) {
        for (let i = 0; i < agents.length; i++) {
          const v = firstNum(r[i + 1]);
          if (v !== undefined) overallScores[i] = round(v, 2);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < agents.length; i++) {
      const score = overallScores[i];
      if (score === undefined) continue;
      const meta = AGENT_META[agents[i]] ?? { model: agents[i], harness: 'Agent CLI' };
      rows.push({
        model: meta.model,
        harness: meta.harness,
        score,
        metrics: perAgentMetrics[i],
      });
    }

    if (rows.length < 10) throw new Error(`openskilleval: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
