import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.findings-eacl.158.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.findings-eacl.158/';

function normalizeModel(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^F\s*ORTAP$/i.test(s)) return 'FORTAP';
  // Section 5.1 specifies that GPT-3.5 uses text-davinci-003.
  if (/^GPT3\.5\s*\(10-Shot\)$/i.test(s)) return 'text-davinci-003';
  const fc = s.match(/^f\s*C\s*ODER-(Small|Base|Large)$/i);
  if (fc) return `fCODER-${fc[1]}`;
  return guardSnapshot(s);
}

export default {
  benchmark: 'nl2formula',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from NL2Formula (ACL Anthology 2024.findings-eacl.158, Table 2), licensed under CC BY 4.0.',
  parts: {
    testEra: { name: 'Test Formula ERA', group: 'Test', unit: '%', better: 'higher' },
    testSketchEm: { name: 'Test Sketch EM', group: 'Test', unit: '%', better: 'higher' },
    valFormulaEm: { name: 'Validation Formula EM', group: 'Validation', unit: '%', better: 'higher' },
    valEra: { name: 'Validation Formula ERA', group: 'Validation', unit: '%', better: 'higher' },
    valSketchEm: { name: 'Validation Sketch EM', group: 'Validation', unit: '%', better: 'higher' },
  },
  headline:
    'Test Formula Exact Match accuracy (%) in Table 2 of the NL2Formula paper (EACL 2024 Findings), the metric reported for all five models, with Execution Result Assessment (ERA) and validation scores in parts. Higher is better.',
  aliases: {
    'text-davinci-003': 'davinci-003',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 2:\s*Overall performance/i, /1997\)\s*decoder/i, 2000);
    const parsed = parsePdfRows(sec, { minNums: 2, maxNums: 6 });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [valSketchEm, valFormulaEm, testSketchEm, testFormulaEm, valEra, testEra] = r.nums;
      if (!Number.isFinite(testFormulaEm)) throw new Error(`nl2formula: missing testFormulaEm for ${r.label}`);
      const metrics: Record<string, number> = {};
      if (Number.isFinite(testEra)) metrics.testEra = testEra;
      if (Number.isFinite(testSketchEm)) metrics.testSketchEm = testSketchEm;
      if (Number.isFinite(valFormulaEm)) metrics.valFormulaEm = valFormulaEm;
      if (Number.isFinite(valEra)) metrics.valEra = valEra;
      if (Number.isFinite(valSketchEm)) metrics.valSketchEm = valSketchEm;
      return {
        model: guardSnapshot(normalizeModel(r.label)),
        score: testFormulaEm,
        metrics,
      };
    });
    if (rows.length !== 5) throw new Error(`nl2formula: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
