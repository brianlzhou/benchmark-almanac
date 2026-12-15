import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.25106';

interface MappedSystem {
  model: string;
  harness?: string;
  setting?: string;
  costKey: string;
}

function mapSystem(raw: string): MappedSystem {
  const s = cleanLtxCell(raw);
  if (s === 'Gemini-2.5-Pro Deep Research') {
    return { model: guardSnapshot('Gemini-2.5-Pro'), harness: 'Gemini Deep Research', costKey: s };
  }
  if (s === 'O3 Deep Research') {
    return { model: 'o3', harness: 'OpenAI Deep Research', costKey: s };
  }
  if (s === 'Perplexity Deep Research') {
    return { model: 'Perplexity Deep Research', costKey: s };
  }
  // Appendix B.1 standardizes OAgents, DeerFlow, and MiroFlow on GPT-5-Mini
  if (s === 'OAgents') {
    return { model: 'GPT-5-Mini', harness: 'OAgents', costKey: 'OAgents' };
  }
  if (s === 'DeerFlow') {
    return { model: 'GPT-5-Mini', harness: 'DeerFlow', costKey: 'DeerFlow' };
  }
  if (s === 'MiroFlow') {
    return { model: 'GPT-5-Mini', harness: 'MiroFlow', costKey: 'MiroFlow' };
  }
  if (s === 'Gemini-2.5-Pro w/Search') {
    return { model: guardSnapshot('Gemini-2.5-Pro'), setting: 'web search', costKey: 'Gemini-2.5-Pro w/ Search' };
  }
  if (s === 'Claude-3.7-Sonnet w/Search') {
    return { model: 'Claude-3.7-Sonnet', setting: 'web search', costKey: 'Claude-3.7-Sonnet w/ Search' };
  }
  if (s === 'Perplexity-Sonar-Reasoning-Pro') {
    return { model: 'Perplexity-Sonar-Reasoning-Pro', costKey: 'Perplexity-Sonar-Reasoning-Pro' };
  }
  if (s === 'GPT-4.1 w/Search') {
    return { model: 'GPT-4.1', setting: 'web search', costKey: 'GPT-4.1 w/ Search' };
  }
  return { model: s, costKey: s };
}

export default {
  benchmark: 'pdr-bench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PDR-Bench (arXiv:${ARXIV}, Tables 1 and 8), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    goal: { name: 'Goal Alignment', group: 'Personalization', unit: 'score', better: 'higher' },
    cont: { name: 'Content Adaptation', group: 'Personalization', unit: 'score', better: 'higher' },
    pres: { name: 'Presentation Alignment', group: 'Personalization', unit: 'score', better: 'higher' },
    acti: { name: 'Actionability', group: 'Personalization', unit: 'score', better: 'higher' },
    dein: { name: 'Depth and Insight', group: 'Quality', unit: 'score', better: 'higher' },
    logc: { name: 'Logical Coherence', group: 'Quality', unit: 'score', better: 'higher' },
    clar: { name: 'Clarity', group: 'Quality', unit: 'score', better: 'higher' },
    fa: { name: 'Factual Accuracy', group: 'Reliability', unit: 'score', better: 'higher' },
    cc: { name: 'Citation Coverage', group: 'Reliability', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall PQR score (0 to 10 scale) under the Task with Persona configuration on 150 representative queries from Table 1 of PDR-Bench (arXiv:2509.25106), with all nine Personalization, Quality, and Reliability sub-scores in parts and per-query cost (USD) from Table 8 where reported. Higher is better. Open-source agents use GPT-5-Mini per Appendix B.1, and undated Gemini 2.5 Pro is guarded.',
  aliases: {
    o3: 'o3',
    'GPT-5-Mini': 'gpt-5-mini',
    'Claude-3.7-Sonnet': 'claude-3-7-sonnet',
    'GPT-4.1': 'gpt-4-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (tbl) => /Table 1:/i.test(tbl.caption) && tbl.rows.some((r) => r.includes('GOAL') && r.includes('DEIN')),
    );
    if (!t1) throw new Error('pdr-bench: Table 1 not found');

    // Optional per-query cost from Table 8 (Task w/ Persona column)
    const t8 = tables.find((tbl) => /Table 8:/i.test(tbl.caption) && /Cost/i.test(tbl.caption));
    const costByName = new Map<string, number>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        if (r.length < 3) continue;
        const name = cleanLtxCell(r[0]);
        const c = firstNum(r[2]);
        if (name && c !== undefined) costByName.set(name, c);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      if (r.length < 11) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || /^(Commercial|Open-Source|LLM with)/i.test(rawModel)) continue;
      const nums = r.slice(1, 11).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const mapped = mapSystem(rawModel);
      const row: LeaderboardRow = {
        model: mapped.model,
        score: v[0],
        metrics: {
          goal: v[1],
          cont: v[2],
          pres: v[3],
          acti: v[4],
          dein: v[5],
          logc: v[6],
          clar: v[7],
          fa: v[8],
          cc: v[9],
        },
      };
      if (mapped.harness) row.harness = mapped.harness;
      if (mapped.setting) row.setting = mapped.setting;
      const c = costByName.get(mapped.costKey);
      if (c !== undefined) row.cost = c;
      rows.push(row);
    }
    if (rows.length !== 10) throw new Error(`pdr-bench: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
