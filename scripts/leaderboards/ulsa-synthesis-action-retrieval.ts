// LLaMat plots/outputs/csvs/micro_f1_downstream_full.csv and macro_f1_downstream_full.csv, header and line 10, (sar, synthesis_actions), all 16 systems.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/m3rg-iitd/llamat/HEAD/plots/outputs/csvs/micro_f1_downstream_full.csv';

export default {
  benchmark: 'ulsa-synthesis-action-retrieval',
  url: 'https://github.com/M3RG-IITD/llamat/tree/main/plots/outputs/csvs',
  feed,
  host: 'LLaMat team',
  static: 'paper',
  terms: 'The authors publish both score tables in the public LLaMat repository.',
  headline: 'The score is micro F1 on the MatSci-NLP test for ULSA synthesis actions. The LLaMat team also reports macro F1 across eight action labels.',
  stats: {
    macroF1: { name: 'Macro F1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const read = async (url: string) => {
      const table = await fetchText(url);
      const columns = table.split(/\r?\n/, 1)[0].split(',');
      const data = parseCsv(table).filter(r => r.Task === '(sar, synthesis_actions)');
      if (columns[0] !== 'Task' || columns.length !== 17 || new Set(columns).size !== 17 || data.length !== 1) {
        throw new Error('ULSA results changed');
      }
      return data[0];
    };
    const micro = await read(feed);
    const macro = await read(feed.replace('micro_f1_', 'macro_f1_'));
    const systems = Object.keys(micro).filter(key => key !== 'Task');
    const unspecified = new Set(['Claude-3.5-Sonnet', 'Gemini-1.5-Pro', 'Gemini-1.5-Flash', 'GPT-4o', 'GPT-4']);
    return checked(systems.map(name => {
      if (!name || !Object.hasOwn(macro, name)) throw new Error('Changed ULSA system columns');
      const score = numberIn(micro[name]);
      const macroF1 = numberIn(macro[name]);
      if (Math.min(score, macroF1) < 0 || Math.max(score, macroF1) > 100) throw new Error('ULSA F1 scale');
      return {
        model: unspecified.has(name) ? name + ' (snapshot unspecified)' : name,
        score, metrics: { macroF1 },
      };
    }), 16);
  },
} satisfies Leaderboard;
