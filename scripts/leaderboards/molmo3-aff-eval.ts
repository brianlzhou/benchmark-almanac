// Ai2, Molmo3, Appendix D.5. Table 5 mixes three benchmarks. Table 40 gives the four Aff-Eval tiers.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import {
  MOLMO3_ALIASES,
  MOLMO3_FEED,
  MOLMO3_TERMS,
  molmo3Page,
  molmo3Paper,
  parseMolmo3Table,
} from '../lib/boards/pb-na-molmo3.ts';

const board: Leaderboard = {
  benchmark: 'molmo3-aff-eval',
  static: 'paper',
  url: MOLMO3_FEED + '#page=68',
  feed: MOLMO3_FEED,
  terms: MOLMO3_TERMS,
  aliases: MOLMO3_ALIASES,
  headline:
    'The Almanac calculates the mean pointing F1 from the four rounded tier scores in Table 40. Ai2 gives each tier equal weight in Appendix D.5.',
  parts: {
    t0: 'T0 · Object and action named',
    t12: 'T1 + T2 · Action or function described',
    t3: 'T3 · Goal only',
    t4: 'T4 · Use with another object',
  },
  async fetch() {
    const page = molmo3Page(await molmo3Paper(), 'Table 40 Object affordance pointing (F1)');
    const [block, method] = page.split('Table 40 Object affordance pointing (F1)');
    if (!/Model\s+T0\s+T1\+T2\s+T3\s+T4\s+ReasonAff\s+HANDAL/.test(block)
      || !method.replace(/\s+/g, ' ').includes('Molmo3-Aff-Eval, itself the plain average of its four ladder rows (T0, T1+T2, T3 and T4)')) {
      throw new Error('Check the Aff-Eval columns and averaging rule');
    }
    const api = block.match(/\bProprietary\s+([\s\S]+?)\nOpen\s*\n/);
    if (!api || !method.replace(/\s+/g, ' ').includes('API models run with high reasoning')) {
      throw new Error('Check the Aff-Eval API settings');
    }
    const highReasoning = new Set(parseMolmo3Table(api[1], 6).map(row => row.model));
    if (highReasoning.size !== 5) throw new Error('Check the Aff-Eval API entries');
    const parsed = parseMolmo3Table(block, 6);
    if (parsed.length !== 21) throw new Error('Check the Aff-Eval runs');
    const rows: LeaderboardRow[] = parsed.map(({ model, setting, cells }) => {
      // The remaining two columns report ReasonAff and HANDAL on different questions.
      const [t0, t12, t3, t4] = cells;
      if (t0 == null || t12 == null || t3 == null || t4 == null
        || [t0, t12, t3, t4].some(x => x < 0 || x > 100 || !Number.isInteger(x * 10))) {
        throw new Error('Check Aff-Eval tier F1 for ' + model);
      }
      const tenths = [t0, t12, t3, t4].reduce((sum, x) => sum + x * 10, 0);
      return {
        model,
        setting: highReasoning.has(model) ? 'high reasoning' : setting,
        score: Math.round(tenths / 4) / 10,
        metrics: { t0, t12, t3, t4 },
      };
    });
    return checked(rows, 21);
  },
};

export default board;
