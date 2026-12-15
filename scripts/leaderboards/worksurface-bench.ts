// Tables 4 and 5 report the same four models in the same six settings.
// Each model cell spans six rows. A setting name must never become a model.
import { createHash } from 'node:crypto';
import type { Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const FEED = 'https://arxiv.org/html/2607.25765';

const rows = Array.from({ length: 24 }, (_, i) => i + 2);
// Sections 5.1 and 9 identify the requested APIs. This July 2026 paper predates DeepSeek V4 Pro 0813.
// Preserve the board's original four model IDs. Do not infer run dates from model releases.
const apis = ['gpt-4o-mini', 'deepseek-v4-pro', 'gemini-3.1-pro-preview', 'gpt-5.5'];
const board: Leaderboard = {
  benchmark: 'worksurface-bench',
  static: 'paper',
  url: FEED,
  feed: FEED,
  terms: 'arXiv permits these HTML paths under robots.txt. Results are attributed to the paper authors.',
  headline: 'Table 4 reports the aggregate (%) across 1,151 tasks. The ranking includes two Gold settings that supply the required source types. Models still retrieve evidence and answer.',
  aliases: {
    'gpt-4o-mini': 'gpt-4o-mini',
    'deepseek-v4-pro': 'deepseek-v4-pro',
    'gemini-3.1-pro-preview': 'gemini-3-1-pro',
    'gpt-5.5': 'gpt-5-5',
  },
  stats: {
    routePrecision: { name: 'Route precision', unit: '%', better: 'higher' },
    routeRecall: { name: 'Route recall', unit: '%', better: 'higher' },
    routeF1: { name: 'Route F1', unit: '%', better: 'higher',
      note: 'Table 4 leaves routing measures blank for No-tool. The paper assigns zero to routing in its aggregate.' },
    evidence: { name: 'Evidence', unit: '%', better: 'higher' },
    answer: { name: 'Answer', unit: '%', better: 'higher' },
    efficiency: { name: 'Efficiency', unit: '%', better: 'higher' },
  },
  parts: {
    ragAnswer: { name: 'RAG answer score', group: 'Answer by task type', unit: '%' },
    tableAnswer: { name: 'Table answer score', group: 'Answer by task type', unit: '%' },
    graphAnswer: { name: 'Graph answer score', group: 'Answer by task type', unit: '%' },
    crossAnswer: { name: 'Cross-surface answer score', group: 'Answer by task type', unit: '%' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    // The grid omits the requested API identifiers, the Gold protocol and retry policy.
    // Check the method paragraphs before attributing any scores to specific models.
    if (!html.includes('arXiv:2607.25765v1 [cs.CL] 28 Jul 2026')) throw new Error('WorkSurface edition changed');
    const paragraphs = [...html.matchAll(/<div id="([^"]+)" class="ltx_para ltx_noindent">[\s\S]*?<\/div>/g)];
    for (const [id, digest] of Object.entries({
      'S5.SS1.SSS0.Px1.p1': 'f889907865cbdf988835',
      'S5.SS1.SSS0.Px2.p1': 'a9606a1d8db500cc2b35',
      'S9.SS0.SSS0.Px2.p1': '7bc7dc1e4f3277294d89',
    })) {
      const matches = paragraphs.filter((p) => p[1] === id);
      if (matches.length !== 1 || createHash('sha256').update(matches[0][0]).digest('hex').slice(0, 20) !== digest) {
        throw new Error('WorkSurface methods changed at ' + id);
      }
    }
    return publishedRows(html, [{
      anchor: 'S3.T4', digest: '4a2a7d690bc39d8f07dc', figureDigest: '12d1091adfa9fa9f9762',
      rows, model: 0, setting: 1, score: 8,
      names: Object.fromEntries(rows.map((row, i) => [row, apis[Math.floor(i / 6)]])),
      trialCount: 1, // Section 9 retains one trajectory per task, model and setting.
      metrics: { routePrecision: 2, routeRecall: 3, routeF1: 4, evidence: 5, answer: 6, efficiency: 7 },
      // These four percentages score answers by task type. They are not alternate aggregate scores.
      supplements: [{
        anchor: 'S3.T5', digest: 'd340929decb59e194c2e', figureDigest: '8672960347b113b97a08',
        rows, model: 0, metrics: { ragAnswer: 2, tableAnswer: 3, graphAnswer: 4, crossAnswer: 5 },
      }],
    }]);
  },
};
export default board;
