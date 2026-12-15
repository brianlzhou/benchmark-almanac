import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, cleanCell, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2043.pdf';

function cleanModelName(raw: string): string {
  return cleanCell(
    raw
      .replace(/^(?:Zero-shot|QA-trained)\s+/i, '')
      .replace(/\s*\([^)]*(?:19|20)\d\d[^)]*\)/g, '')
      .replace(/\s*\(ours\)/gi, ''),
  );
}

interface T4Row {
  model: string;
  qaTrained: boolean;
  typeA: number;
  typeB: number;
}

function parseTable4(text: string): T4Row[] {
  const sec = sliceBetween(text, /mAP\s+Y\/N\s+DoA\s+Dist\./, /Table 4:\s*Audio-language QA results/i, 6000);
  const out: T4Row[] = [];
  let qaTrained = false;
  for (const line of sec.split(/\r?\n/)) {
    if (/^\s*QA-trained\b/i.test(line)) qaTrained = true;
    if (/^\s*BAT\s*\(/i.test(line) || /\bBAT\s*\(Zheng/i.test(line)) qaTrained = true;
    if (/Random chance/i.test(line)) continue;
    const m = line.match(/^\s*(.+?)\s+(\d+\.\d+(?:\s+\d+\.\d+){16})\s*$/);
    if (!m) continue;
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length !== 17) continue;
    const rawName = cleanModelName(m[1]);
    if (!rawName) continue;
    const typeA = round(nums.slice(0, 7).reduce((a, b) => a + b, 0) / 7, 2);
    const typeB = round(nums.slice(7, 17).reduce((a, b) => a + b, 0) / 10, 2);
    out.push({ model: rawName, qaTrained, typeA, typeB });
  }
  return out;
}

function parseTable5(text: string): Map<string, number> {
  const sec = sliceBetween(text, /C:\s*Compositional source-time-space reasoning/, /Table 5:\s*Compositional QA results/i, 6000);
  const lines = sec.split(/\r?\n/).map((l) => l.slice(0, 106));
  const labels: string[] = [];
  const cols: number[][] = [[], [], [], []];
  const bands: [number, number][] = [
    [48, 62],
    [62, 74],
    [74, 88],
    [88, 106],
  ];
  let started = false;
  for (const line of lines) {
    if (/Random chance/i.test(line)) {
      started = true;
      continue;
    }
    if (!started) continue;
    const left = line.slice(0, 52).replace(/^(?:\s*(?:Zero-shot|QA-trained)\s+)/i, '').trim();
    if (left && /[A-Za-z]/.test(left)) {
      labels.push(cleanModelName(left));
    }
    for (const m of line.matchAll(/\b(\d+\.\d)\b/g)) {
      const x = m.index ?? 0;
      const v = Number(m[1]);
      for (let c = 0; c < 4; c++) {
        if (x >= bands[c][0] && x < bands[c][1]) {
          cols[c].push(v);
          break;
        }
      }
    }
  }
  if (labels.length !== 9 || cols.some((c) => c.length !== 9)) {
    throw new Error(`st-audioqa: Table 5 parse mismatch (labels=${labels.length}, cols=${cols.map((c) => c.length).join(',')})`);
  }
  const map = new Map<string, number>();
  for (let i = 0; i < labels.length; i++) {
    const avg = cols[3][i];
    const check = (cols[0][i] + cols[1][i] + cols[2][i]) / 3;
    if (Math.abs(avg - check) > 0.2) {
      throw new Error(`st-audioqa: Table 5 row ${labels[i]} avg mismatch (${avg} vs ${check.toFixed(2)})`);
    }
    map.set(labels[i], avg);
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'st-audioqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2043/',
  feed: FEED,
  terms: 'Tables 4 and 5 from the ST-AudioQA EMNLP 2026 paper (2026.emnlp-main.2043, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean across Type A single-source perception (7 metrics, Table 4), Type B two-source perception and grounding (10 metrics, Table 4), and Type C compositional reasoning Avg (Table 5).',
  parts: {
    typeA: { name: 'Type A Single-source perception', group: 'QA Type' },
    typeB: { name: 'Type B Two-source perception and grounding', group: 'QA Type' },
    typeC: { name: 'Type C Compositional reasoning', group: 'QA Type' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t4 = parseTable4(text);
    const t5 = parseTable5(text);
    if (t4.length !== 9) throw new Error(`st-audioqa: expected 9 Table 4 rows, got ${t4.length}`);
    const rows: LeaderboardRow[] = [];
    for (const r of t4) {
      const typeC = t5.get(r.model);
      if (typeC === undefined) throw new Error(`st-audioqa: missing Table 5 entry for ${r.model}`);
      const score = round((r.typeA + r.typeB + typeC) / 3, 2);
      // Separate QA-trained models (fine-tuned on ST-AudioQA training split) as distinct system names.
      const model = r.qaTrained ? `${r.model} (QA-trained)` : r.model;
      rows.push({
        model,
        setting: r.qaTrained ? undefined : 'Zero-shot',
        score,
        metrics: { typeA: r.typeA, typeB: r.typeB, typeC: round(typeC, 1) },
      });
    }
    return rows;
  },
};

export default board;
