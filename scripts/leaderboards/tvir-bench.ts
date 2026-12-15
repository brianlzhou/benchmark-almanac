// TVIR-Bench evaluates multimodal deep research across 100 expert-curated English and Chinese tasks in 10 domains.
// Table 1 reports Textual Assessment (TA), Visual Assessment (VA), and Overall score (mean of TA and VA) averaged over
// three independent runs across commercial deep research systems and TVIR-Agent variants.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  cleanCell,
  guardSnapshot,
  pdfText,
  sliceBetween,
} from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1530.pdf';

function mapSystem(raw: string): { model: string; harness?: string } {
  const s = cleanCell(raw);
  const tvir = s.match(/^TVIR-Agent\s*\((.+)\)$/i);
  if (tvir) {
    const inner = tvir[1].trim();
    const model = /^Claude-4\.5-Sonnet$/i.test(inner) ? 'Claude Sonnet 4.5' : guardSnapshot(inner);
    return { model, harness: 'TVIR-Agent' };
  }
  if (/^Grok-4\.1-Thinking\s+DeepSearch$/i.test(s)) {
    return { model: 'Grok 4.1 Thinking', harness: 'DeepSearch' };
  }
  if (/^Claude-4\.5-Sonnet\s+w\/Search$/i.test(s)) {
    return { model: 'Claude Sonnet 4.5', harness: 'Web Search' };
  }
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'tvir-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1530/',
  feed: FEED,
  terms: 'Table 1 from the TVIR-Bench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  harnesses: 'system',
  parts: {
    textualAssessment: { name: 'Textual Assessment (TA)', unit: 'score' },
    visualAssessment: { name: 'Visual Assessment (VA)', unit: 'score' },
  },
  stats: {
    citationSupport: { name: 'Citation Support (CS)', unit: 'score', better: 'higher' },
    instructionAlignment: { name: 'Instruction Alignment (IA)', unit: 'score', better: 'higher' },
    writingQuality: { name: 'Writing Quality (WQ)', unit: 'score', better: 'higher' },
    analyticalDepthBreadth: { name: 'Analytical Depth & Breadth (ADB)', unit: 'score', better: 'higher' },
    factualLogicalConsistency: { name: 'Factual & Logical Consistency (FLC)', unit: 'score', better: 'higher' },
    figureQuality: { name: 'Figure Quality (FQ)', unit: 'score', better: 'higher' },
    multimodalComposition: { name: 'Multimodal Composition (MC)', unit: 'score', better: 'higher' },
    figureCaptionQuality: { name: 'Figure Caption Quality (FCQ)', unit: 'score', better: 'higher' },
    figureContextIntegration: { name: 'Figure-Context Integration (FCI)', unit: 'score', better: 'higher' },
    chartSourceConsistency: { name: 'Chart-Source Consistency (CSC)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Textual Assessment\s+Visual Assessment\s+Aggregate/,
      /Table 1:\s*Main results on TVIR-B/,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line
        .trim()
        .match(/^([A-Za-z][A-Za-z0-9 ./()-]+?)\s+((?:\d+\.\d+\s+){12}\d+\.\d+)$/);
      if (!m) continue;
      const { model, harness } = mapSystem(m[1]);
      const vals = m[2].trim().split(/\s+/).map(Number);
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        trials: 3,
        score: vals[12],
        metrics: {
          citationSupport: vals[0],
          instructionAlignment: vals[1],
          writingQuality: vals[2],
          analyticalDepthBreadth: vals[3],
          factualLogicalConsistency: vals[4],
          figureQuality: vals[5],
          multimodalComposition: vals[6],
          figureCaptionQuality: vals[7],
          figureContextIntegration: vals[8],
          chartSourceConsistency: vals[9],
          textualAssessment: vals[10],
          visualAssessment: vals[11],
        },
      });
    }
    if (rows.length < 8) throw new Error(`tvir-bench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
