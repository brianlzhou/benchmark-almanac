// The project table gives ten GPT4-T systems. Appendix A.6 specifies the April snapshot.
// Table 7 adds the same systems using Claude. The BrowserGym intersection is a separate measure.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';

const feed = 'https://assistantbench.github.io';
const paper = 'https://arxiv.org/html/2407.15711';
const names: Record<string, string> = {
  'CB-Inst': 'Closed-book LM (0-shot)', 'CB-1S': 'Closed-book LM (1-shot)',
  'RALM-Inst': 'Retrieval-augmented LM (0-shot)', 'RALM-1S': 'Retrieval-augmented LM (1-shot)',
  SeeAct: 'SeeAct', 'SPA (ours)': 'SPA (ours)',
  'RALM-Inst\\rightarrowCB': 'Retrieval-augmented LM (0-shot) → CB',
  'RALM-1S\\rightarrowCB': 'Retrieval-augmented LM (1-shot) → CB',
  'SeeAct\\rightarrowCB': 'SeeAct → Closed-book', 'SPA\\rightarrowCB (ours)': 'SPA (ours) → Closed-book',
};

function testTable(html: string, id: string, label: string): Map<string, number[]> {
  const figure = [...html.matchAll(/<figure id="([^"]+)"[^>]*>([\s\S]*?)<\/figure>/g)].find(m => m[1] === id)?.[2];
  if (!figure || !text(figure).includes('Results on the AssistantBench test set with ' + label)) {
    throw new Error('Missing AssistantBench test table ' + id);
  }
  const t = grid(paperTables(figure)[0]);
  if (t[0].join('|') !== 'Type|Model|Acc.|Ans. \\%|Prec.|EM') throw new Error('AssistantBench paper columns changed');
  const map = new Map<string, number[]>();
  for (const cells of t.slice(1)) {
    const name = names[cells[1]];
    const scores = cells.slice(2).map(numberCell);
    if (!name || map.has(name) || scores.length !== 4 || scores.some(n => n < 0 || n > 100)) {
      throw new Error('Invalid AssistantBench test row');
    }
    map.set(name, scores);
  }
  if (map.size !== Object.keys(names).length) throw new Error('Incomplete AssistantBench paper table');
  return map;
}

export function assistantRows(site: string, html: string): LeaderboardRow[] {
  const page = tables(site).find(t => t[0]?.[0]?.text === 'Model' && t[0]?.[1]?.text === 'Accuracy');
  if (!page || page[0].map(c => c.text).join('|') !== 'Model|Accuracy|Answer rate|Precision|Exact match' ||
      !text(site).includes('AssistantBench test set with GPT4-T') || !text(html).includes('GPT-4-turbo-2024-04-09')) {
    throw new Error('AssistantBench model or metrics changed');
  }
  const gpt = testTable(html, 'S5.T1', 'GPT4-T');
  const claude = testTable(html, 'A1.T7', 'Claude-3.5-Sonnet');
  const rows: LeaderboardRow[] = [];
  for (const cells of page.slice(1)) {
    const harness = cells[0].text;
    const values = cells.slice(1).map(c => numberCell(c.text));
    const reference = gpt.get(harness);
    if (!reference || values.length !== 4 || values.some((n, i) => n !== reference[i])) {
      throw new Error('Check AssistantBench project row for ' + harness);
    }
    gpt.delete(harness);
    for (const isClaude of [false, true]) {
      const [score, answerRate, precision, exactMatch] = isClaude ? claude.get(harness)! : values;
      // The authors give no Claude snapshot. Each complete unlisted submission needs its own name.
      rows.push({
        model: isClaude ? harness + ' + Claude 3.5 Sonnet (snapshot unspecified)' : 'gpt-4-turbo-2024-04-09',
        harness, score, metrics: { answerRate, precision, exactMatch },
        link: paper + (isClaude ? '#A1.T7' : '#S5.T1'),
      });
    }
  }
  if (gpt.size) throw new Error('Incomplete AssistantBench project table');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'assistantbench', url: feed, feed, harnesses: 'system',
  reference: [names['CB-Inst'], names['CB-1S']],
  terms: 'The authors publish AssistantBench test results on their project page and in Tables 1 and 7 on arXiv. Source terms apply.',
  stats: {
    answerRate: { name: 'Answer rate', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    exactMatch: { name: 'Exact match', unit: '%', better: 'higher' },
  },
  async fetch() { return assistantRows(await fetchText(feed), await paperHtml(paper)); },
};
export default board;
