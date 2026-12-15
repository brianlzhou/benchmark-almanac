import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.366.pdf';

const MODEL_MAP: Record<string, string> = {
  'Mantis-8B-llama3': 'Mantis-8B-Llama3',
  'InternVL2-2B': 'InternVL2-2B',
  'InternVL2-8B': 'InternVL2-8B',
  'Qwen2VL-2B': 'Qwen2-VL-2B-Instruct',
  'Qwen2VL-7B': 'Qwen2-VL-7B-Instruct',
  'LLaVA-OV-0.5B': 'LLaVA-OneVision-0.5B',
  'LLaVA-OV-7B': 'LLaVA-OneVision-7B',
};

const board: Leaderboard = {
  benchmark: 'mimic-multi-image',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.366/',
  feed: FEED,
  terms: 'Table 4 from the MIMIC Findings of ACL 2026 paper (2026.findings-acl.366, ACL Anthology, CC BY 4.0).',
  parts: {
    common: { name: 'Common', unit: '%' },
    counting: { name: 'Counting', unit: '%' },
    oddOne: { name: 'Odd-One', unit: '%' },
    listing: { name: 'Listing (F1)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Model\s+Common\s+Counting\s+Odd-one\s+Listing\s+Avg\./,
      /Table 4:\s*Comparisons on our benchmark\./,
      2500,
    );

    // Table 4 occupies columns 0..74 of the two-column page.
    // Two 2-row blocks (InternVL2-8B + Qwen2VL-2B, Qwen2VL-7B + LLaVA-OV-0.5B) wrap vertically
    // in pdftotext -layout: 2 label-only lines followed by 8 number-only lines carrying 10 floats
    // interleaved by column ([c0r0, c0r1, c1r0, c1r1, c2r0, c2r1, c3r0, c4r0, c3r1, c4r1]).
    const rows: LeaderboardRow[] = [];
    let lastBase = '';
    const resolveLabel = (rawLabel: string): string => {
      const cleaned = rawLabel.replace(/\s*\([^)]*202\d[^)]*\)/g, '').trim();
      if (/^Ours$/i.test(cleaned)) return `${lastBase} (MIMIC FT)`;
      if (/^Ours\s*\(masked\)$/i.test(cleaned)) return `${lastBase} (MIMIC Masked FT)`;
      const mapped = guardSnapshot(MODEL_MAP[cleaned] ?? cleaned);
      lastBase = mapped;
      return mapped;
    };

    const pendingLabels: string[] = [];
    const pendingNums: number[] = [];
    const flushPaired = () => {
      if (pendingLabels.length === 2 && pendingNums.length === 10) {
        const r0 = [pendingNums[0], pendingNums[2], pendingNums[4], pendingNums[6], pendingNums[7]];
        const r1 = [pendingNums[1], pendingNums[3], pendingNums[5], pendingNums[8], pendingNums[9]];
        for (const [lbl, vals] of [
          [pendingLabels[0], r0],
          [pendingLabels[1], r1],
        ] as const) {
          rows.push({
            model: resolveLabel(lbl),
            score: vals[4],
            metrics: { common: vals[0], counting: vals[1], oddOne: vals[2], listing: vals[3] },
          });
        }
      }
      pendingLabels.length = 0;
      pendingNums.length = 0;
    };

    for (const rawLine of sec.split(/\r?\n/)) {
      const left = rawLine.slice(0, 74).trimEnd();
      if (!left.trim() || /^\s*Model\s+Common/.test(left)) continue;
      // Full single-line row: label + 5 numbers
      const full = left.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ()+,]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (full) {
        flushPaired();
        rows.push({
          model: resolveLabel(full[1]),
          score: Number(full[6]),
          metrics: {
            common: Number(full[2]),
            counting: Number(full[3]),
            oddOne: Number(full[4]),
            listing: Number(full[5]),
          },
        });
        continue;
      }
      // Label-only line (no digits in the right score columns)
      if (/^[A-Za-z]/.test(left) && !/\s{3,}\d+\.\d+/.test(left)) {
        if (pendingNums.length) flushPaired();
        pendingLabels.push(left.trim());
        continue;
      }
      // Number-only line belonging to a paired block
      if (/^\s+\d+\.\d+(?:\s+\d+\.\d+)*\s*$/.test(left)) {
        for (const n of left.trim().split(/\s+/).map(Number)) pendingNums.push(n);
        if (pendingLabels.length === 2 && pendingNums.length === 10) flushPaired();
      }
    }
    flushPaired();

    if (rows.length < 10) throw new Error('MIMIC Table 4 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
