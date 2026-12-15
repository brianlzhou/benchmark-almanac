// The source reports no overall score. The headline is the plain mean of the 14 ESA language-pair parts, computed by this importer.
// WMT25 General Machine Translation Task evaluates models via human Error Span Annotation (ESA, 0 to 100 scale) on 14 directions
// and Multidimensional Quality Metrics (MQM, negative error scale) on 2 directions (Japanese to Chinese and English to Korean).
// Only Gemini-2.5-Pro (thinking mode, per Footnote 33) and Claude-4 received human evaluations on all 14 ESA directions in Section 7.4.
// Other organizer-evaluated LLMs (GPT-4.1, DeepSeek-V3, CommandA, and smaller models) missed one or more human-evaluated directions and are omitted.
// Anonymous shared-task teams and Human reference rows are also omitted. The two MQM directions stay in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.wmt-1.22.pdf';

const ESA_LPS = [
  { key: 'en_ar', label: 'English→Arabic (Egyptian)', name: 'English to Egyptian Arabic' },
  { key: 'en_et', label: 'English→Estonian', name: 'English to Estonian' },
  { key: 'en_bho', label: 'English→Bhojpuri', name: 'English to Bhojpuri' },
  { key: 'en_mas', label: 'English→Masai', name: 'English to Maasai' },
  { key: 'en_it', label: 'English→Italian', name: 'English to Italian' },
  { key: 'en_ru', label: 'English→Russian', name: 'English to Russian' },
  { key: 'en_is', label: 'English→Icelandic', name: 'English to Icelandic' },
  { key: 'en_uk', label: 'English→Ukrainian', name: 'English to Ukrainian' },
  { key: 'en_sr', label: 'English→Serbian (Cyrilic)', name: 'English to Serbian (Cyrillic)' },
  { key: 'cs_de', label: 'Czech→German', name: 'Czech to German' },
  { key: 'en_ja', label: 'English→Japanese', name: 'English to Japanese' },
  { key: 'en_cs', label: 'English→Czech', name: 'English to Czech' },
  { key: 'cs_uk', label: 'Czech→Ukrainian', name: 'Czech to Ukrainian' },
  { key: 'en_zh', label: 'English→Chinese', name: 'English to Chinese' },
] as const;

const MQM_LPS = [
  { key: 'ja_zh_mqm', label: 'Japanese→Chinese', name: 'Japanese to Chinese MQM' },
  { key: 'en_ko_mqm', label: 'English→Korean', name: 'English to Korean MQM' },
] as const;

const ALL_LPS = [...ESA_LPS, ...MQM_LPS] as const;

const board: Leaderboard = {
  benchmark: 'wmt25',
  static: 'paper',
  url: 'https://aclanthology.org/2025.wmt-1.22/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2025.wmt-1.22/.',
  headline: 'The paper reports no overall score, so this is the plain mean of human ESA scores across the 14 ESA directions in Section 7.4.',
  parts: Object.fromEntries(ESA_LPS.map((lp) => [lp.key, { name: lp.name, unit: 'score', better: 'higher' }])),
  stats: Object.fromEntries(MQM_LPS.map((lp) => [lp.key, { name: lp.name, unit: 'score', better: 'higher' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const startSearch = pdf.indexOf('7.3    Ranking of Constrained');
    const secStart = pdf.indexOf('Human evaluation shifts overall ranking.', startSearch);
    const secEnd = pdf.indexOf('7.5   Additional Analysis', secStart);
    if (startSearch < 0 || secStart < 0 || secEnd < 0) {
      throw new Error('Missing Section 7.4 official ranking tables in WMT25 paper');
    }
    const sec = pdf.slice(secStart, secEnd);
    const scores: Record<string, Record<string, number>> = {
      'Gemini-2.5-Pro': {},
      'Claude-4': {},
    };

    for (const page of sec.split('\f')) {
      const lines = page.split('\n');
      for (const [a, b] of [[0, 58], [58, 220]] as const) {
        let currentLp: string | undefined;
        for (const line of lines) {
          const seg = line.slice(a, b).trim();
          if (!seg) continue;
          const foundLp = ALL_LPS.find((lp) => seg.includes(lp.label) && !seg.includes('where Shy-hunyan'));
          if (foundLp) { currentLp = foundLp.key; continue; }
          if (!currentLp) continue;
          const m = seg.match(/(?:^|\s)(Gemini-2\.5-Pro|Claude-4)\s+(-?\d+\.\d+)\s+\d+\.\d+/);
          if (m) scores[m[1]][currentLp] = Number(m[2]);
        }
      }
    }

    const targets: { raw: string; model: string; setting?: string }[] = [
      { raw: 'Gemini-2.5-Pro', model: 'Gemini-2.5-Pro', setting: 'Thinking' },
      { raw: 'Claude-4', model: 'Claude-4 (snapshot unspecified)' },
    ];

    const rows: LeaderboardRow[] = targets.map(({ raw, model, setting }) => {
      const metrics = scores[raw];
      const esaVals = ESA_LPS.map((lp) => metrics[lp.key]);
      const mqmVals = MQM_LPS.map((lp) => metrics[lp.key]);
      if (esaVals.some((v) => !Number.isFinite(v)) || mqmVals.some((v) => !Number.isFinite(v))) {
        throw new Error(`Missing WMT25 Section 7.4 scores for ${raw}: ${JSON.stringify(metrics)}`);
      }
      const score = Number((esaVals.reduce((x, y) => x + y, 0) / esaVals.length).toFixed(2));
      return { model, ...(setting ? { setting } : {}), score, metrics };
    });

    return checked(rows, 2);
  },
};

export default board;
