// Tox21 Data Challenge 2014 (NIH / NCATS).
// Computes exact final ROC AUC per assay and grand-challenge 12-assay mean directly from the official
// NIH final evaluation archive (tox21-challenge.zip) and ground truth file (tox21_10k_challenge_scoretxt).
import { inflateRawSync } from 'node:zlib';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes, fetchText } from '../lib/util.ts';

const PAGE = 'https://tripod.nih.gov/tox21/challenge/leaderboard.jsp';
const ZIP_URL = 'https://tripod.nih.gov/tox21/challenge/final-results/tox21-challenge.zip';
const GT_URL = 'https://tripod.nih.gov/tox21/challenge/download?id=tox21_10k_challenge_scoretxt&sec=';

const ASSAYS: [string, string, string, string, string][] = [
  ['AR', 'nr-ar', 'nrAr', 'NR-AR', 'Nuclear receptor'],
  ['AhR', 'nr-ahr', 'nrAhr', 'NR-AhR', 'Nuclear receptor'],
  ['AR-LBD', 'nr-ar-lbd', 'nrArLbd', 'NR-AR-LBD', 'Nuclear receptor'],
  ['ER', 'nr-er', 'nrEr', 'NR-ER', 'Nuclear receptor'],
  ['ER-LBD', 'nr-er-lbd', 'nrErLbd', 'NR-ER-LBD', 'Nuclear receptor'],
  ['aromatase', 'nr-aromatase', 'nrAromatase', 'NR-Aromatase', 'Nuclear receptor'],
  ['PPAR-gamma', 'nr-ppar-gamma', 'nrPparGamma', 'NR-PPAR-gamma', 'Nuclear receptor'],
  ['ARE', 'sr-are', 'srAre', 'SR-ARE', 'Stress response'],
  ['ATAD5', 'sr-atad5', 'srAtad5', 'SR-ATAD5', 'Stress response'],
  ['HSE', 'sr-hse', 'srHse', 'SR-HSE', 'Stress response'],
  ['MMP', 'sr-mmp', 'srMmp', 'SR-MMP', 'Stress response'],
  ['p53', 'sr-p53', 'srP53', 'SR-p53', 'Stress response'],
];

function unzipEntries(buf: ArrayBuffer): Map<string, string> {
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('Tox21 archive missing zip directory');
  const count = dv.getUint16(eocd + 10, true);
  let off = dv.getUint32(eocd + 16, true);
  const files = new Map<string, string>();
  const dec = new TextDecoder();
  for (let i = 0; i < count; i++) {
    if (dv.getUint32(off, true) !== 0x02014b50) throw new Error('Tox21 archive invalid central directory');
    const method = dv.getUint16(off + 10, true);
    const compSize = dv.getUint32(off + 20, true);
    const nameLen = dv.getUint16(off + 28, true);
    const extraLen = dv.getUint16(off + 30, true);
    const commentLen = dv.getUint16(off + 32, true);
    const localOff = dv.getUint32(off + 42, true);
    const name = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
    off += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/')) continue;
    const lNameLen = dv.getUint16(localOff + 26, true);
    const lExtraLen = dv.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const comp = u8.subarray(dataStart, dataStart + compSize);
    const raw = method === 0 ? comp : inflateRawSync(comp);
    files.set(name, dec.decode(raw));
  }
  return files;
}

function rocAuc(pairs: [number, number][]): number {
  pairs.sort((a, b) => a[0] - b[0]);
  let pos = 0;
  let neg = 0;
  let rankSum = 0;
  for (let i = 0; i < pairs.length; ) {
    let j = i;
    while (j < pairs.length && pairs[j][0] === pairs[i][0]) j++;
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      if (pairs[k][1] === 1) {
        pos++;
        rankSum += avgRank;
      } else {
        neg++;
      }
    }
    i = j;
  }
  return pos && neg ? (rankSum - (pos * (pos + 1)) / 2) / (pos * neg) : Number.NaN;
}

const board: Leaderboard = {
  benchmark: 'tox21-data-challenge',
  url: PAGE,
  feed: ZIP_URL,
  headline: 'Mean ROC AUC across all 12 nuclear receptor and stress response assays, computed from the official NIH final evaluation predictions and labels.',
  terms: 'Public US government research challenge data published by NIH NCATS (Tox21 Data Challenge 2014).',
  parts: Object.fromEntries(ASSAYS.map(([, , key, name, group]) => [key, { name, group, unit: 'score' as const, better: 'higher' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const [zipBuf, gtText] = await Promise.all([fetchBytes(ZIP_URL), fetchText(GT_URL)]);
    const files = unzipEntries(zipBuf);
    const mapping = files.get('tox21-challenge/team-name-id-mapping.txt');
    if (!mapping) throw new Error('Tox21 team-name-id-mapping.txt missing');
    const idToTeam = new Map<string, string>();
    for (const line of mapping.split(/\r?\n/)) {
      const m = line.trim().match(/^(.+?)\s{2,}(\S+)$/);
      if (m) idToTeam.set(m[2], m[1].trim());
    }
    const gtLines = gtText.trim().split(/\r?\n/).map((l) => l.split('\t'));
    const gtHead = gtLines[0] ?? [];
    const gtByAssay = new Map<string, Map<string, number>>();
    for (let c = 1; c < gtHead.length; c++) {
      const labels = new Map<string, number>();
      for (const r of gtLines.slice(1)) {
        if (r[c] === '0' || r[c] === '1') labels.set(r[0], Number(r[c]));
      }
      gtByAssay.set(gtHead[c].toLowerCase(), labels);
    }
    const dirMap = new Map(ASSAYS.map(([dir, col, key]) => [dir, { col, key }]));
    const teams = new Map<string, { assays: Record<string, number>; maxTs: number }>();
    for (const [path, content] of files) {
      const m = path.match(/^tox21-challenge\/([^/]+)\/[^-]+-([^-]+)-(\d+)\.txt$/);
      if (!m) continue;
      const meta = dirMap.get(m[1]);
      if (!meta) continue;
      const gt = gtByAssay.get(meta.col);
      if (!gt) continue;
      const pairs: [number, number][] = [];
      for (const line of content.trim().split(/\r?\n/).slice(1)) {
        const cols = line.split('\t');
        const label = gt.get(cols[0]);
        const sc = Number(cols[1]);
        if (label !== undefined && Number.isFinite(sc)) pairs.push([sc, label]);
      }
      const auc = rocAuc(pairs);
      if (!Number.isFinite(auc)) continue;
      const team = idToTeam.get(m[2]) ?? m[2];
      const rec = teams.get(team) ?? { assays: {}, maxTs: 0 };
      if (rec.assays[meta.key] === undefined || auc > rec.assays[meta.key]) rec.assays[meta.key] = Number(auc.toFixed(4));
      rec.maxTs = Math.max(rec.maxTs, Number(m[3]));
      teams.set(team, rec);
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of teams) {
      const vals = Object.values(rec.assays);
      if (vals.length < ASSAYS.length) continue;
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4));
      const date = rec.maxTs > 0 ? new Date(rec.maxTs).toISOString().slice(0, 10) : undefined;
      rows.push({ model, score, ...(date ? { date } : {}), metrics: rec.assays });
    }
    if (rows.length < 20) throw new Error(`Tox21 computed only ${rows.length} full-panel teams`);
    return rows;
  },
};

export default board;
