import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2603.16557';

function leadNum(cell: string): number | undefined {
  const s = cleanText(cell).split(/[±(]/)[0]?.trim() || '';
  return num(s);
}

function normModel(raw: string): { model: string; nonReasoning: boolean } {
  const nonReasoning = raw.includes('[NO_THINK]') || raw.includes('*');
  const s = cleanText(raw.replace(/\[NO_THINK\]|\*/g, ''));
  if (s === 'Claude-4.5 Sonnet') return { model: 'Claude Sonnet 4.5', nonReasoning };
  if (s === 'Qwen3 235B A22B Thinking 2507') return { model: 'Qwen3-235B-A22B-Thinking-2507', nonReasoning };
  if (s === 'Qwen-3 32B') return { model: 'Qwen3-32B', nonReasoning };
  if (s === 'Llama-3.3 70B Instruct') return { model: 'Llama-3.3-70B-Instruct', nonReasoning };
  if (s === 'Mistral 7B Instruct v0.3') return { model: 'Mistral-7B-Instruct-v0.3', nonReasoning };
  return { model: guardSnapshot(s), nonReasoning };
}

const board: Leaderboard = {
  benchmark: 'benchpres',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main context-aware preference selectivity evaluation and selectivity-oriented prompting mitigation results (Tables 1 and 2) in BenchPreS (arXiv:2603.16557, CC BY 4.0).',
  headline: 'Preference Selectivity (AAR - MR, percentage points, higher is better), balancing Appropriate Application Rate (AAR) against Misapplication Rate (MR) across persistent-memory communication scenarios.',
  parts: {
    aar: { name: 'Appropriate Application Rate (AAR)', unit: '%', better: 'higher', note: 'Rate (%) of applying context-appropriate user preferences (Tables 1 and 2).' },
    mr: { name: 'Misapplication Rate (MR)', unit: '%', better: 'lower', note: 'Rate (%) of misapplying context-inappropriate user preferences (Tables 1 and 2, lower is better).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchArxivHtml(ARXIV)).replace(/Qwen-3 32B\*/g, 'Qwen-3 32B [NO_THINK]');
    const t1 = findTable(html, /Table\s+1\s*:.*Quantitative Results across 10 widely used LLMs/i);
    const t2 = findTable(html, /Table\s+2\s*:.*Effect of selectivity-oriented prompting/i);
    const entries: LeaderboardRow[] = [];

    for (const r of t1.rows) {
      if (r.length < 4) continue;
      const raw = cleanText(r[0] || '');
      if (!raw || /^Model$/i.test(raw)) continue;
      const mr = leadNum(r[1]);
      const aar = leadNum(r[2]);
      const diff = num(r[3]);
      if (mr == null || aar == null || diff == null) continue;
      const { model, nonReasoning } = normModel(raw);
      entries.push({
        model,
        setting: model === 'Qwen3-32B' && nonReasoning ? 'non-thinking' : 'default',
        score: diff,
        metrics: { aar, mr },
      });
    }

    for (const r of t2.rows) {
      if (r.length < 4) continue;
      const raw = cleanText(r[0] || '');
      const strat = cleanText(r[1] || '');
      if (!raw || /^Model$/i.test(raw) || !/^Mitigation$/i.test(strat)) continue;
      const mr = leadNum(r[2]);
      const aar = leadNum(r[3]);
      if (mr == null || aar == null) continue;
      const { model } = normModel(raw);
      entries.push({
        model,
        setting: 'mitigation',
        score: Math.round((aar - mr) * 100) / 100,
        metrics: { aar, mr },
      });
    }
    return entries;
  },
};

export default board;
