import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2601.09089';

const EM_KEYS = [
  'keystrokeEncode',
  'keystrokeDecode',
  'cipherDecipher',
  'bioSeq',
  'ocrNoise',
  'safetyMask',
  'treeStruct',
  'treePath',
  'mapSokoban',
  'mapFrozenLake',
  'gomokuLinear',
  'gomokuDiag',
] as const;

function mapModelCol(raw: string): { model: string; setting?: string } {
  const s = raw.replace(/\s+/g, ' ').trim();
  if (/^DS-V3$/i.test(s)) return { model: guardSnapshot('DeepSeek-V3') };
  if (/^DS-R1$/i.test(s)) return { model: guardSnapshot('DeepSeek-R1') };
  if (/^GPT-4$/i.test(s)) return { model: guardSnapshot('GPT-4') };
  if (/^o4-mini\s*\((low|high)\)$/i.test(s)) {
    const m = s.match(/\((low|high)\)/i);
    return { model: 'o4-mini', setting: m?.[1].toLowerCase() };
  }
  if (/^Qwen-2\.5\s*-7B-Ins$/i.test(s)) return { model: 'Qwen2.5-7B-Instruct' };
  if (/^DS-Qwen-\s*2\.5-7B$/i.test(s)) return { model: 'DeepSeek-R1-Distill-Qwen-7B' };
  if (/^Qwen-2\.5\s*-32B-Ins$/i.test(s)) return { model: 'Qwen2.5-32B-Instruct' };
  if (/^DS-Qwen-\s*2\.5-32B$/i.test(s)) return { model: 'DeepSeek-R1-Distill-Qwen-32B' };
  return { model: s };
}

const board: Leaderboard = {
  benchmark: 'subtokentest',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2601.09089)',
  headline: 'Mean Exact Match accuracy (%) across 12 character-level sub-token evaluation tasks (Table 2)',
  parts: {
    keystrokeEncode: { name: 'Keystroke Encoding EM', group: 'Sequence Transformation', unit: '%', better: 'higher' },
    keystrokeDecode: { name: 'Keystroke Decoding EM', group: 'Sequence Transformation', unit: '%', better: 'higher' },
    cipherDecipher: { name: 'Cipher and Decipher EM', group: 'Sequence Transformation', unit: '%', better: 'higher' },
    bioSeq: { name: 'Bio-seq EM', group: 'Sequence Transformation', unit: '%', better: 'higher' },
    ocrNoise: { name: 'OCR-noise EM', group: 'Text Canonicalization', unit: '%', better: 'higher' },
    safetyMask: { name: 'Safety-mask EM', group: 'Text Canonicalization', unit: '%', better: 'higher' },
    tableAlign: { name: 'Table Alignment Rate', group: 'Structured Data', unit: '%', better: 'higher' },
    treeStruct: { name: 'Tree Structure EM', group: 'Structured Data', unit: '%', better: 'higher' },
    treePath: { name: 'Tree Path EM', group: 'Structured Data', unit: '%', better: 'higher' },
    mapSokoban: { name: 'Map-Nav Sokoban EM', group: '2D Spatial Patterns', unit: '%', better: 'higher' },
    mapFrozenLake: { name: 'Map-Nav FrozenLake EM', group: '2D Spatial Patterns', unit: '%', better: 'higher' },
    gomokuLinear: { name: 'Gomoku Linear EM', group: '2D Spatial Patterns', unit: '%', better: 'higher' },
    gomokuDiag: { name: 'Gomoku Diagonal EM', group: '2D Spatial Patterns', unit: '%', better: 'higher' },
    rsaDiffF1: { name: 'RSA-diff F1', group: '2D Spatial Patterns', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-5': 'gpt-5',
    'o4-mini': 'o4-mini',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'DeepSeek-R1-Distill-Qwen-7B': 'deepseek-r1-distill-qwen-7b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 2:/i.test(t.caption) && /SubTokenTest/i.test(t.caption));
    if (!tbl) throw new Error('SubTokenTest Table 2 not found');

    const modelHeader = tbl.rows[1] ?? [];
    const colSpecs = modelHeader.slice(3).map((h, i) => ({ colIdx: i + 3, ...mapModelCol(h) }));
    const perCol: Array<{ metrics: Record<string, number>; tokens: number[] }> = colSpecs.map(() => ({
      metrics: {},
      tokens: [],
    }));

    for (const r of tbl.rows.slice(2)) {
      const task = (r[1] ?? '').trim();
      const metric = (r[2] ?? '').trim();
      let partKey: string | undefined;
      let scale100 = false;
      let isTokens = false;

      if (/Keystroke/i.test(task) && /Encoding EM/i.test(metric)) partKey = 'keystrokeEncode';
      else if (/Keystroke/i.test(task) && /Decoding EM/i.test(metric)) partKey = 'keystrokeDecode';
      else if (/Cipher/i.test(task) && /Exact Match/i.test(metric)) partKey = 'cipherDecipher';
      else if (/Bio-seq/i.test(task) && /Exact Match/i.test(metric)) partKey = 'bioSeq';
      else if (/OCR-noise/i.test(task) && /Exact Match/i.test(metric)) partKey = 'ocrNoise';
      else if (/Safety-mask/i.test(task) && /Exact Match/i.test(metric)) partKey = 'safetyMask';
      else if (/Table/i.test(task) && /Alignment Rate/i.test(metric)) partKey = 'tableAlign';
      else if (/Tree/i.test(task) && /Structure EM/i.test(metric)) partKey = 'treeStruct';
      else if (/Tree/i.test(task) && /Path EM/i.test(metric)) partKey = 'treePath';
      else if (/Sokoban/i.test(task) && /Exact Match/i.test(metric)) partKey = 'mapSokoban';
      else if (/FrozenLake/i.test(task) && /Exact Match/i.test(metric)) partKey = 'mapFrozenLake';
      else if (/Gomoku/i.test(task) && /Linear EM/i.test(metric)) partKey = 'gomokuLinear';
      else if (/Gomoku/i.test(task) && /Diagonal EM/i.test(metric)) partKey = 'gomokuDiag';
      else if (/RSA-diff/i.test(task) && /^F1$/i.test(metric)) { partKey = 'rsaDiffF1'; scale100 = true; }
      else if (/Token Num/i.test(metric)) isTokens = true;

      if (!partKey && !isTokens) continue;
      for (let i = 0; i < colSpecs.length; i++) {
        const v = firstNum(r[colSpecs[i].colIdx]);
        if (v === undefined) continue;
        if (isTokens) perCol[i].tokens.push(v);
        else if (partKey) perCol[i].metrics[partKey] = scale100 ? round(v * 100, 1) : v;
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < colSpecs.length; i++) {
      const emVals = EM_KEYS.map((k) => perCol[i].metrics[k]).filter((v): v is number => v !== undefined);
      if (emVals.length < 12) continue;
      const score = round(emVals.reduce((a, b) => a + b, 0) / emVals.length, 2);
      const meanTok = perCol[i].tokens.length
        ? Math.round(perCol[i].tokens.reduce((a, b) => a + b, 0) / perCol[i].tokens.length)
        : undefined;

      rows.push({
        model: colSpecs[i].model,
        ...(colSpecs[i].setting ? { setting: colSpecs[i].setting } : {}),
        score,
        ...(meanTok !== undefined ? { tokens: meanTok } : {}),
        metrics: perCol[i].metrics,
      });
    }
    return rows;
  },
};

export default board;
