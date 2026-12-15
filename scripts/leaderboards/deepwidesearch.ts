import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

import { flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const ARXIV = '2510.20168';

const MODEL_MAP: Record<string, string> = {
  'OpenAI o3-mini': 'o3-mini',
  'Claude sonnet 4': 'Claude Sonnet 4',
  'Qwen-Max': 'Qwen-Max (snapshot unspecified)',
  'Qwen3-235B-A22B-Instruct': 'Qwen3-235B-A22B-Instruct-2507',
};

export default {
  benchmark: 'deepwidesearch',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DeepWideSearch (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  harnesses: 'system',
  headline: 'DeepWideSearch exact-match Success Rate Avg@4 (%) across 220 deep-and-wide search queries from Table 2, with Success Rate Pass@4, Row F1, Item F1, Column F1, and Core Entity Accuracy in stats.',
  stats: {
    approxCost: { name: 'Approximate cost per question', unit: 'usd', better: 'lower', note: 'The authors mark each Table 3 dollar amount as approximate.' },
    inputTokens: { name: 'Average input tokens per question', unit: 'tokens', better: 'lower' },
    successPass4: { name: 'Success Rate (Pass@4)', unit: '%', better: 'higher' },
    rowF1Avg4: { name: 'Row F1 (Avg@4)', unit: '%', better: 'higher' },
    rowF1Max4: { name: 'Row F1 (Max@4)', unit: '%', better: 'higher' },
    itemF1Avg4: { name: 'Item F1 (Avg@4)', unit: '%', better: 'higher' },
    itemF1Max4: { name: 'Item F1 (Max@4)', unit: '%', better: 'higher' },
    columnF1Avg4: { name: 'Column F1 (Avg@4)', unit: '%', better: 'higher' },
    columnF1Max4: { name: 'Column F1 (Max@4)', unit: '%', better: 'higher' },
    ceAccAvg4: { name: 'Core Entity Accuracy (Avg@4)', unit: '%', better: 'higher' },
    ceAccPass4: { name: 'Core Entity Accuracy (Pass@4)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Main results on our proposed DeepWideSearch/i.test(x.caption),
    );
    if (!t) throw new Error('deepwidesearch: Table 2 not found');

    // The token headings contain nested layout tables. Use the flattened grid here.
    const usage = flatPaperTables(html).map(grid).find((g) => g[0]?.join('|') === 'Agents|Input Token|Output Token|Cost ($)');
    if (!usage) throw new Error('DeepWideSearch Table 3 missing');
    const tokenCount = (cell: string) => {
      const m = cell.match(/^(\d+(?:\.\d+)?)(K|M)$/);
      if (!m) throw new Error('Unexpected DeepWideSearch token count');
      return Number(m[1]) * (m[2] === 'K' ? 1000 : 1000000);
    };
    const resources = new Map<string, { inputTokens: number; tokens: number; approxCost: number }>();
    for (const [agent, input, output, cost] of usage.slice(1)) {
      const match = cost.replace(/^\\boldsymbol\{(.*)\}$/, '$1').match(/^\\approx\s+(\d+(?:\.\d+)?)$/);
      if (!match || resources.has(agent)) throw new Error('Unexpected DeepWideSearch cost row ' + agent);
      resources.set(agent, { inputTokens: tokenCount(input), tokens: tokenCount(output), approxCost: Number(match[1]) });
    }
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-source LLMs') { open = true; continue; }
      if (groupLabel === 'Closed-source LLMs') { open = false; continue; }
      if (groupLabel === 'Open-source Agent Framework with Advanced LLMs') { open = undefined; continue; }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /LLMs$|Agent Framework/i.test(raw)) continue;

      const srAvg = firstNum(r[1]);
      if (srAvg === undefined) continue;

      const metrics: Record<string, number> = {};
      const keys = [
        'successPass4',
        'rowF1Avg4',
        'rowF1Max4',
        'itemF1Avg4',
        'itemF1Max4',
        'columnF1Avg4',
        'columnF1Max4',
        'ceAccAvg4',
        'ceAccPass4',
      ] as const;
      keys.forEach((k, idx) => {
        const v = firstNum(r[idx + 2]);
        if (v !== undefined) metrics[k] = round(v, 2);
      });

      const agentM = raw.match(/^(OWL|Smolagents|WebSailor)\s*\(([^)]+)\)$/i);
      if (agentM) {
        const harness = agentM[1].trim();
        const inner = agentM[2].trim();
        const mapped = MODEL_MAP[inner] ?? inner;
        // Table 3 has no score counterpart for OWL (GPT-5). Apply the existing
        // Claude sonnet 4 spelling alias to the exact harness + model pair.
        const matchKey = harness + ' (' + mapped + ')';
        const usageRow = resources.get(matchKey);
        if (usageRow) {
          metrics.inputTokens = usageRow.inputTokens;
          metrics.approxCost = usageRow.approxCost;
          resources.delete(matchKey);
        }
        rows.push({
          model: guardSnapshot(mapped),
          harness,
          ...(usageRow ? { tokens: usageRow.tokens } : {}),
          score: round(srAvg, 2),
          metrics,
        });
      } else {
        const mapped = MODEL_MAP[raw] ?? raw;
        rows.push({
          model: guardSnapshot(mapped),
          setting: 'No Tools',
          ...(open !== undefined ? { open } : {}),
          score: round(srAvg, 2),
          metrics,
        });
      }
    }

    if ([...resources.keys()].some((key) => key !== 'OWL (GPT-5)'))
      throw new Error('DeepWideSearch: unmatched Table 3 resources');
    if (rows.length < 18) throw new Error(`deepwidesearch: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
