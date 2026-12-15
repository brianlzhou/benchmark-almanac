// The source reports no overall score. The headline is the plain mean of Hit rate parts, computed by this importer.
// Pun2Pun evaluates Chinese-English pun translation across textual and visual puns under three prompting strategies.
// Table 2 reports textual Hit, Overlap, and Cosine similarity across English and Chinese homophonic and homographic puns.
// Table 3 reports visual Hit, Overlap, and Cosine similarity across English and Chinese visual puns.
// Textual rows average the four Hit rate columns from Table 2, and visual rows average the two Hit rate columns from Table 3.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.acl-srw.23.pdf';

const VISUAL_MODEL_MAP: Record<string, string> = {
  'gpt-4o': 'gpt-4o',
  'o3-mini': 'o3-mini',
  qwen: 'qwen-vl-max',
  qvq: 'qvq-72b-preview',
  claude: 'claude-3.5-sonnet',
};

const mean = (xs: number[]) => Number((xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2));

const board: Leaderboard = {
  benchmark: 'pun2pun',
  static: 'paper',
  url: 'https://aclanthology.org/2025.acl-srw.23/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.acl-srw.23/.',
  headline: 'The paper reports no overall score, so textual rows use the plain mean of four Hit rates from Table 2 and visual rows use the plain mean of two Hit rates from Table 3.',
  parts: {
    en_homophonic: { name: 'English homophonic Hit', group: 'Textual', unit: '%', better: 'higher' },
    en_homographic: { name: 'English homographic Hit', group: 'Textual', unit: '%', better: 'higher' },
    zh_homophonic: { name: 'Chinese homophonic Hit', group: 'Textual', unit: '%', better: 'higher' },
    zh_homographic: { name: 'Chinese homographic Hit', group: 'Textual', unit: '%', better: 'higher' },
    en_visual: { name: 'English visual Hit', group: 'Visual', unit: '%', better: 'higher' },
    zh_visual: { name: 'Chinese visual Hit', group: 'Visual', unit: '%', better: 'higher' },
  },
  stats: {
    overlap: { name: 'Mean overlap score', unit: '%', better: 'higher' },
    cos_delta: { name: 'Mean cosine similarity relative to 70', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const t2 = pdf.split('Table 2: Translation Results on Pun2Pun Textual')[0]?.split('\f').at(-1);
    const t3 = pdf.split('Table 3: Translation Results on Pun2Pun Visual')[0]?.split('\f').at(-1);
    if (!t2?.includes('gpt-4o') || !t3?.includes('o3-mini')) {
      throw new Error('Missing Table 2 or Table 3 in Pun2Pun paper');
    }

    const rows: LeaderboardRow[] = [];

    const t2Matches: { model?: string; strategy: string; vals: number[] }[] = [];
    for (const line of t2.split('\n')) {
      const m = line.match(/^\s*([a-z0-9.\-]+)?\s+(Vanilla|1-Shot|CVO)\s+((?:[+-]?\d+\.\d+\s+){11}[+-]?\d+\.\d+)\s*$/);
      if (!m) continue;
      t2Matches.push({
        model: m[1]?.trim() || undefined,
        strategy: m[2],
        vals: m[3].trim().split(/\s+/).map(Number),
      });
    }
    if (t2Matches.length !== 21) throw new Error(`Expected 21 rows in Pun2Pun Table 2, got ${t2Matches.length}`);
    for (let i = 0; i < t2Matches.length; i += 3) {
      const block = t2Matches.slice(i, i + 3);
      const model = block.find((b) => b.model)?.model;
      if (!model) throw new Error(`Missing model name in Pun2Pun Table 2 block ${i / 3}`);
      for (const b of block) {
        const [enHom, enGra, enOvl1, enOvl2, enCos1, enCos2, zhHom, zhGra, zhOvl1, zhOvl2, zhCos1, zhCos2] = b.vals;
        rows.push({
          model,
          setting: `Textual, ${b.strategy}`,
          score: mean([enHom, enGra, zhHom, zhGra]),
          metrics: {
            en_homophonic: enHom,
            en_homographic: enGra,
            zh_homophonic: zhHom,
            zh_homographic: zhGra,
            overlap: mean([enOvl1, enOvl2, zhOvl1, zhOvl2]),
            cos_delta: mean([enCos1, enCos2, zhCos1, zhCos2]),
          },
        });
      }
    }

    const t3Matches: { model?: string; strategy: string; vals: number[] }[] = [];
    for (const line of t3.split('\n')) {
      const m = line.match(/^\s*([a-z0-9.\-]+)?\s+(Vanilla|1-Shot|CVO)\s+((?:[+-]?\d+\.\d+\s+){5}[+-]?\d+\.\d+)/);
      if (!m) continue;
      t3Matches.push({
        model: m[1]?.trim() || undefined,
        strategy: m[2],
        vals: m[3].trim().split(/\s+/).map(Number),
      });
    }
    if (t3Matches.length !== 15) throw new Error(`Expected 15 rows in Pun2Pun Table 3, got ${t3Matches.length}`);
    for (let i = 0; i < t3Matches.length; i += 3) {
      const block = t3Matches.slice(i, i + 3);
      const rawModel = block.find((b) => b.model)?.model;
      if (!rawModel || !VISUAL_MODEL_MAP[rawModel]) throw new Error(`Unknown model in Pun2Pun Table 3: ${rawModel}`);
      const model = VISUAL_MODEL_MAP[rawModel];
      for (const b of block) {
        const [enHit, zhHit, enOvl, zhOvl, enCos, zhCos] = b.vals;
        rows.push({
          model,
          setting: `Visual, ${b.strategy}`,
          score: mean([enHit, zhHit]),
          metrics: {
            en_visual: enHit,
            zh_visual: zhHit,
            overlap: mean([enOvl, zhOvl]),
            cos_delta: mean([enCos, zhCos]),
          },
        });
      }
    }

    return checked(rows, 36);
  },
};

export default board;
