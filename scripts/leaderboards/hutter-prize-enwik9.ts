// Hutter Prize (enwik9): lossless compression of the 1 GB Wikipedia corpus (enwik9).
// Score is Total Size in bytes (archive + decompressor; lower is better).
// Uses node:http with family: 4 because prize.hutter1.net's IPv6 address times out while IPv4 responds immediately.
import http from 'node:http';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';

const PAGE = 'http://prize.hutter1.net/';
const MONTHS: Record<string, string> = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
};

function fetchIpv4(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const req = http.get(
      url,
      { family: 4, headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' }, timeout: 30_000 },
      (res) => {
        if (!res.statusCode || res.statusCode >= 400) {
          res.resume();
          return reject(new Error(`${res.statusCode ?? 0} ${url}`));
        }
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      },
    );
    req.on('timeout', () => { req.destroy(); reject(new Error(`timeout ${url}`)); });
    req.on('error', reject);
  });
}

function parseDate(s: string): string | undefined {
  const m = s.match(/(\d{1,2})\.?\s*([A-Za-z]{3})[a-z]*\.?\s*(\d{4})/);
  if (!m) return undefined;
  const mon = MONTHS[m[2].toLowerCase()];
  return mon ? `${m[3]}-${mon}-${m[1].padStart(2, '0')}` : undefined;
}

const board: Leaderboard = {
  benchmark: 'hutter-prize-enwik9',
  url: PAGE,
  feed: `${PAGE} (enwik9 winners table)`,
  terms: 'The Hutter Prize page states: Copying and distribution of this page (http://prize.hutter1.net) is permitted, provided the source is cited.',
  stats: {
    compressionFactor: { name: 'Compression factor', unit: 'score', better: 'higher' },
    improvementPct: { name: 'Improvement over prior record', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchIpv4(PAGE);
    const t = tables(html).find((rows) => rows[0]?.some((c) => /Author\s*\(enwik9\)/i.test(c.text)));
    if (!t) throw new Error('Hutter Prize enwik9 table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const author = r[0]?.text.trim();
      const dateStr = r[1]?.text.trim();
      const decomp = r[2]?.text.trim();
      const sizeStr = r[3]?.text.trim();
      if (!author || !decomp || !sizeStr || /^you\??$/i.test(author) || decomp === '?' || /[<>]/.test(sizeStr)) continue;
      const bytes = Number(sizeStr.replace(/['’,\s]/g, ''));
      if (!Number.isFinite(bytes) || bytes <= 0) continue;
      const metrics: Record<string, number> = {};
      const cf = r[4]?.text.match(/(\d+(?:\.\d+)?)/)?.[1];
      if (cf && Number.isFinite(Number(cf))) metrics.compressionFactor = Number(cf);
      const imp = r[5]?.text.match(/(\d+(?:\.\d+)?)%/)?.[1];
      if (imp && Number.isFinite(Number(imp))) metrics.improvementPct = Number(imp);
      rows.push({
        model: decomp,
        submitter: author,
        score: bytes,
        date: parseDate(dateStr),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`Hutter Prize enwik9 expected >= 5 entries, got ${rows.length}`);
    return rows;
  },
};
export default board;
