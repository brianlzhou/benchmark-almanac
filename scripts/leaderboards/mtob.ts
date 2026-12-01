// MTOB (Tanzer et al., ICLR 2024): Tables 1 and 2 report chrF scores for Kalamang->English
// and English->Kalamang translation across prompting settings. Headline score is each model's
// Best Kalamang->English chrF (Table 1), keeping Best English->Kalamang chrF (Table 2) and key
// resource-combination conditions in parts. Human rows are excluded.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const URL = 'https://proceedings.iclr.cc/paper_files/paper/2024/file/52d63f9e4b81f866bf69fb3c834aad47-Paper-Conference.pdf';

function parseBestChrFTable(chunk: string): Map<string, { best: number; zeroShot?: number; wordlist?: number; sentences?: number; wPlusS?: number }> {
  const out = new Map<string, { best: number; zeroShot?: number; wordlist?: number; sentences?: number; wPlusS?: number }>();
  const numOrDash = (s: string) => (/^\d+\.\d+$/.test(s) ? Number(s) : undefined);
  for (const line of chunk.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 .-]*?)\s+((?:(?:\d+\.\d+|-)\s+){12}\d+\.\d+)\s*$/);
    if (!m) continue;
    const model = m[1].trim();
    if (/^Human$/i.test(model)) continue;
    const cols = m[2].trim().split(/\s+/).map(numOrDash);
    if (cols.length !== 13 || cols[12] === undefined) continue;
    out.set(model, {
      zeroShot: cols[0],
      wordlist: cols[1],
      sentences: cols[2],
      wPlusS: cols[5],
      best: cols[12],
    });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'mtob',
  static: 'paper',
  url: URL,
  feed: `${URL} (Tables 1 and 2, Best chrF)`,
  terms: 'ICLR Proceedings hosts the open-access MTOB paper. The almanac credits and links the authors.',
  headline: 'Best Kalamang-to-English chrF score from Table 1 of the MTOB paper, with English-to-Kalamang Best chrF (Table 2) and prompting conditions in parts.',
  aliases: {
    'LLaMA-7B': 'llama-7b',
    'LLaMA-13B': 'llama-13b',
    'LLaMA-30B': 'llama-33b',
    'Llama 2-7B': 'llama-2-7b',
    'Llama 2-13B': 'llama-2-13b',
    'Llama 2-70B': 'llama-2-70b',
    'text-davinci-003': 'davinci-003',
    'gpt-3.5-turbo': 'gpt-3-5-turbo-jun-2023',
    'gpt-4': 'gpt-4-jun-2023',
    'Claude 2': 'claude-2',
  },
  parts: {
    engToKgvBest: { name: 'English to Kalamang (Best chrF)', group: 'Direction' },
    zeroShot: { name: 'Kalamang to English (zero-shot)', group: 'Prompt material' },
    wordlist: { name: 'Kalamang to English (wordlist)', group: 'Prompt material' },
    sentences: { name: 'Kalamang to English (parallel sentences)', group: 'Prompt material' },
    wordlistAndSentences: { name: 'Kalamang to English (wordlist + sentences)', group: 'Prompt material' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await pdfText(URL);
    const t1Start = raw.indexOf('Table 1: chrF scores for kgv');
    const t2Start = raw.indexOf('Table 2: chrF scores for eng', t1Start);
    const t3Start = raw.indexOf('Table 3: BLEU scores for kgv', t2Start);
    if (t1Start < 0 || t2Start < 0 || t3Start < 0) throw new Error('MTOB PDF Tables 1-2 missing');

    const t1 = parseBestChrFTable(raw.slice(t1Start, t2Start));
    const t2 = parseBestChrFTable(raw.slice(t2Start, t3Start));

    const rows: LeaderboardRow[] = [];
    for (const [model, r] of t1) {
      const rev = t2.get(model);
      const metrics: Record<string, number> = {};
      if (rev?.best !== undefined) metrics.engToKgvBest = rev.best;
      if (r.zeroShot !== undefined) metrics.zeroShot = r.zeroShot;
      if (r.wordlist !== undefined) metrics.wordlist = r.wordlist;
      if (r.sentences !== undefined) metrics.sentences = r.sentences;
      if (r.wPlusS !== undefined) metrics.wordlistAndSentences = r.wPlusS;
      rows.push({
        model,
        score: r.best,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`Expected at least 10 MTOB Table 1 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
