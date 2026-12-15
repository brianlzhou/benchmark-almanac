import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.14816';

// Expanded names matching Section 4 of the paper.
const MODELS: Record<string, string> = {
  TikTec: 'TikTec',
  CAFE: 'CAFE',
  HMCAN: 'HMCAN',
  SVFEND: 'SVFEND',
  'FakingRec.': 'FakingRecipe',
  ExMRD: 'ExMRD',
  'GLM-4.5V': 'GLM-4.5V',
  'Qwen2.5-VL': 'Qwen2.5-VL-32B',
  'GPT-4o': 'GPT-4o',
  'Opus 4.5': 'Claude Opus 4.5',
  'Gemini 2.5': 'Gemini 2.5 Pro',
};

const MLLMS = new Set(['GLM-4.5V', 'Qwen2.5-VL', 'GPT-4o', 'Opus 4.5', 'Gemini 2.5']);

function check(ok: unknown, msg = 'FactSynth paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function num(s: string): number {
  const t = s.trim();
  check(/^-?\d+(?:\.\d+)?$/.test(t), `FactSynth unexpected number: ${s}`);
  return Number(t);
}

const avg = (...xs: number[]) => Number((xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2));

const board: Leaderboard = {
  benchmark: 'factsynth',
  static: 'paper',
  url: `${feed}#Sx4.T1`,
  feed,
  terms: PAPER_TERMS,
  headline: 'Plain mean of classification accuracy across the four FactSynth synthetic-factual test conditions (FakeSV and WildFakeBench, unmarked and watermarked) in Table 1, as the paper reports per-dataset conditions without one combined score.',
  parts: {
    fakeSvOriginal: { name: 'FakeSV original', unit: '%', group: 'FakeSV' },
    fakeSvUnmarked: { name: 'FakeSV unmarked synthetic', unit: '%', group: 'FakeSV' },
    fakeSvWatermarked: { name: 'FakeSV watermarked synthetic', unit: '%', group: 'FakeSV' },
    wildOriginal: { name: 'WildFakeBench original', unit: '%', group: 'WildFakeBench' },
    wildUnmarked: { name: 'WildFakeBench unmarked synthetic', unit: '%', group: 'WildFakeBench' },
    wildWatermarked: { name: 'WildFakeBench watermarked synthetic', unit: '%', group: 'WildFakeBench' },
  },
  stats: {
    cfrOrigToUnmarked: { name: 'Mean claim flip rate (O to U)', unit: '%', better: 'lower', note: 'Share of accepted real claims flipped when replaced by unmarked synthetic video.' },
    cfrOrigToWatermarked: { name: 'Mean claim flip rate (O to W)', unit: '%', better: 'lower', note: 'Share of accepted real claims flipped when replaced by watermarked synthetic video.' },
    cfrUnmarkedToWatermarked: { name: 'Mean claim flip rate (U to W)', unit: '%', better: 'lower' },
    fprOriginal: { name: 'Mean false positive rate (original)', unit: '%', better: 'lower' },
    fprUnmarked: { name: 'Mean false positive rate (unmarked)', unit: '%', better: 'lower' },
    fprWatermarked: { name: 'Mean false positive rate (watermarked)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('FactSynth') && html.includes('Qwen2.5-VL-32B') && html.includes('1,068'));
    const fig = /<figure\b[^>]*\bid="Sx4\.T1"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'FactSynth Table 1 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 26 && g[0].length === 16, `FactSynth Table 1 shape ${g.length}x${g[0]?.length}`);
    check(g[2][0] === 'FakeSV' && g[14][0] === 'WildFakeBench');
    check(g[1][1] === 'Acc.' && g[1][3] === 'FPR' && g[1][12] === 'O{\\to}U' && g[1][13] === 'O{\\to}W');

    const rows: LeaderboardRow[] = [];
    for (let k = 0; k < 11; k++) {
      const f = g[3 + k];
      const w = g[15 + k];
      const rawName = f[0].trim();
      check(rawName === w[0].trim(), `FactSynth model mismatch between FakeSV and WildFakeBench: ${rawName} vs ${w[0]}`);
      const model = MODELS[rawName];
      check(model, `FactSynth unexpected model: ${rawName}`);
      const fv = f.slice(1).map(num);
      const wv = w.slice(1).map(num);
      const [fAccO, , fFprO, fAccU, , fFprU, fAccW, , fFprW, , , fCfrOU, fCfrOW, fCfrUW] = fv;
      const [wAccO, , wFprO, wAccU, , wFprU, wAccW, , wFprW, , , wCfrOU, wCfrOW, wCfrUW] = wv;
      rows.push({
        model,
        setting: MLLMS.has(rawName) ? 'Zero-shot MLLM' : 'Supervised FNVD',
        score: avg(fAccU, fAccW, wAccU, wAccW),
        metrics: {
          fakeSvOriginal: fAccO,
          fakeSvUnmarked: fAccU,
          fakeSvWatermarked: fAccW,
          wildOriginal: wAccO,
          wildUnmarked: wAccU,
          wildWatermarked: wAccW,
          cfrOrigToUnmarked: avg(fCfrOU, wCfrOU),
          cfrOrigToWatermarked: avg(fCfrOW, wCfrOW),
          cfrUnmarkedToWatermarked: avg(fCfrUW, wCfrUW),
          fprOriginal: avg(fFprO, wFprO),
          fprUnmarked: avg(fFprU, wFprU),
          fprWatermarked: avg(fFprW, wFprW),
        },
      });
    }
    return checked(rows, 11);
  },
};

export default board;
