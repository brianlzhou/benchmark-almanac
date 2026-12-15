// This platform test is distinct from the synthetic speech-to-speech model board and production composite.
import { cekuraBoard } from '../lib/boards/cekura.ts';
import type { Leaderboard } from './types.ts';
import { num, tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const board = cekuraBoard('cekura-voice-agent-workflows', 'workflows');
export default {
  ...board,
  // The workflows table uses a link-only Runs column alongside its numeric columns.
  async fetch() {
    const t = tables(await fetchText(board.url)).find(t => t[0]?.some(c => c.text.includes('Reliability')));
    if (!t) throw new Error('Cekura table missing');
    const runs = t[0].findIndex(c => c.text === 'Runs');
    const rows = t.slice(1).filter(r => num(r[1]?.text) !== undefined).map(r => {
      const metrics = Object.fromEntries(r.slice(2).map((c,j) => [t[0][j+2].text, num(c.text)])
        .filter((x): x is [string,number] => typeof x[1] === 'number'));
      const spans = [...r[0].html.matchAll(/<span\b[^>]*>([^<]+)<\/span>/g)].map(m => m[1].trim()).filter(Boolean);
      const items = /^\d+$/.test(spans[0] ?? '') ? spans.slice(1) : spans;
      const entry = items.length >= 2 ? { model: items[1], harness: items[0] } : { model: r[0].text.replace(/^\d+\s+/, '') };
      const link = r[runs]?.html.match(/<a\b[^>]*\bhref="(https:\/\/dashboard\.cekura\.ai\/(?:share|\d+)\/results\/[^\s"]+)"/)?.[1]?.replace(/&amp;/g, '&');
      return { ...entry, score: num(r[1].text)!, metrics, link };
    });
    if (!rows.length || rows.some(r => !Number.isFinite(r.score))) throw new Error('Invalid Cekura rows');
    return rows;
  },
} satisfies Leaderboard;
