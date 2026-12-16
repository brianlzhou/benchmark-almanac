// TongGuOCR v3 has separate recognition tables for MTHv2 and M5 HisDoc.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

export const feed = 'https://arxiv.org/pdf/2608.07917v3';

// Match the dataset name as well as the page. The earlier Table 4 was M5 HisDoc.
export async function recognitionTable(test: 'M5 HisDoc' | 'MTHv2'): Promise<LeaderboardRow[]> {
  const m5 = test === 'M5 HisDoc';
  const pages = (await pdfText(feed)).split('\f');
  if (!pages[0].includes('2608.07917v3')) throw new Error('Check TongGuOCR revision');
  const page = pages[m5 ? 13 : 11];
  const caption = 'Table ' + (m5 ? 5 : 4) + ': Performance comparison on ' + test + '.';
  const header = /AR↑\s+CR↑\s+NED↓\s+F1↑\s+P↑\s+R↑\s+BLEU↑\s+RO-ED↓/;
  const block = page?.split(header);
  if (block?.length !== 2 || !block[0].includes(caption) || !block[1].includes('Note. Negative AR')) {
    throw new Error('Missing TongGuOCR table for ' + test);
  }
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const line of block[1].split('Note. Negative AR')[0].split('\n')) {
    if (!/\d+\.\d+/.test(line)) continue;
    const match = /^\s*(.+?)\s+(?:\[\d+\]([∗†‡]?)\s+.+?\s+\d{4}|Official API|This work)\s+(.+?)\s*$/.exec(line);
    if (!match || seen.has(match[1])) throw new Error('Check TongGuOCR method in ' + test);
    const [, model, mark, cells] = match;
    seen.add(model);
    const values = cells.split(/\s+/);
    // Negative AR is possible when a model inserts more characters than the reference contains.
    if (values.length !== 8 || !/^-?\d+\.\d+$/.test(values[0]) ||
        values.slice(1).some(v => !/^(?:\d+\.\d+|[-–])$/.test(v))) throw new Error('Check TongGuOCR columns for ' + model);
    const metrics: Record<string, number> = {};
    ['CR', 'NED', 'F1', 'P', 'R', 'BLEU', 'RO-ED'].forEach((key, i) => {
      if (!/^[-–]$/.test(values[i + 1])) metrics[key] = Number(values[i + 1]);
    });
    if (metrics.CR === undefined || (model === 'PageNet') !== (mark === '‡')) throw new Error('Check TongGuOCR footnotes');
    const setting = mark === '∗' ? 'Text-line recognition' :
      mark === '‡' ? 'Page recognition, greedy line matching' : 'Page recognition';
    rows.push({ model, score: Number(values[0]), setting, metrics });
  }
  if (rows.length !== (m5 ? 36 : 33) || rows.filter(r => r.setting === 'Text-line recognition').length !== (m5 ? 7 : 3) ||
      !seen.has('TongGuOCR') || !seen.has('PageNet') || !seen.has('CHAT')) throw new Error('Incomplete TongGuOCR comparison');
  return rows;
}

const board: Leaderboard = {
  benchmark: "m5hisdoc", static: 'paper',
  url: "https://arxiv.org/pdf/2608.07917v3#page=14",
  feed,
  terms: "Table 5 includes seven cropped-line baselines. The paper gives no separate reuse license for its table. https://arxiv.org/pdf/2608.07917v3#page=14 arXiv permits PDF access and requests a 15-second crawl delay.",
  host: 'TongGuOCR',
  stats: { CR: { name: 'Character recognition rate', unit: '%', better: 'higher' }, NED: { name: 'Normalized edit distance', unit: '%', better: 'lower' }, F1: { name: 'F1 score', unit: '%', better: 'higher' }, P: { name: 'Precision', unit: '%', better: 'higher' }, R: { name: 'Recall', unit: '%', better: 'higher' }, BLEU: { name: 'BLEU', unit: '%', better: 'higher' }, 'RO-ED': { name: 'Reading-order edit distance', unit: '%', better: 'lower' } },
  fetch: () => recognitionTable('M5 HisDoc'),
};
export default board;
