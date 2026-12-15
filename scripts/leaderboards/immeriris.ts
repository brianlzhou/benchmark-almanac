// ImmerIris. Supplement Table 11, p. 4, and main Tables 4 to 6, pp. 6 to 8.
// Section 3.5 defines Immer-Any as unconstrained. The supplement gives both single-eye results and the dual-eye setting.
// Table 6 repeats the left-eye identification rows. Tables 4 and 5 measure verification with the opposite direction.
// Dual-eye Immer-Select cells are intentionally absent. Keep the printed dashes as missing values.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const pdf = "https://openaccess.thecvf.com/content/CVPR2026/supplemental/Mi_ImmerIris_A_Large-Scale_CVPR_2026_supplemental.pdf";
const main = "https://openaccess.thecvf.com/content/CVPR2026/papers/Mi_ImmerIris_A_Large-Scale_Dataset_and_Benchmark_for_Off-Axis_and_Unconstrained_CVPR_2026_paper.pdf";
const id = "immeriris";

export function parsePaper(text: string, mainText: string): LeaderboardRow[] {
  const pages = text.split('\f');
  function table(page: number, headers: string[], source = pages) {
    const lines = (source[page - 1] ?? '').replace(/−/g, '-').split(/\r?\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const flat = lines.join(' ');
    for (const header of headers) {
      if (!flat.includes(header)) throw new Error(`${id}: missing ${header} on page ${page}`);
    }
    return lines;
  }
  const article = mainText.split('\f');
  const article6 = table(6, ["Table 4. Verification FRR@FAR (↓)", "Method Immer-Control Immer-Fix Immer-Select Immer-Any", "FRR@FAR (%) ↓ 1e-1 1e-3 1e-5"], article);
  const article7 = table(7, ["Table 5. Verification FRR@FAR (↓)", "Method Immer-Occlusion Immer-Dilation Immer-Light Immer-Gaze", "FRR@FAR (%) ↓ 1e-1 1e-3 1e-5"], article);
  const article8 = table(8, ["Table 6. Identification rank-1 accuracy (↑)", "Eye Method Control Fix Select Any Occlusion Light Gaze"], article);
  const p4 = table(4, ["Table 11. Identification rank-1 accuracy (↑)", "Eye Method Control Fix Select Any Occlusion Light Gaze"]);
  const order = ['Gabor', 'OM', 'Maxout', 'Maxout-BA', 'UE-UGCL', 'CM', 'ComplexIrisNet', 'NormKeep', 'NormFree'];
  const eyes = ['Left', 'Right', 'Dual'];
  function read(lines: string[], width: number, blocks: number) {
    const results: (number | undefined)[][] = [];
    for (const line of lines) {
      const match = line.match(/^(?:(Left|Right|Dual) )?(\S+)(?: \[\d+\]| \(ours\))? ([-.\d ]+)$/);
      if (!match || !order.includes(match[2])) continue;
      const index = results.length;
      const eye = eyes[Math.floor(index / order.length)];
      if (match[2] !== order[index % order.length] || match[1] !== (match[2] === 'UE-UGCL' ? eye : undefined)) {
        throw new Error('ImmerIris eye or method order changed');
      }
      const cells = match[3].split(' ');
      if (cells.length !== width) throw new Error('Unexpected ImmerIris column count');
      results.push(cells.map(c => {
        if (c === '-') return undefined;
        if (!/^\d+\.\d+$/.test(c) || Number(c) > 100) throw new Error('Bad ImmerIris percentage');
        return Number(c);
      }));
    }
    if (results.length !== order.length * blocks) throw new Error('Incomplete ImmerIris block');
    return results;
  }
  const identification = read(p4, 7, 3);
  const left = read(article8, 7, 1);
  const combined = read(article6, 12, 3);
  const isolated = read(article7, 12, 3);
  const rows: LeaderboardRow[] = identification.map((values, index) => {
    const eye = eyes[Math.floor(index / order.length)];
    if (eye === 'Left' && values.some((v, i) => v !== left[index][i])) throw new Error('Left-eye results disagree');
    const metrics: Record<string, number> = {};
    function keep(key: string, value: number | undefined) {
      if (eye === 'Dual' && key.startsWith('select')) {
        if (value !== undefined) throw new Error('Unexpected dual-eye Immer-Select score');
      } else if (value === undefined) throw new Error('Missing ImmerIris measurement');
      else metrics[key] = value;
    }
    ['control', 'fix', 'select', 'any', 'occlusion', 'light', 'gaze'].forEach((k, j) => {
      if (k !== 'any') keep(k, values[j]);
    });
    const verification = [...combined[index], ...isolated[index]];
    ['control', 'fix', 'select', 'any', 'occlusion', 'dilation', 'light', 'gaze'].forEach((protocol, j) => {
      [1, 3, 5].forEach((power, k) => keep(protocol + 'Frr' + power, verification[3 * j + k]));
    });
    const score = values[3];
    if (score === undefined) throw new Error('Missing Immer-Any accuracy');
    return { model: order[index % order.length], score, setting: eye + ' eye', metrics };
  });
  if (rows.length !== 27) throw new Error(`${id}: expected 27 model rows`);
  return checked(rows, 27);
}

export default {
  benchmark: id,
  static: 'paper',
  url: pdf + '#page=4',
  feed: pdf,
  terms: "Public results from the authors' paper, Supplement Table 11, p. 4, and main Tables 4 to 6, pp. 6 to 8. See the source for terms and attribution. https://openaccess.thecvf.com/content/CVPR2026/html/Mi_ImmerIris_A_Large-Scale_Dataset_and_Benchmark_for_Off-Axis_and_Unconstrained_CVPR_2026_paper.html",
  headline: "Rank-1 identification accuracy on Immer-Any. This protocol pairs images without restrictions. The authors report left, right and dual-eye results separately.",
  parts: {
    control: { name: "Immer-Control", unit: "%", better: "higher", group: "Rank-1 identification" },
    fix: { name: "Immer-Fix", unit: "%", better: "higher", group: "Rank-1 identification" },
    select: { name: "Immer-Select", unit: "%", better: "higher", group: "Rank-1 identification" },
    occlusion: { name: "Immer-Occlusion", unit: "%", better: "higher", group: "Rank-1 identification" },
    light: { name: "Immer-Light", unit: "%", better: "higher", group: "Rank-1 identification" },
    gaze: { name: "Immer-Gaze", unit: "%", better: "higher", group: "Rank-1 identification" },
    controlFrr1: { name: "Immer-Control FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    controlFrr3: { name: "Immer-Control FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    controlFrr5: { name: "Immer-Control FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    fixFrr1: { name: "Immer-Fix FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    fixFrr3: { name: "Immer-Fix FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    fixFrr5: { name: "Immer-Fix FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    selectFrr1: { name: "Immer-Select FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    selectFrr3: { name: "Immer-Select FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    selectFrr5: { name: "Immer-Select FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    occlusionFrr1: { name: "Immer-Occlusion FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    occlusionFrr3: { name: "Immer-Occlusion FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    occlusionFrr5: { name: "Immer-Occlusion FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    dilationFrr1: { name: "Immer-Dilation FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    dilationFrr3: { name: "Immer-Dilation FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    dilationFrr5: { name: "Immer-Dilation FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    lightFrr1: { name: "Immer-Light FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    lightFrr3: { name: "Immer-Light FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    lightFrr5: { name: "Immer-Light FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    gazeFrr1: { name: "Immer-Gaze FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    gazeFrr3: { name: "Immer-Gaze FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
    gazeFrr5: { name: "Immer-Gaze FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate.", group: "Verification" },
  },
  stats: {
    anyFrr1: { name: "Immer-Any FRR at FAR 10⁻¹", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate." },
    anyFrr3: { name: "Immer-Any FRR at FAR 10⁻³", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate." },
    anyFrr5: { name: "Immer-Any FRR at FAR 10⁻⁵", unit: "%", better: "lower", note: "False rejection rate at the specified false acceptance rate." },
  },
  async fetch() {
    return parsePaper(await pdfText(pdf), await pdfText(main));
  },
} satisfies Leaderboard;
