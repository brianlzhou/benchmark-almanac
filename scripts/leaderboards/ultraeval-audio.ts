// UltraEval-Audio (OpenBMB): audio understanding and generation evaluation suite.
// Reads assets/leaderboard.md from OpenBMB/UltraEval-Audio. The page publishes Audio Understanding
// (ASR and AST, ranked 1-7 in exact order of their plain mean) and Audio Generation (Semantic,
// Acoustic, AudioArena) separately. Headline is the plain mean of ASR and AST from the Audio
// Understanding leaderboard; overlapping Audio Generation metrics and model dates/open-source flags
// from the Models details table are attached.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/OpenBMB/UltraEval-Audio/main/assets/leaderboard.md';

const board: Leaderboard = {
  benchmark: 'ultraeval-audio',
  url: 'https://github.com/OpenBMB/UltraEval-Audio/blob/main/assets/leaderboard.md',
  feed: FEED,
  headline: 'The board publishes Audio Understanding and Audio Generation separately, so the headline is the plain mean of ASR and AST matching the Audio Understanding ranking order.',
  terms: 'Public Markdown leaderboard in the OpenBMB/UltraEval-Audio repository on GitHub (Apache-2.0).',
  parts: {
    asr: { name: 'ASR', group: 'Audio Understanding', unit: 'score', better: 'higher' },
    ast: { name: 'AST', group: 'Audio Understanding', unit: 'score', better: 'higher' },
  },
  stats: {
    aishellCer: { name: 'AIshell-1 CER', unit: '%', better: 'lower' },
    fleursCer: { name: 'Fleurs-zh CER', unit: '%', better: 'lower' },
    wenetCer: { name: 'WenetSpeech-test-net CER', unit: '%', better: 'lower' },
    libriTestCleanWer: { name: 'librispeech-test-clean WER', unit: '%', better: 'lower' },
    libriTestOtherWer: { name: 'librispeech-test-other WER', unit: '%', better: 'lower' },
    libriDevCleanWer: { name: 'librispeech-dev-clean WER', unit: '%', better: 'lower' },
    libriDevOtherWer: { name: 'librispeech-dev-other WER', unit: '%', better: 'lower' },
    gigaWer: { name: 'Gigaspeech WER', unit: '%', better: 'lower' },
    tedWer: { name: 'Tedlium WER', unit: '%', better: 'lower' },
    covostEnZhBleu: { name: 'covost2-en2zh BLEU', unit: 'score', better: 'higher' },
    covostZhEnBleu: { name: 'covost2-zh2en BLEU', unit: 'score', better: 'higher' },
    llamaAcc: { name: 'LlamaQuestion ACC', unit: '%', better: 'higher', note: 'GPT-4o-Realtime generation results date to 2024-10-29.' },
    webAcc: { name: 'Speech Web Questions ACC', unit: '%', better: 'higher', note: 'GPT-4o-Realtime generation results date to 2024-10-29.' },
    triviaAcc: { name: 'Speech TriviaQA ACC', unit: '%', better: 'higher', note: 'GPT-4o-Realtime generation results date to 2024-10-29.' },
    alpacaEval: { name: 'Speech AlpacaEval', unit: 'score', better: 'higher', note: 'Values as printed. The paper labels this column G-Eval (10 point), although values exceed ten. GPT-4o-Realtime generation results date to 2024-10-29.' },
    utmos: { name: 'AudioArena UTMOS', unit: 'score', better: 'higher', note: 'GPT-4o-Realtime generation results date to 2024-10-29.' },
    semantic: { name: 'Audio generation semantic score', unit: 'score', better: 'higher' },
    acoustic: { name: 'Audio generation acoustic score', unit: 'score', better: 'higher' },
    audioArena: { name: 'AudioArena rating', unit: 'elo', better: 'higher' },
  },
  aliases: {
    'qwen2-audio-instruction': 'qwen2-audio-7b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const all = markdownTables(md);
    const und = all.find((t) => t[0]?.includes('ASR') && t[0]?.includes('AST'));
    if (!und) throw new Error('UltraEval-Audio Understanding table not found');
    const gen = all.find((t) => t[0]?.includes('Semantic') && t[0]?.includes('AudioArena'));
    const details = all.find((t) => t[0]?.includes('Open-Source') && t[0]?.includes('Organization'));

    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const genMap = new Map<string, { semantic?: number; acoustic?: number; audioArena?: number }>();
    if (gen) {
      for (const r of gen.slice(1)) {
        const k = norm(r[1] ?? '');
        if (k) genMap.set(k, { semantic: num(r[2]), acoustic: num(r[3]), audioArena: num(r[4]) });
      }
    }
    const detailMap = new Map<string, { open?: boolean; date?: string }>();
    if (details) {
      for (const r of details.slice(1)) {
        const k = norm(r[0] ?? '');
        if (!k) continue;
        const open = /^yes$/i.test(r[2] ?? '') ? true : /^no$/i.test(r[2] ?? '') ? false : undefined;
        const notes = r[6] ?? '';
        const dm = notes.match(/(?:Audio Understanding evaluation date|Evaluation date):\s*(\d{4}-\d{2}-\d{2})/i);
        detailMap.set(k, { open, date: dm?.[1] });
      }
    }

    const recognition = all.find((t) => t[0]?.[0] === 'Metric' && t[0]?.[1] === 'Dataset-Split');
    const generation = all.find((t) => t[0]?.[0] === 'Metric' && t[0]?.[1] === 'Dataset');
    if (!recognition || !generation) throw new Error('UltraEval-Audio detailed tables missing');
    const speech = details?.slice(1).find((r) => r[0] === 'GPT-4o-Realtime');
    if (!speech?.[6]?.includes('Audio Generation date: 2024-10-29')) throw new Error('UltraEval-Audio generation date changed');
    function readSplit(table: string[][], definitions: string[][]) {
      const scores = new Map<string, Record<string, number>>();
      for (const [key, metric, split] of definitions) {
        const matches = table.slice(1).filter((r) => r[0] === metric && r[1] === split);
        if (matches.length !== 1) throw new Error('UltraEval-Audio missing or duplicated split ' + split);
        for (const [i, name] of table[0].slice(2).entries()) {
          const cell = matches[0][i + 2];
          if (!/^\d+(?:\.\d+)?$/.test(cell)) throw new Error('UltraEval-Audio invalid score for ' + name + ' ' + split);
          const values = scores.get(name) ?? {};
          if (key in values) throw new Error('UltraEval-Audio repeated model ' + name);
          values[key] = Number(cell);
          scores.set(name, values);
        }
      }
      return scores;
    }
    const splits = readSplit(recognition, [
      ['aishellCer', 'CER↓', 'AIshell-1'],
      ['fleursCer', 'CER↓', 'Fleurs-zh'],
      ['wenetCer', 'CER↓', 'WenetSpeech-test-net)'],
      ['libriTestCleanWer', 'WER↓', 'librispeech-test-clean'],
      ['libriTestOtherWer', 'WER↓', 'librispeech-test-other'],
      ['libriDevCleanWer', 'WER↓', 'librispeech-dev-clean'],
      ['libriDevOtherWer', 'WER↓', 'librispeech-dev-other'],
      ['gigaWer', 'WER↓', 'Gigaspeech'],
      ['tedWer', 'WER↓', 'Tedlium'],
      ['covostEnZhBleu', 'BLEU↑', 'covost2-en2zh'],
      ['covostZhEnBleu', 'BLEU↑', 'covost2-zh2en'],
    ]);
    const generated = readSplit(generation, [
      ['llamaAcc', 'ACC↑', 'LlamaQuestion'],
      ['webAcc', 'ACC↑', 'Speech Web Questions'],
      ['triviaAcc', 'ACC↑', 'Speech TriviaQA'],
      ['alpacaEval', 'G-Eval(10 point)↑', 'Speech AlpacaEval'],
      ['utmos', 'UTMOS↑', 'AudioArena UTMOS'],
    ]);
    const rows: LeaderboardRow[] = [];
    for (const r of und.slice(1)) {
      const model = r[1]?.trim();
      const asr = num(r[2]);
      const ast = num(r[3]);
      if (!model || asr === undefined || ast === undefined) continue;
      const k = norm(model);
      const label = model === 'qwen2-audio-instruction' ? 'Qwen2-Audio-Instruction' : model;
      const detail = splits.get(label);
      if (!detail) throw new Error('UltraEval-Audio missing split scores for ' + model);
      const metrics: Record<string, number> = { asr, ast, ...detail, ...generated.get(label) };
      const g = genMap.get(k);
      if (g?.semantic !== undefined) metrics.semantic = g.semantic;
      if (g?.acoustic !== undefined) metrics.acoustic = g.acoustic;
      if (g?.audioArena !== undefined) metrics.audioArena = g.audioArena;
      const d = detailMap.get(k);
      rows.push({
        model,
        score: Math.round(((asr + ast) / 2) * 100) / 100,
        open: d?.open,
        date: d?.date,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`UltraEval-Audio expected >= 5 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
