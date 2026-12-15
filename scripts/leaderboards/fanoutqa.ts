// FanOutQA (ACL 2024): multi-hop, multi-document Wikipedia question answering benchmark.
// Discovers the live Vite bundle linked from fanoutqa.com/leaderboard and statically parses its Closed Book (H0)
// and Open Book (G0) leaderboard arrays. Headline is GPT Judge answer accuracy (%) — the table's default sort
// metric — with Loose/Strict string accuracy, ROUGE-1/2/L, and BLEURT stored in stats.
// Oracle Evidence-Provided (K0) rows are excluded so gold-evidence upper bounds do not mix with closed/open book.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://fanoutqa.com/leaderboard';

interface FanOutEntry {
  name: string;
  details?: string;
  url?: string;
  acc?: { loose?: number; strict?: number };
  rouge?: {
    rouge1?: { fscore?: number };
    rouge2?: { fscore?: number };
    rougeL?: { fscore?: number };
  };
  bleurt?: number;
  gpt?: number;
}

function parseBundledArray(js: string, sectionTitle: string): FanOutEntry[] {
  // Find the compiled heading vnode variable (e.g. V0=P("h2",{class:"title"},"Closed Book",-1)),
  // then locate the Table data variable referenced right after that heading in App.
  const headingRe = new RegExp(`([A-Za-z0-9_$]+)=\\w+\\("h2",\\{class:"title"\\},"${sectionTitle}"`);
  const headingMatch = headingRe.exec(js);
  if (!headingMatch) throw new Error(`FanOutQA heading variable not found for ${sectionTitle}`);
  const headingVar = headingMatch[1].replace(/\$/g, '\\$');
  const bindRe = new RegExp(`\\[${headingVar},[^\\]]*?data:\\w+\\(([A-Za-z0-9_$]+)\\)`);
  const bindMatch = bindRe.exec(js);
  if (!bindMatch) throw new Error(`FanOutQA data variable binding not found for ${sectionTitle}`);
  const varName = bindMatch[1];
  const declRe = new RegExp(`(?:^|[,;\\s])${varName.replace(/\$/g, '\\$')}=\\[\\{name:"`);
  const decl = declRe.exec(js);
  if (!decl) throw new Error(`FanOutQA array literal ${varName} not found`);
  const arrStart = js.indexOf('[', decl.index);
  // Normalize minified JS literals (!0/!1, leading-dot floats .45, scientific 128e3) before jsLiteral.
  let depth = 0;
  let quoted = false;
  let end = arrStart;
  for (let i = arrStart; i < js.length; i++) {
    const c = js[i];
    if (quoted) {
      if (c === '\\') i++;
      else if (c === '"') quoted = false;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === '[' || c === '{') depth++;
    else if (c === ']' || c === '}') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  const rawSlice = js
    .slice(arrStart, end)
    .replace(/:!0\b/g, ':true')
    .replace(/:!1\b/g, ':false')
    .replace(/([:,[])(\.\d+)/g, '$10$2');
  return jsLiteral<FanOutEntry[]>(rawSlice, 0);
}

function modelIdFromEntry(e: FanOutEntry): string {
  // `details` pins the exact checkpoint, e.g. "gpt-4-0125-preview (February 2024)" or "gpt-4o-2024-05-13".
  const det = e.details?.replace(/\s*\([^)]*\)\s*$/, '').trim();
  if (det) return guardSnapshot(det);
  return guardSnapshot(e.name);
}

const board: Leaderboard = {
  benchmark: 'fanoutqa',
  url: PAGE,
  feed: `${PAGE} (bundled leaderboard data for Open Book and Closed Book)`,
  headline: 'Open Book GPT Judge answer accuracy (%), with Closed Book GPT Judge accuracy, Loose/Strict string accuracy, ROUGE, and BLEURT reported in stats.',
  terms: 'Public research leaderboard published by the FanOutQA authors. Robots.txt allows crawling all paths.',
  aliases: {
    'gpt-4-0125-preview': 'gpt-4-turbo-jan-2024',
    'gpt-3.5-turbo-1106': 'gpt-3-5-turbo-nov-2023',
    'gpt-4-0613': 'gpt-4-jun-2023',
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'mistralai/Mistral-Large-Instruct-2407': 'mistral-large-2-jul-2024',
  },
  stats: {
    closedBook: { name: 'Closed Book GPT Judge', unit: '%', better: 'higher' },
    looseAcc: { name: 'Loose Accuracy', unit: '%', better: 'higher' },
    strictAcc: { name: 'Strict Accuracy', unit: '%', better: 'higher' },
    rouge1: { name: 'ROUGE-1 F1', unit: '%', better: 'higher' },
    rouge2: { name: 'ROUGE-2 F1', unit: '%', better: 'higher' },
    rougeL: { name: 'ROUGE-L F1', unit: '%', better: 'higher' },
    bleurt: { name: 'BLEURT', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const scriptSrc = html.match(/<script[^>]+src="([^"]*\/assets\/index-[^"]+\.js)"/i)?.[1];
    if (!scriptSrc) throw new Error('FanOutQA JS bundle script tag not found');
    const js = await fetchText(new URL(scriptSrc, PAGE).href);
    const closed = parseBundledArray(js, 'Closed Book');
    const open = parseBundledArray(js, 'Open Book');
    const closedByModel = new Map<string, number>();
    for (const e of closed) {
      if (typeof e.gpt === 'number' && Number.isFinite(e.gpt)) {
        closedByModel.set(modelIdFromEntry(e), round(e.gpt * 100, 2));
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const e of open) {
      if (typeof e.gpt !== 'number' || !Number.isFinite(e.gpt)) continue;
      const model = modelIdFromEntry(e);
      const metrics: Record<string, number> = {};
      const cb = closedByModel.get(model);
      if (cb !== undefined) metrics.closedBook = cb;
      if (typeof e.acc?.loose === 'number') metrics.looseAcc = round(e.acc.loose * 100, 2);
      if (typeof e.acc?.strict === 'number') metrics.strictAcc = round(e.acc.strict * 100, 2);
      if (typeof e.rouge?.rouge1?.fscore === 'number') metrics.rouge1 = round(e.rouge.rouge1.fscore * 100, 2);
      if (typeof e.rouge?.rouge2?.fscore === 'number') metrics.rouge2 = round(e.rouge.rouge2.fscore * 100, 2);
      if (typeof e.rouge?.rougeL?.fscore === 'number') metrics.rougeL = round(e.rouge.rougeL.fscore * 100, 2);
      if (typeof e.bleurt === 'number') metrics.bleurt = round(e.bleurt * 100, 2);
      rows.push({
        model,
        score: round(e.gpt * 100, 2),
        link: e.url && /^https?:\/\//.test(e.url) ? e.url : undefined,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`FanOutQA expected >= 10 Open Book rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
