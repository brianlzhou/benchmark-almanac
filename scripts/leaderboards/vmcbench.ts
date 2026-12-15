// VMCBench's dataset page contains both a development viewer and a separate test leaderboard.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://huggingface.co/datasets/suyc21/VMCBench';
const board: Leaderboard = {
  benchmark: 'vmcbench',
  url: feed + '#%F0%9F%8F%86-leaderboard',
  feed,
  terms: 'The authors publish the leaderboard on their public Hugging Face dataset card, which lists MIT.',
  headline: 'The leaderboard reports average accuracy on the 8,018 test questions across four categories.',
  aliases: { 'LLaVA1.5-7B': 'llava-v1-5-7b' },
  parts: { general: 'General', reasoning: 'Reasoning', ocr: 'OCR', docChart: 'Doc&Chart' },
  async fetch() {
    const source = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const section = source.split('id="🏆-leaderboard"')[1]?.split('</table>')[0];
    if (!section || !text(section.split('<table')[0]).includes('VMCBench test set')) throw new Error('VMCBench test leaderboard missing');
    const data = scoredTable(tables(section + '</table>').map(t => t.map(r => r.map(c => c.text))), 'Model|General|Reasoning|OCR|Doc&Chart|Avg.');
    return checkedRows(data.map(([name, general, reasoning, ocr, docChart, avg]) => ({
      model: guardFrontierSnapshot(name), score: value(avg, 100),
      metrics: { general: value(general, 100), reasoning: value(reasoning, 100), ocr: value(ocr, 100), docChart: value(docChart, 100) },
    })), 33, 'VMCBench');
  },
};
export default board;
