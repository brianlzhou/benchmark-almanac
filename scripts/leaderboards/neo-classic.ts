// Neo-Classic (ACL 2026) tests out-of-sample linguistic-aesthetic reasoning on strictly metrical contemporary classical Chinese poetry (2010-2025).
// Table 6 reports full accuracy@IF (%) across contemporary (today.*) and historical control (tang.*/song.*) probes for 8 complete models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const URL = 'https://aclanthology.org/2026.acl-long.1266/';
const FEED = 'https://aclanthology.org/2026.acl-long.1266.pdf';

// Table 6 column indices (0-based across the 9 LLM columns: 4o, 5P, DS, G2.5, G3, QM, Q30, Xz, Yi).
// 5P (GPT-5-Pro) is excluded because Table 6 evaluates it on only 1 of 41 tasks (today.sort_poem.lyu_cot_expert).
const MODEL_COLS: Array<{ col: number; name: string }> = [
  { col: 0, name: 'GPT-4o' },
  { col: 2, name: 'DeepSeek-V3.2' },
  { col: 3, name: 'Gemini 2.5 Pro' },
  { col: 4, name: 'Gemini 3 Pro Preview' },
  { col: 5, name: 'Qwen3-Max' },
  { col: 6, name: 'Qwen3-30B' },
  { col: 7, name: 'Xunzi-Qwen3-8B' },
  { col: 8, name: 'Yi-34B (variant unspecified)' },
];

const CORE_TODAY_TASKS = [
  { task: 'today.guess_author.fewshot3', key: 'guessAuthor' },
  { task: 'today.guess_ci_tone.standard', key: 'guessCiTone' },
  { task: 'today.guess_word.standard', key: 'guessWord' },
  { task: 'today.match_sentence.standard', key: 'matchSentence' },
  { task: 'today.sort_poem.jue', key: 'sortJue' },
  { task: 'today.sort_poem.lyu', key: 'sortLyu' },
] as const;

const PAIRED_HISTORICAL_TASKS = [
  'tang.guess_author.fewshot3',
  'song.guess_ci_tone.standard',
  'tang.guess_word.standard',
  'tang.match_sentence.standard',
  'tang.sort_poem.jue',
  'tang.sort_poem.lyu',
] as const;

const board: Leaderboard = {
  benchmark: 'neo-classic',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'Neo-Classic (ACL 2026), Table 6. ACL Anthology, CC BY 4.0.',
  headline: 'Unweighted mean accuracy@IF (%) across the six canonical non-CoT contemporary classical Chinese poetry probes in Table 6 (authorship 3-shot, Ci tone, cloze, sentence matching, Jue sorting, and Lyu sorting).',
  parts: {
    guessAuthor: { name: 'Guess Author (3-shot)', group: 'Probe', unit: '%', better: 'higher' },
    guessCiTone: { name: 'Guess Ci Tone', group: 'Probe', unit: '%', better: 'higher' },
    guessWord: { name: 'Guess Word (Standard)', group: 'Probe', unit: '%', better: 'higher' },
    matchSentence: { name: 'Match Sentence (Standard)', group: 'Probe', unit: '%', better: 'higher' },
    sortJue: { name: 'Sort Poem (Jue)', group: 'Probe', unit: '%', better: 'higher' },
    sortLyu: { name: 'Sort Poem (Lyu)', group: 'Probe', unit: '%', better: 'higher' },
  },
  stats: {
    guessWordToneMixed: { name: 'Guess Word (Tone Mixed)', unit: '%', better: 'higher' },
    matchCouplets: { name: 'Match Sentence (Couplets)', unit: '%', better: 'higher' },
    sortLyuCotExpert: { name: 'Sort Poem (Lyu, CoT-Expert)', unit: '%', better: 'higher' },
    historicalMean: { name: 'Historical control mean', unit: '%', better: 'higher', note: 'Unweighted mean across the six paired Tang and Song historical control probes in Table 6.' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const t6 = sliceBetween(text, /Table 6: Full evaluation benchmark accuracy/i, /Legend:\s*4o/i, 12000);

    const taskVals = new Map<string, number[]>();
    for (const line of t6.split(/\r?\n/)) {
      const m = line.match(/^\s*((?:today|tang|tang300|tangsong|song)\.[a-z0-9_.]+)\s+(.+?)\s*$/);
      if (!m) continue;
      const task = m[1];
      if (taskVals.has(task)) continue;
      const toks = m[2].trim().split(/\s+/);
      if (toks.length < 9) continue;
      const nums = toks.slice(0, 9).map((t) => (/^[–—-]$/.test(t) ? Number.NaN : Number(t)));
      taskVals.set(task, nums);
    }

    const rows: LeaderboardRow[] = [];
    for (const { col, name } of MODEL_COLS) {
      const metrics: Record<string, number> = {};
      const coreScores: number[] = [];
      for (const { task, key } of CORE_TODAY_TASKS) {
        const v = taskVals.get(task)?.[col];
        if (v === undefined || !Number.isFinite(v)) {
          throw new Error(`neo-classic: missing ${task} for ${name}`);
        }
        metrics[key] = v;
        coreScores.push(v);
      }

      const toneMixed = taskVals.get('today.guess_word.tone_mixed')?.[col];
      if (toneMixed !== undefined && Number.isFinite(toneMixed)) metrics.guessWordToneMixed = toneMixed;
      const couplets = taskVals.get('today.match_sentence.couplets')?.[col];
      if (couplets !== undefined && Number.isFinite(couplets)) metrics.matchCouplets = couplets;
      const lyuExpert = taskVals.get('today.sort_poem.lyu_cot_expert')?.[col];
      if (lyuExpert !== undefined && Number.isFinite(lyuExpert)) metrics.sortLyuCotExpert = lyuExpert;

      const histScores = PAIRED_HISTORICAL_TASKS.map((t) => taskVals.get(t)?.[col]).filter(
        (v): v is number => v !== undefined && Number.isFinite(v),
      );
      if (histScores.length === PAIRED_HISTORICAL_TASKS.length) {
        metrics.historicalMean = round(histScores.reduce((a, b) => a + b, 0) / histScores.length, 2);
      }

      rows.push({
        model: guardSnapshot(name),
        score: round(coreScores.reduce((a, b) => a + b, 0) / coreScores.length, 2),
        metrics,
      });
    }

    if (rows.length < 8) throw new Error(`neo-classic: expected 8 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
