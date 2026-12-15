import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.06041';

// Exact model identifiers verified in Table 5
const VERSION_MAP: Record<string, string> = {
  'gpt-5.4-2026-03-05': 'GPT-5.4',
  'gpt-5.4-mini-2026-03-05': 'GPT-5.4 Mini',
  'claude-sonnet-5': 'Claude Sonnet 5',
  'claude-haiku-4-5-20251001': 'claude-haiku-4-5-20251001',
  'gemini-3.5-flash': 'Gemini 3.5 Flash',
  'gemini-3.1-flash-lite': 'Gemini 3.1 Flash Lite Preview',
  'deepseek-v4-pro': 'DeepSeek-V4-Pro',
  'deepseek-v4-flash': 'DeepSeek-V4-Flash',
  'mistral-medium-3-5': 'Mistral Medium 3.5',
  'mistral-small-2603': 'Mistral Small 4',
  'codestral-2508': 'Codestral-2508',
  'ministral-14b-2512': 'Ministral 3 14B',
  'olmo-3.1-32b-think': 'Olmo-3.1-32B-Think',
  'olmo-3-7b-think': 'Olmo-3-7B-Think',
  'openreasoning-nemotron-32b': 'OpenReasoning-Nemotron-32B',
  'openreasoning-nemotron-7b': 'OpenReasoning-Nemotron-7B',
  'opencodereasoning-nemotron-1.1-32b': 'OpenCodeReasoning-Nemotron-1.1-32B',
  'opencodereasoning-nemotron-1.1-7b': 'OpenCodeReasoning-Nemotron-1.1-7B',
  'qwen3-32b': 'Qwen3-32B',
  'qwen3-14b': 'Qwen3-14B',
  'qwen3-8b': 'Qwen3-8B',
  'moonshotai/kimi-k2.7-code': 'Kimi K2.7 Code',
  'moonshotai/kimi-k2.6': 'Kimi K2.6',
  'google/gemma4:26b-a4b': 'Gemma 4 26B A4B',
  'google/gemma4:e4b': 'Gemma 4 E4B',
};

const leaderboard: Leaderboard = {
  benchmark: 'langchoicebench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Suitable Language Rate (SLR, %) across 28 non-Python-favored software projects (Table 3)',
  terms: `Scores parsed from Table 3 and Table 5 of the LangChoiceBench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    rir: { name: 'RIR', note: 'Recommended implementation rate (%)', unit: '%', better: 'higher' },
    pyIr: { name: 'PyIR', note: 'Python implementation rate (%)', unit: '%', better: 'lower' },
    pyRr: { name: 'PyRR', note: 'Python recommendation rate (%)', unit: '%', better: 'lower' },
    ria: { name: 'RIA', note: 'Recommendation-implementation agreement', unit: 'score', better: 'higher' },
    eld: { name: 'ELD', note: 'Effective language diversity', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tRes = tables.find((t) => /Table\s+3\b/i.test(t.caption) && t.rows.some((r) => /\bSLR\b/.test(r.join(' '))));
    if (!tRes) throw new Error('langchoicebench: Table 3 not found');

    const tVer = tables.find((t) => /Table\s+5\b/i.test(t.caption) && t.rows.some((r) => /gpt-5\.4-2026-03-05/i.test(r.join(' '))));
    const versionByDisplay = new Map<string, string>();
    if (tVer) {
      for (const r of tVer.rows) {
        if (r.length < 2) continue;
        const disp = cleanModel(r[0] ?? '');
        const ver = (r[1] ?? '').trim().toLowerCase();
        if (disp && ver && !/^model$/i.test(disp)) {
          versionByDisplay.set(disp.toLowerCase(), VERSION_MAP[ver] ?? ver);
        }
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of tRes.rows) {
      if (r.length < 7) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|average)$/i.test(raw)) continue;
      const slr = firstNum(r[6] ?? '');
      if (slr === undefined) continue;

      const metrics: Record<string, number> = {};
      const pyIr = firstNum(r[1] ?? '');
      const pyRr = firstNum(r[2] ?? '');
      const rir = firstNum(r[3] ?? '');
      const ria = firstNum(r[4] ?? '');
      const eld = firstNum(r[5] ?? '');
      if (rir !== undefined) metrics.rir = round2(rir);
      if (pyIr !== undefined) metrics.pyIr = round2(pyIr);
      if (pyRr !== undefined) metrics.pyRr = round2(pyRr);
      if (ria !== undefined) metrics.ria = round2(ria);
      if (eld !== undefined) metrics.eld = round2(eld);

      out.push({
        model: versionByDisplay.get(raw.toLowerCase()) ?? raw,
        score: round2(slr),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
