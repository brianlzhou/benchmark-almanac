// The default page follows the newest snapshot, including narrower repeated-run experiments.
// The authors' September 28 snapshot preserves the 100-problem comparison and its full table.
// Report each setup separately. Solver attempts may include retries and reused answers.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const URL = 'https://math.sciencebench.ai/benchmarks/2026-09-28';
const parseTok = (s: string) => {
  const m = s.match(/([\d.]+)\s*([KMB])/i);
  if (!m) return undefined;
  const u = m[2].toUpperCase();
  return Number(m[1]) * (u === 'B' ? 1e9 : u === 'M' ? 1e6 : 1e3);
};

const board: Leaderboard = {
  benchmark: 'leipzig-benchmark',
  url: URL,
  feed: URL,
  terms: 'Server-rendered public page; the site serves no robots.txt (404) and publishes no terms.',
  stats: {
    failures: { name: 'Failures', unit: 'count', better: 'lower', note: 'Runs that returned no answer due to an API error or timeout.' },
    totalTokens: { name: 'Total tokens per problem', unit: 'tokens', better: 'lower', note: 'Average total tokens per problem across the 100 problems.' },
    inputTokens: { name: 'Input tokens per problem', unit: 'tokens', better: 'lower', note: 'Average input tokens per problem across the 100 problems.' },
    attempts: { name: 'Solver attempts', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rawHtml = await fetchText(URL);
    const rawTable = tables(rawHtml).find((rows) => rows[0]?.some((c) => c.text.startsWith('Effort')) && rows[0]?.some((c) => c.text === 'Correct Answer'));
    const html = rawHtml.replace(/<span\b[^>]*role="tooltip"[^>]*>[\s\S]*?<\/span>/g, '');
    const t = tables(html).find((rows) => rows[0]?.some((c) => c.text === 'Effort') && rows[0]?.some((c) => c.text === 'Correct Answer'));
    if (!rawHtml.includes('<title>ScienceBench · Leipzig Benchmark results, September 28, 2026</title>') ||
        !rawHtml.includes('Share of the 100 research-level problems that each model answered correctly.') ||
        t?.length !== 21 || rawTable?.length !== t.length ||
        t[0].map(c => c.text).join('|') !== 'Model Name|Effort|Web Search|Code Execution|Failures|Correct Answer|Tokens') throw new Error('Leipzig model scores table not found');
    const h = t[0].map((c) => c.text);
    const [iModel, iEffort, iWeb, iCode, iFail, iScore, iTokens] = ['Model Name', 'Effort', 'Web Search', 'Code Execution', 'Failures', 'Correct Answer', 'Tokens'].map((k) => h.indexOf(k));
    return t.slice(1).map((r, idx) => {
      const effort = (r[iEffort]?.text ?? '').split(/\s+/)[0]?.toLowerCase();
      const tools = [r[iWeb]?.text === '✓' ? 'web search' : '', r[iCode]?.text === '✓' ? 'code' : ''].filter(Boolean);
      const setting = [effort && effort !== 'default' ? effort : '', ...tools].filter(Boolean).join(', ');
      const metrics: Record<string, number> = {};
      if (iFail >= 0) {
        const failText = r[iFail]?.text ?? '';
        const failNum = num(failText);
        metrics.failures = failNum !== undefined ? failNum : /ndash|mdash|[–—-]/.test(failText) ? 0 : NaN;
        if (!Number.isFinite(metrics.failures)) delete metrics.failures;
      }
      let tokens: number | undefined;
      if (iTokens >= 0) {
        const tokVis = r[iTokens]?.text ?? '';
        const tokRaw = rawTable?.[idx + 1]?.[iTokens]?.text ?? tokVis;
        const total = parseTok(tokVis);
        const inp = tokRaw.match(/([\d.]+\s*[KMB])\s*input/i);
        const out = tokRaw.match(/([\d.]+\s*[KMB])\s*output/i);
        const att = tokRaw.match(/(\d+)\s+solver attempts/i);
        if (total !== undefined) metrics.totalTokens = Math.round(total / 100);
        if (inp) { const v = parseTok(inp[1]); if (v !== undefined) metrics.inputTokens = Math.round(v / 100); }
        if (out) { const v = parseTok(out[1]); if (v !== undefined) tokens = Math.round(v / 100); }
        if (att) metrics.attempts = Number(att[1]);
      }
      return {
        model: (r[iModel]?.attrs['data-value'] ?? r[iModel]?.text ?? '').replace(/\*$/, ''),
        score: num(r[iScore]?.text) ?? NaN,
        setting: setting || undefined,
        tokens,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      };
    });
  },
};
export default board;
