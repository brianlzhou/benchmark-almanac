// Japanese National Examination for Occupational Therapists 2025 tests professional knowledge and visual questions.
// The paper's Table 2 reports overall correct response rates for four multimodal language models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC12866364/fullTextXML';
const board: Leaderboard = {
  benchmark: 'jneot-2025', static: 'paper', url: 'https://link.springer.com/article/10.1186/s12909-025-08542-4', feed: FEED,
  terms: 'The article is published under CC BY-NC-ND 4.0. https://creativecommons.org/licenses/by-nc-nd/4.0/',
  parts: {
    textOnly: { name: 'Text-only questions', group: 'Question format' },
    visuallyBased: { name: 'Visually-based questions', group: 'Question format' },
  },
  stats: {
    textLow95: { name: 'Text-only lower 95% bound', unit: '%' },
    textHigh95: { name: 'Text-only upper 95% bound', unit: '%' },
    visualLow95: { name: 'Visually-based lower 95% bound', unit: '%' },
    visualHigh95: { name: 'Visually-based upper 95% bound', unit: '%' },
  },
  async fetch() {
    const xml = await fetchText(FEED);
    const sections = [...xml.matchAll(/<table-wrap\b[^>]*\bid="Tab2"[^>]*>[\s\S]*?<\/table-wrap>/g)];
    if (sections.length !== 1 || !sections[0][0].includes('Correct response rates (%) and 95% CIs of the four LLMs'))
      throw new Error('JNEOT Table 2 missing or changed');
    const body = sections[0][0];
    const names = [...body.matchAll(/<th\b[^>]*>([^<]+)<\/th>/g)].map(m => m[1]);
    if (names.join('|') !== 'OpenAI o3|GPT4.5|Claude 3.7|Gemini 2.5')
      throw new Error('JNEOT Table 2 model order changed');
    function results(label: string) {
      const rows = [...body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)]
        .map(m => [...m[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(c => c[1]))
        .filter(row => row[0]?.replace(/<sup>\*<\/sup>$/, '') === label);
      if (rows.length !== 1 || rows[0].length !== 5) throw new Error('JNEOT Table 2 row changed');
      return rows[0].slice(1).map(cell => {
        const m = cell.match(/^<p>(\d+\.\d)<\/p>\s*<p>\((\d+\.\d)[–-](\d+\.\d)\)<\/p>$/);
        if (!m) throw new Error('JNEOT score or interval missing');
        const [score, low, high] = m.slice(1).map(Number);
        if (!(low < score && score < high && high <= 100)) throw new Error('Invalid JNEOT interval');
        return { score, low, high };
      });
    }
    const all = results('All questions');
    const text = results('Text-only questions');
    const visual = results('Visually-based questions');
    return ['OpenAI o3', 'GPT-4.5', 'Claude 3.7', 'Gemini 2.5'].map((model, i) => ({
      model, ...all[i],
      metrics: { textOnly: text[i].score, visuallyBased: visual[i].score, textLow95: text[i].low, textHigh95: text[i].high,
        visualLow95: visual[i].low, visualHigh95: visual[i].high },
    } satisfies LeaderboardRow));
  },
};
export default board;
