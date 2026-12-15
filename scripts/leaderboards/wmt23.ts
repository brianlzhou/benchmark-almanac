// The source reports no overall score. The headline is the plain mean of the 8 language-pair parts, computed by this importer.
// WMT23 General Machine Translation Task evaluates translation quality using human Direct Assessment (DA+SQM).
// Table 6 reports official human DA scores across eight language directions. Only named models (GPT4-5shot,
// NLLB_Greedy, and NLLB_MBR_BLEU) are imported. Anonymous online services and shared-task team submissions are omitted.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.wmt-1.1.pdf';

const LPS = [
  { key: 'de_en', label: 'German→English', name: 'German to English' },
  { key: 'en_de', label: 'English→German', name: 'English to German' },
  { key: 'en_cs', label: 'English→Czech', name: 'English to Czech' },
  { key: 'cs_uk', label: 'Czech→Ukrainian', name: 'Czech to Ukrainian' },
  { key: 'zh_en', label: 'Chinese→English', name: 'Chinese to English' },
  { key: 'en_zh', label: 'English→Chinese', name: 'English to Chinese' },
  { key: 'ja_en', label: 'Japanese→English', name: 'Japanese to English' },
  { key: 'en_ja', label: 'English→Japanese', name: 'English to Japanese' },
] as const;

const SYSTEM_MAP: Record<string, { model: string; setting: string }> = {
  'GPT4-5shot': { model: 'GPT-4', setting: '5-shot' },
  NLLB_Greedy: { model: 'NLLB', setting: 'Greedy' },
  NLLB_MBR_BLEU: { model: 'NLLB', setting: 'MBR-BLEU' },
};

const board: Leaderboard = {
  benchmark: 'wmt23',
  static: 'paper',
  url: 'https://aclanthology.org/2023.wmt-1.1/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2023.wmt-1.1/.',
  headline: 'The paper reports no overall score, so this is the plain mean of human DA+SQM scores across the 8 Table 6 directions.',
  parts: Object.fromEntries(LPS.map((lp) => [lp.key, { name: lp.name, unit: 'score', better: 'higher' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const page = pdf.split('Table 6: Official results of WMT23')[0]?.split('\f').at(-1);
    if (!page || !page.includes('German→English') || !page.includes('English→Japanese')) {
      throw new Error('Missing Table 6 in WMT23 paper');
    }

    const lines = page.split('\n');
    const colBounds: [number, number][] = [[0, 44], [44, 87], [87, 200]];
    const scores: Record<string, Record<string, number>> = {
      'GPT4-5shot': {},
      NLLB_Greedy: {},
      NLLB_MBR_BLEU: {},
    };

    for (const [a, b] of colBounds) {
      let currentLp: string | undefined;
      for (const line of lines) {
        const seg = line.slice(a, b).trim();
        if (!seg) continue;
        const foundLp = LPS.find((lp) => seg === lp.label);
        if (foundLp) { currentLp = foundLp.key; continue; }
        if (!currentLp) continue;
        const m = seg.match(/^\d+(?:-\d+)?\s+(\d+\.\d+)\s+(GPT4-5shot|NLLB_Greedy|NLLB_MBR_BLEU)$/);
        if (m) scores[m[2]][currentLp] = Number(m[1]);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [sys, info] of Object.entries(SYSTEM_MAP)) {
      const metrics = scores[sys];
      const vals = LPS.map((lp) => metrics[lp.key]);
      if (vals.some((v) => !Number.isFinite(v))) {
        throw new Error(`Missing language-pair DA scores for ${sys}: ${JSON.stringify(metrics)}`);
      }
      const score = Number((vals.reduce((x, y) => x + y, 0) / vals.length).toFixed(2));
      rows.push({ model: info.model, setting: info.setting, score, metrics });
    }
    return checked(rows, 3);
  },
};

export default board;
