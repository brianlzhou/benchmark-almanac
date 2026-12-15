// Paper2Poster Tables 1, 2, 4 and 6–9. Table 11 reports judge stability
// on one system only. Table 5 times ten papers and is not a full run.
// Generators are complete systems. Do not map them to their base models.
import type { BoardStat, Leaderboard } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { exactPaperGrid } from '../lib/boards/exact-paper-grid.ts';

const url = 'https://arxiv.org/html/2505.21497';
const systems = ['4o-HTML', '4o-Image', 'OWL-4o', 'PPTAgent-4o', 'PosterAgent-4o', 'PosterAgent-Qwen-7B'];
const extra = ['4o-Image', 'PosterAgent-4o', 'PosterAgent-o4-mini', 'PosterAgent-Qwen-7B', 'PosterAgent-Qwen-72B'];
const judge = ['sim', 'ppl', 'figure', 'element', 'layout', 'engage', 'aesthetic', 'clarity', 'content', 'logic', 'info', 'score'];
const quiz = ['verOpen', 'verClosed', 'verbatim', 'intOpen', 'intClosed', 'interpretive', 'quiz', 'verAug', 'intAug', 'density'];
const cost = ['textIn', 'textOut', 'visionIn', 'visionOut', 'textTotal', 'visionTotal', 'input', 'tokens', 'total', 'time', 'cost'];
const stats: Record<string, BoardStat> = {};
function add(keys: string[], labels: string[], unit: string, better?: 'higher' | 'lower') {
  if (keys.length !== labels.length) throw new Error('Paper2Poster: internal label mismatch');
  keys.forEach((k, i) => { stats[k] = { name: labels[i], unit, better }; });
}
add(['ppl'], ['Text perplexity'], 'score', 'lower');
add(['sim', 'figure', ...judge.slice(3, -1)], ['Visual similarity', 'Figure relevance', 'Element quality', 'Layout balance',
  'Engagement', 'Aesthetic average', 'Clarity', 'Content completeness', 'Logical flow', 'Information average'], 'score', 'higher');
add(quiz.slice(0, 7), ['Verbatim, open readers', 'Verbatim, closed readers', 'Verbatim average',
  'Interpretive, open readers', 'Interpretive, closed readers', 'Interpretive average', 'PaperQuiz accuracy'], '%', 'higher');
add(quiz.slice(7), ['Verbatim, density adjusted', 'Interpretive, density adjusted', 'PaperQuiz, density adjusted'], 'score', 'higher');
add([...cost.slice(0, 7), 'total'], ['Text input', 'Text output', 'Vision input', 'Vision output', 'Text total', 'Vision total',
  'Total input', 'Input and output combined'], 'tokens', 'lower');
add(['time'], ['Runtime per poster'], 'seconds', 'lower');
add(['repeatMean', 'repeatStd', 'repeatLow', 'repeatHigh'], ['Mean of five judge runs', 'Judge standard deviation',
  'Judge mean, lower 95% limit', 'Judge mean, upper 95% limit'], 'score');

const board: Leaderboard = {
  benchmark: 'paper2poster', url, feed: url, static: 'paper', stats,
  terms: 'The Paper2Poster authors publish the tables on arXiv under CC BY 4.0.',
  headline: 'Overall VLM judge rating on a 1–5 scale across 100 paper–poster pairs. PaperQuiz tests information retention. Costs use May 2025 prices per poster.',
  async fetch() {
    const html = await paperHtml(url);
    const results = new Map<string, Record<string, number>>();
    function save(name: string, cols: string[], cells: string[]) {
      if (cells.length !== cols.length) throw new Error('Paper2Poster: changed column count for ' + name);
      const values = results.get(name) ?? {};
      for (const [i, key] of cols.entries()) {
        const text = cells[i];
        if (key === 'figure' && text === '–' && (name === '4o-HTML' || name === 'OWL-4o')) continue;
        if (!/^\d+(?:\.\d+)?$/.test(text)) throw new Error('Paper2Poster: invalid ' + name + ' ' + key);
        // Table 4 uses thousands for all nine token columns. Preserve the authors' reported totals.
        const v = cols === cost && i < 9 ? Math.round(Number(text) * 1000) : Number(text);
        if ((key in values && values[key] !== v) || (key === 'score' && (v < 1 || v > 5)) ||
            (stats[key]?.unit === '%' && v > 100)) throw new Error('Paper2Poster: inconsistent ' + name + ' ' + key);
        values[key] = v;
      }
      results.set(name, values);
    }
    function read(anchor: string, start: number, header: string, cols: string[], expected: string[]) {
      const grid = exactPaperGrid(html, anchor);
      if (grid[start - 1].map(s => s.replace(/ \\(up|down)arrow$/, '')).join('|') !== header) {
        throw new Error('Paper2Poster: changed header at ' + anchor);
      }
      const seen: string[] = [];
      for (const [label, ...cells] of grid.slice(start)) {
        if (/^(Paper|GT Poster|Oracle methods|End-to-end methods|Multi-Agent methods|PosterAgent variants|Baseline|PosterAgent with additional backbones)$/.test(label)) continue;
        const model = label === 'PosterAgent-Qwen' ? 'PosterAgent-Qwen-7B' : label;
        seen.push(model);
        save(model, cols, cells);
      }
      if (seen.join('|') !== expected.join('|')) throw new Error('Paper2Poster: systems changed at ' + anchor);
    }
    const qualityHeader = 'Model|Vis. Sim.|PPL|Fig. Rel.|Element|Layout|Engage.|Avg.|Clarity|Content|Logic|Avg.|Overall';
    const quizHeader = '|open-source|closed-source|V-Avg|open-source|closed-source|I-Avg|Overall|V-Avg|I-Avg|Overall';
    read('S5.T1', 3, qualityHeader, judge, systems);
    read('S5.T2', 3, quizHeader, quiz, systems);
    read('A5.T4', 1, 'Model|in_t (K)|out_t (K)|in_v (K)|out_v (K)|total_t (K)|total_v (K)|Input Tokens (K)|Output Tokens (K)|Total Tokens (K)|Time (s)|Cost ($)',
      cost, systems.filter(n => n !== '4o-Image'));
    read('A5.T7', 3, qualityHeader, judge, extra);
    read('A5.T8', 3, quizHeader, quiz, extra);
    read('A5.T9', 1, 'Model|Visual Sim|Overall VLM-as-Judge|PaperQuiz Raw Overall|PaperQuiz Aug Overall',
      ['sim', 'score', 'quiz', 'density'], extra);

    const mixed = exactPaperGrid(html, 'A5.T6');
    if (mixed.length !== 6 || mixed[1].join('|') !== 'LLM|VLM|Visual Similarity|PPL|Figure Relevance|Aesthetic|Information|Overall|V-Avg|I-Avg|Overall') {
      throw new Error('Paper2Poster: changed backbone comparison');
    }
    for (const [lm, vlm, ...cells] of mixed.slice(2)) {
      if (![lm, vlm].every(s => ['GPT-4o', 'Qwen-2.5-7B'].includes(s))) throw new Error('Paper2Poster: unknown backbone');
      const model = lm === vlm ? systems[lm === 'GPT-4o' ? 4 : 5] : 'PosterAgent (' + lm + ' LLM, ' + vlm + ' VLM)';
      save(model, ['sim', 'ppl', 'figure', 'aesthetic', 'info', 'score', 'verAug', 'intAug', 'density'], cells);
    }
    const repeat = exactPaperGrid(html, 'A5.T11');
    if (repeat.map(r => r[0]).join('|') !== 'Run||Run 1|Run 2|Run 3|Run 4|Run 5|Mean|Std|95% CI|' ||
        repeat[0][9] !== 'Overall' || repeat[2][9] !== results.get('PosterAgent-4o')!.score.toFixed(2)) {
      throw new Error('Paper2Poster: unexpected judge repeat table');
    }
    save('PosterAgent-4o', ['repeatMean', 'repeatStd', 'repeatLow', 'repeatHigh'],
      [repeat[7][9], repeat[8][9], repeat[9][9].slice(1, -1), repeat[10][9].slice(0, -1)]);
    return checked([...results].map(([model, { score, cost, tokens, ...metrics }]) => ({ model, score, cost, tokens, metrics })), 10);
  },
};
export default board;
