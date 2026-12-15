// The source reports no overall score. The headline is the plain mean of the 10 parts, computed by this importer.
// Voice Arena tests four conversational behaviors. Each language's published score averages their success rates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://voicearena.com/full-duplex-bench';
const languages = ['Indian English', 'Hindi', 'Bengali', 'Punjabi', 'Gujarati', 'Marathi', 'Kannada', 'Telugu', 'Tamil', 'Malayalam'];
const keys = ['pauseSr', 'turnSr', 'turnLatency', 'bcSr', 'bcJsd', 'bcFreq', 'intSr', 'intLatency', 'intRating', 'avgSr'];
const metricNames: Record<string, { name: string; unit: string; better?: 'higher'|'lower'; note?: string }> = {
  pauseSr: { name: 'Pause success rate', unit: '%', better: 'higher' }, turnSr: { name: 'Turn success rate', unit: '%', better: 'higher' },
  turnLatency: { name: 'Turn latency', unit: 'seconds', better: 'lower' }, bcSr: { name: 'Backchannel success rate', unit: '%', better: 'higher' },
  bcJsd: { name: 'Backchannel Jensen Shannon divergence', unit: 'score', better: 'lower' }, bcFreq: { name: 'Backchannel frequency', unit: 'score', note: 'Frequency measured on a 0 to 1 scale.' },
  intSr: { name: 'Interruption success rate', unit: '%', better: 'higher' }, intLatency: { name: 'Interruption latency', unit: 'seconds', better: 'lower' },
  intRating: { name: 'Interruption rating', unit: 'rating', better: 'higher' },
};
const stats = Object.fromEntries(languages.flatMap(language => Object.entries(metricNames).map(([key, value]) => [language.replaceAll(' ', '') + '_' + key, { ...value, name: language + ' ' + value.name }])));
function sliceBalanced(source: string, start: number): string {
  const open = source[start], close = open === '[' ? ']' : '}';
  let depth = 0, inString = false;
  for (let i = start; i < source.length; i++) {
    const ch = source[i];
    if (inString) { if (ch === '\\') i++; else if (ch === '"') inString = false; continue; }
    if (ch === '"') { inString = true; continue; }
    if (ch === open) depth++;
    else if (ch === close && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error('Unterminated leaderboard data literal');
}

function parseJsLiteral<T>(source: string, name: string): T {
  const match = new RegExp(`(?:^|[,;\\s])${name.replace('$', '\\$')}=([\\[{])`).exec(source);
  if (!match) throw new Error('Missing leaderboard data ' + name);
  const raw = sliceBalanced(source, match.index + match[0].length - 1);
  const json = raw.replace(/([{,]\s*)([A-Za-z_$][\w$]*)\s*:/g, '$1"$2":').replace(/([\[,:]-?)\.(\d)/g, '$10.$2');
  return JSON.parse(json) as T;
}

const board: Leaderboard = {
  benchmark: 'full-duplex-bench-voicearena', url: 'https://voicearena.com/full-duplex-bench', feed, terms: 'Voice Arena publishes its public leaderboard at https://voicearena.com/full-duplex-bench.',
  parts: Object.fromEntries(languages.map(name => [name.replaceAll(' ', ''), name])),
  stats,
  headline: 'Voice Arena reports no cross-language score, so this is the plain mean of its ten language success rates.',
  async fetch() {
    const html = await fetchText(feed);
    const main = /<script[^>]+src="([^"]*\/assets\/index-[^"]+\.js)"/.exec(html)?.[1];
    if (!main) throw new Error('Missing application bundle');
    const indexUrl = new URL(main, feed);
    const index = await fetchText(indexUrl.href);
    const chunk = /assets\/((?:FdbCaseViewer|fdbExamples)-[^".]+\.js)/.exec(index)?.[1];
    if (!chunk) throw new Error('Missing leaderboard bundle');
    const source = await fetchText(new URL(chunk, indexUrl).href);
    const columns = /language:\w+,model:\w+,([^}]+)\}\)\)/.exec(source)?.[1].split(',').map(field => field.split(':')[0]);
    if (columns?.join() !== keys.join()) throw new Error('Changed results columns');
    const names = new Map(Array.from(source.matchAll(/\{key:"([^"]+)",name:"([^"]+)",maker:/g), m => [m[1], m[2]]));
    const builder = /\[([^\]]+)\]\.map\(\(\[(\w+),(\w+)[^\]]*\]\)=>\{const \w+=\3==="human"\?void 0:(\w+)\[\2\]\[\3\];if\(\3!=="human"&&!\w+\)throw new Error\(`Full Duplex Bench: no revised backchanneling value[\s\S]*?const \w+=\3==="human"\?void 0:(\w+)\[\2\]\[\3\];/.exec(source);
    if (!builder) throw new Error('Missing revised leaderboard table');
    const [, spreadExpr, , , revisedBcVar, revisedJsdVar] = builder;
    const revisedBc = parseJsLiteral<Record<string, Record<string, [number, number]>>>(source, revisedBcVar);
    const revisedJsd = parseJsLiteral<Record<string, Record<string, [number, number]>>>(source, revisedJsdVar);
    const rawByKey = new Map<string, (string | number | null)[]>();
    for (const part of spreadExpr.split(',')) {
      const m = /^\.\.\.([A-Za-z_$][\w$]*)(?:\.filter\((.+)\))?$/.exec(part.trim());
      if (!m) throw new Error('Unexpected table spread ' + part);
      const [, arrName, filterExpr = ''] = m;
      const excluded = new Map<string, Set<string>>();
      for (const fn of filterExpr.matchAll(/!([A-Za-z_$][\w$]*)\(/g)) {
        const def = new RegExp(`(?:^|[,;\\s])${fn[1].replace('$', '\\$')}=\\w+=>\\w+\\[1\\]==="([^"]+)"&&!([A-Za-z_$][\\w$]*)\\.includes\\(\\w+\\[0\\]\\)`).exec(source);
        if (def) excluded.set(def[1], new Set(parseJsLiteral<string[]>(source, def[2])));
      }
      for (const row of parseJsLiteral<(string | number | null)[][]>(source, arrName)) {
        const [language, id] = row;
        if (typeof language !== 'string' || typeof id !== 'string') throw new Error('Invalid model-language row');
        const keep = excluded.get(id);
        if (keep && !keep.has(language)) continue;
        rawByKey.set(language + '\0' + id, row);
      }
    }
    const byModel = new Map<string, Record<string, number>>();
    for (const row of rawByKey.values()) {
      const [language, id, ...rawCells] = row as [string, string, ...(number | null)[]];
      if (!languages.includes(language) || id === 'human') continue;
      if (!names.has(id)) throw new Error('Unknown model ' + id);
      const bc = revisedBc[language]?.[id];
      const jsd = revisedJsd[language]?.[id];
      if (!bc || !jsd || rawCells.length !== keys.length) throw new Error('Invalid model-language row');
      const cells = rawCells.map(cell => cell === null ? undefined : Number(cell));
      [cells[3], cells[9]] = bc;
      [cells[4], cells[5]] = jsd;
      if (!Number.isFinite(cells[9])) throw new Error('Invalid model-language row');
      const lang = language.replaceAll(' ', '');
      const metrics = byModel.get(id) ?? {};
      metrics[lang] = cells[9]!;
      cells.forEach((value, i) => { if (value !== undefined && i !== 9) metrics[lang + '_' + keys[i]] = value; });
      byModel.set(id, metrics);
    }
    const rows: LeaderboardRow[] = [];
    for (const [id, metrics] of byModel) {
      const scores = Object.keys(board.parts!).map(lang => metrics[lang]);
      if (!scores.every(Number.isFinite)) continue;
      const name = names.get(id)!;
      const thinking = name.endsWith(' Extended Thinking');
      rows.push({ model: thinking ? name.slice(0, -' Extended Thinking'.length) : name, setting: thinking ? 'Extended Thinking' : undefined,
        metrics, score: scores.reduce((sum, n) => sum + n, 0) / scores.length });
    }
    return checked(rows, 3);
  },
};
export default board;
