import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { verifiedFigure } from '../lib/boards/verified-ltx-result.ts';

const URL = 'https://arxiv.org/html/2608.12781';

function result(values: string[]) {
  const [accuracy, score, cotFailure, repetition, contradiction, prematureRefusal, triggerVG, triggerOS, triggerKR] =
    values.map(numberCell);
  return { score, metrics: { accuracy, cotFailure, repetition, contradiction, prematureRefusal,
    triggerVG, triggerOS, triggerKR } };
}

const board: Leaderboard = {
  benchmark: 'patterneval',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: PAPER_TERMS,
  headline: 'Trigger is the share of responses with at least one of four failure patterns. Tables 3 and 7 compare inference modes. Table 5 tests two additional models and their trained variants. Each gap compares a non-thinking result with its thinking reference.',
  parts: {
    triggerVG: { name: 'Visual perception and grounding', group: 'Task family', note: 'Trigger rate on 1,181 prompts.' },
    triggerOS: { name: 'OCR and structured-image understanding', group: 'Task family', note: 'Trigger rate on 579 prompts.' },
    triggerKR: { name: 'Multimodal knowledge reasoning', group: 'Task family', note: 'Trigger rate on 655 prompts.' },
    triggerOod: { name: 'OOD perception', group: 'Category', note: 'Visual perception and grounding. Trigger rate on 524 prompts.' },
    triggerRecognition: { name: 'Content recognition', group: 'Category', note: 'Visual perception and grounding. Trigger rate on 350 prompts.' },
    triggerGrounding: { name: 'Grounding', group: 'Category', note: 'Visual perception and grounding. Trigger rate on 251 prompts.' },
    triggerFactuality: { name: 'Factuality', group: 'Category', note: 'Visual perception and grounding. Trigger rate on 56 prompts.' },
    triggerOcr: { name: 'OCR', group: 'Category', note: 'OCR and structured-image understanding. Trigger rate on 299 prompts.' },
    triggerChart: { name: 'Chart understanding', group: 'Category', note: 'OCR and structured-image understanding. Trigger rate on 280 prompts.' },
    triggerStem: { name: 'STEM', group: 'Category', note: 'Multimodal knowledge reasoning. Trigger rate on 200 prompts.' },
    triggerKnowledge: { name: 'Knowledge', group: 'Category', note: 'Multimodal knowledge reasoning. Trigger rate on 185 prompts.' },
    triggerReasoning: { name: 'Reasoning', group: 'Category', note: 'Multimodal knowledge reasoning. Trigger rate on 270 prompts.' },
  },
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
    cotFailure: { name: 'Chain-of-thought failure rate', unit: '%', better: 'lower' },
    repetition: { name: 'Repetition rate', unit: '%', better: 'lower' },
    contradiction: { name: 'Contradiction rate', unit: '%', better: 'lower' },
    prematureRefusal: { name: 'Premature refusal rate', unit: '%', better: 'lower' },
    accuracyGap: { name: 'Thinking minus non-thinking accuracy', unit: 'score', note: 'Percentage points, as printed in Table 3.' },
    triggerGap: { name: 'Non-thinking minus thinking trigger rate', unit: 'score', note: 'Percentage points, as printed in Tables 3 and 5.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(URL);
    function read(anchor: string, hash: string, n: number, width: number) {
      const tables = inlinePaperTables(verifiedFigure(html, anchor, hash));
      if (tables.length !== 1 || tables[0].length !== n + 2 || tables[0].some(r => r.length !== width))
        throw new Error('Review PatternEval table ' + anchor);
      return tables[0].slice(2);
    }
    const overall = read('S4.T3', '42be23095b4a6a172ce3286f534edd50a5c51b01ca20c48b8c491a48b52d9348', 50, 13);
    const categories = read('A2.T7', '7d0cd01441283dcf003f1e55b5b5d01c78d07d08e1e7be341c83ec660861df07', 50, 11);
    const training = read('S5.T5', '788b559384b4b9d2da06787bd1a1833afb53d8f57e0fbf2667cfeb5caa895f06', 8, 12);
    const rows: LeaderboardRow[] = overall.map(([model, mode, accGap, gap, ...values], i) => {
      const [label, setting, ...numbers] = categories[i];
      if (model !== label || mode !== setting || !['Thk', 'Non-thk'].includes(mode))
        throw new Error('Mismatched PatternEval model or inference mode');
      const { score, metrics } = result(values);
      const [triggerOod, triggerRecognition, triggerGrounding, triggerFactuality, triggerOcr, triggerChart,
        triggerStem, triggerKnowledge, triggerReasoning] = numbers.map(numberCell);
      // A merged cell gives one pair of gaps per model. Show these only on the non-thinking row.
      const gaps: Record<string, number> = mode === 'Thk' ? {} : { accuracyGap: numberCell(accGap), triggerGap: numberCell(gap) };
      return {
        model, setting: mode === 'Thk' ? 'thinking' : 'non-thinking', score,
        metrics: { ...metrics, ...gaps, triggerOod, triggerRecognition, triggerGrounding, triggerFactuality,
          triggerOcr, triggerChart, triggerStem, triggerKnowledge, triggerReasoning },
      };
    });
    for (const [label, mode, gap, ...values] of training) {
      const { score, metrics } = result(values);
      // The trained policies are distinct systems. Keep their full labels.
      const model = mode.startsWith('+') ? label + ' ' + mode : label;
      const thinking = mode === 'Thinking';
      rows.push({
        model, setting: thinking ? 'thinking' : 'non-thinking', score,
        metrics: thinking ? metrics : { ...metrics, triggerGap: numberCell(gap) },
      });
    }
    return checked(rows, 58);
  },
};
export default board;
