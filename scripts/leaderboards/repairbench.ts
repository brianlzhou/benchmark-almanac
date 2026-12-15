// RepairBench: execution-based Java program repair leaderboard over Defects4J and GitBug-Java.
// Reads the embedded JSON payload in repairbench.github.io's live React bundle without executing JS.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://repairbench.github.io/';

interface Entry {
  name: string;
  hasTotalData?: boolean;
  release_date?: string;
  total_cost?: number;
  total_tokens?: number;
  'total_plausible@1'?: number;
  'total_ast_match@1'?: number;
  'defects4j_plausible@1'?: number;
  'gitbugjava_plausible@1'?: number;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const board: Leaderboard = {
  benchmark: 'repairbench',
  url: PAGE,
  feed: `${PAGE} (embedded dataset in main bundle)`,
  costPer: 'run',
  terms: 'Published publicly by ASSERT-KTH on GitHub Pages with robots.txt allowing all paths.',
  aliases: {
    'gemini-1.5-pro-001': 'gemini-1-5-pro-may-2024',
    'gemini-1.5-pro-002': 'gemini-1-5-pro-sept-2024',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'llama-3.1-405b-instruct': 'llama-3-1-405b',
    'mistral-large-2407': 'mistral-large-2-jul-2024',
    'mistral-large-2411': 'mistral-large-2-nov-2024',
    'grok-2-1212': 'grok-2-dec-2024',
    'deepseek-v3-2024-12-26': 'deepseek-v3',
    'deepseek-v3-0324': 'deepseek-v3-mar-2025',
    'deepseek-r1-2025-01-20': 'deepseek-r1',
    'deepseek-v2.5-2024-09-05': 'deepseek-v2-5-sep-2024',
    'codestral-2501': 'codestral',
    'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025',
    'mistral-small-2503': 'mistral-small-3-1',
    'gemini-2.5-pro-preview-03-25': 'gemini-2-5-pro-mar-2025',
    'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'command-a': 'cohere-command-a',
    'mistral-medium-2505': 'mistral-medium-3',
  },
  parts: {
    defects4j: { name: 'Defects4J (Plausible@1)', group: 'Suite', unit: '%' },
    gitbugJava: { name: 'GitBug-Java (Plausible@1)', group: 'Suite', unit: '%' },
  },
  stats: {
    astMatch: { name: 'AST Match@1', unit: '%', better: 'higher', note: 'Share of bugs repaired with an exact AST match to the reference patch.' },
    totalTokens: { name: 'Total tokens', unit: 'tokens', better: 'lower', note: 'Total prompt and completion tokens across all evaluated bugs.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const scriptMatch = html.match(/src=["'](\/static\/js\/main\.[^"']+\.js)["']/);
    if (!scriptMatch) throw new Error('RepairBench main JS bundle path missing');
    const js = await fetchText(new URL(scriptMatch[1], PAGE).href);

    const marker = "JSON.parse('{\"X\":";
    const startIdx = js.indexOf(marker);
    if (startIdx < 0) throw new Error('RepairBench embedded results payload missing');
    const jsonStart = startIdx + "JSON.parse('".length;
    let i = jsonStart;
    while (i < js.length && js[i] !== "'") i += js[i] === '\\' ? 2 : 1;
    const rawStr = js.slice(jsonStart, i).replace(/\\'/g, "'").replace(/\\\\/g, '\\');
    const payload = JSON.parse(rawStr) as { X: Entry[] };
    if (!Array.isArray(payload.X)) throw new Error('RepairBench entries array missing');

    const rows: LeaderboardRow[] = [];
    for (const r of payload.X) {
      if (!r.name || !r.hasTotalData || !isNum(r['total_plausible@1'])) continue;
      let rawName = r.name.trim();
      let setting: string | undefined;
      const effMatch = rawName.match(/-(high|medium|low)$/i);
      if (effMatch) {
        setting = effMatch[1].toLowerCase();
        rawName = rawName.slice(0, effMatch.index);
      }
      // RepairBench pins exact model release dates alongside names (e.g. deepseek-v3 = 2024-12-26 vs deepseek-v3-0324)
      const rel = r.release_date?.trim();
      if (rel === '2024-12-26' && rawName.toLowerCase() === 'deepseek-v3') rawName = 'deepseek-v3-2024-12-26';
      if (rel === '2025-01-20' && rawName.toLowerCase() === 'deepseek-r1') rawName = 'deepseek-r1-2025-01-20';
      if (rel === '2024-09-05' && rawName.toLowerCase() === 'deepseek-v2.5') rawName = 'deepseek-v2.5-2024-09-05';
      // Keep May 2024 codestral-2405 distinct from Jan 2025 codestral (codestral-2501) in data/models.json
      if (rawName.toLowerCase() === 'codestral-2405') rawName = 'Codestral 2405 (May 2024)';
      const hasPinned = /(?:20\d\d-\d\d-\d\d|20\d{6}|-\d{4}|-00[12]|-0324|-0528|-05-20|-04-14|-02-19|-12-12|-01-31|-04-16)$/i.test(rawName);

      const metrics: Record<string, number> = {};
      if (isNum(r['defects4j_plausible@1'])) metrics.defects4j = r['defects4j_plausible@1'] * 100;
      if (isNum(r['gitbugjava_plausible@1'])) metrics.gitbugJava = r['gitbugjava_plausible@1'] * 100;
      if (isNum(r['total_ast_match@1'])) metrics.astMatch = r['total_ast_match@1'] * 100;
      if (isNum(r.total_tokens) && r.total_tokens > 0) metrics.totalTokens = r.total_tokens;

      rows.push({
        model: guardFrontierSnapshot(rawName, hasPinned),
        score: r['total_plausible@1'] * 100,
        setting,
        cost: isNum(r.total_cost) && r.total_cost > 0 ? r.total_cost : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 20, 'RepairBench');
  },
};

export default board;
