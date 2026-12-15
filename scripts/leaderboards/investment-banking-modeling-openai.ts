// OpenAI Investment Banking Modeling Tasks: official comparison tables from GPT-5.5, GPT-5.4 and ChatGPT agent announcements.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiHtml, openaiSpecs, chartValues, OPENAI_TERMS } from '../lib/boards/openai.ts';
import { tables, num } from '../lib/html.ts';

const AGENT_PAGE = 'https://openai.com/index/introducing-chatgpt-agent/';
const GPT54_PAGE = 'https://openai.com/index/introducing-gpt-5-4/';
const GPT55_PAGE = 'https://openai.com/index/introducing-gpt-5-5/';

const board: Leaderboard = {
  benchmark: 'investment-banking-modeling-openai',
  static: 'paper',
  url: AGENT_PAGE,
  feed: `${GPT55_PAGE}, ${GPT54_PAGE}, and ${AGENT_PAGE}`,
  terms: OPENAI_TERMS,
  stats: {
    oracleAt64: { name: 'Oracle@64', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const byModel = new Map<string, LeaderboardRow>();

    // 1. Original ChatGPT agent Vega chart (Mean Accuracy + Oracle@64)
    const agentVals = chartValues(await openaiSpecs(AGENT_PAGE), 'Investment Banking Modeling Tasks');
    for (const model of new Set(agentVals.map((v) => String(v.model ?? '').trim()).filter(Boolean))) {
      const mean = agentVals.find((v) => v.model === model && v.metric === 'Mean Accuracy');
      const oracle = agentVals.find((v) => v.model === model && String(v.metric ?? '').startsWith('Oracle@64'));
      const score = typeof mean?.value === 'number' ? mean.value * 100 : undefined;
      if (score === undefined) continue;
      const metrics = typeof oracle?.value === 'number' ? { oracleAt64: oracle.value * 100 } : undefined;
      byModel.set(model, { model, score, metrics });
    }

    // 2. GPT-5.4 and GPT-5.5 official comparison tables
    for (const page of [GPT54_PAGE, GPT55_PAGE]) {
      const ts = tables(await openaiHtml(page));
      for (const t of ts) {
        const row = t.find((r) => r[0]?.text.startsWith('Investment Banking Modeling Tasks'));
        if (!row) continue;
        const headers = t[0].map((c) => c.text.replace(/\u2011/g, '-').trim());
        for (let i = 1; i < row.length; i++) {
          const model = headers[i];
          const score = num(row[i]?.text);
          if (model && score !== undefined) byModel.set(model, { model, score });
        }
      }
    }

    const rows = [...byModel.values()];
    if (!rows.length) throw new Error('Investment Banking Modeling Tasks rows missing');
    return rows;
  },
};

export default board;
