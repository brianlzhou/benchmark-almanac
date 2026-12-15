import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2304.07880';

function outerTableRows(figureHtml: string): string[][] {
  const start = figureHtml.indexOf('<table');
  if (start < 0) return [];
  const sub = figureHtml.slice(start);
  const rows: string[][] = [];
  let depth = 0;
  let rowStart = -1;
  const tagRe = /<\/?(?:table|tr)\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(sub))) {
    const tag = m[0].toLowerCase();
    if (tag.startsWith('<table')) depth++;
    else if (tag.startsWith('</table')) {
      depth--;
      if (depth === 0) break;
    } else if (depth === 1 && tag.startsWith('<tr')) {
      rowStart = m.index;
    } else if (depth === 1 && tag.startsWith('</tr') && rowStart >= 0) {
      const rhtml = sub.slice(rowStart, m.index + m[0].length);
      const cells: string[] = [];
      let cd = 0;
      let cs = -1;
      const cRe = /<\/?(?:table|td|th)\b[^>]*>/gi;
      let cm: RegExpExecArray | null;
      while ((cm = cRe.exec(rhtml))) {
        const ct = cm[0].toLowerCase();
        if (ct.startsWith('<table')) cd++;
        else if (ct.startsWith('</table')) cd--;
        else if (cd === 0 && (ct.startsWith('<td') || ct.startsWith('<th'))) cs = cm.index;
        else if (cd === 0 && (ct.startsWith('</td') || ct.startsWith('</th')) && cs >= 0) {
          cells.push(rhtml.slice(cs, cm.index).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
          cs = -1;
        }
      }
      rows.push(cells);
      rowStart = -1;
    }
  }
  return rows;
}

function cleanModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^GPT-4$/i.test(s)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT-3\.5-turbo$/i.test(s)) return 'GPT-3.5-Turbo (snapshot unspecified)';
  return s;
}

export default {
  benchmark: 'imdb-pt',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 3 of arXiv:2304.07880 (Pires et al., Maritaca AI, 2023).',
  headline: 'Few-shot sentiment classification accuracy (%) on Portuguese translated IMDB (IMDB-PT) from Table 3 of arXiv:2304.07880.',
  aliases: {
    'OPT-66B': 'opt-66b',
    'GPT-J': 'gpt-j-6b',
    'LLAMA-7B': 'llama-7b',
    'LLAMA-65B': 'llama-65b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const figRe = /<figure[^>]*class="[^"]*ltx_table[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi;
    let figHtml: string | undefined;
    let m: RegExpExecArray | null;
    while ((m = figRe.exec(html))) {
      const plain = m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      if (/Table\s*3:\s*Results per dataset/i.test(plain) && /IMDB\s*\(Acc\)/i.test(plain)) {
        figHtml = m[1];
        break;
      }
    }
    if (!figHtml) throw new Error('imdb-pt: Table 3 not found');
    const gridRows = outerTableRows(figHtml);
    const hdr = gridRows.find((r) => r.some((c) => /^IMDB\s*\(Acc\)$/i.test(c)));
    if (!hdr) throw new Error('imdb-pt: IMDB (Acc) header not found');
    const imdbCol = hdr.findIndex((c) => /^IMDB\s*\(Acc\)$/i.test(c));
    const startIdx = gridRows.indexOf(hdr) + 1;
    const rows: LeaderboardRow[] = [];
    for (const r of gridRows.slice(startIdx)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /SOTA supervised/i.test(raw)) continue;
      const score = num(r[imdbCol]);
      if (score === undefined) continue;
      rows.push({ model: cleanModel(raw), score });
    }
    if (rows.length !== 15) throw new Error(`imdb-pt: expected 15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
