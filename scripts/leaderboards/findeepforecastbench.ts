import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact API identifiers and settings from Appendix Table 22 of the paper
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'OpenAI GPT-5 (T)': { model: 'GPT-5', setting: 'high' },
  'Claude-Sonnet-4.5 (T)': { model: 'Claude Sonnet 4.5', setting: 'thinking' },
  'Grok 4 (T)': { model: 'Grok 4', setting: 'thinking' },
  'Deepseek-v3.2 (T)': { model: 'DeepSeek-V3.2-Exp', setting: 'thinking' },
  'Gemini 2.5 Pro (T)': { model: 'Gemini 2.5 Pro (May 2025)', setting: 'thinking' },
  'OpenAI GPT-5 (T+S)': { model: 'GPT-5', setting: 'medium+search' },
  'Claude-Sonnet-4.5 (T+S)': { model: 'Claude Sonnet 4.5', setting: 'thinking+search' },
  'Grok 4 (T+S)': { model: 'Grok 4', setting: 'thinking+search' },
  'Deepseek-v3.2 (T+S)': { model: 'DeepSeek-V3.2-Exp', setting: 'thinking+search' },
  'Gemini 2.5 Pro (T+S)': { model: 'Gemini 2.5 Pro (May 2025)', setting: 'thinking+search' },
  'Perplexity Sonar Deep Research': { model: 'Perplexity Sonar Deep Research', setting: 'high' },
  'Tongyi Deep Research': { model: 'Tongyi-DeepResearch-30B-A3B' },
  'OpenAI o3-deep-research': { model: 'OpenAI deep research' },
};

const board: Leaderboard = {
  benchmark: 'findeepforecastbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.634/',
  feed: 'https://aclanthology.org/2026.emnlp-main.634.pdf',
  terms: 'Tables 2, 3, and 22 from the FinDeepForecastBench paper in EMNLP 2026 (CC BY 4.0).',
  headline: 'Unweighted mean financial forecasting accuracy (0-100 scale) across eight global economies (US, CN, HK, JP, UK, DE, FR, SG) over the ten-week live horizon on FinDeepForecastBench.',
  parts: {
    us: { name: 'US', group: 'Market' },
    cn: { name: 'China', group: 'Market' },
    hk: { name: 'Hong Kong', group: 'Market' },
    jp: { name: 'Japan', group: 'Market' },
    uk: { name: 'UK', group: 'Market' },
    de: { name: 'Germany', group: 'Market' },
    fr: { name: 'France', group: 'Market' },
    sg: { name: 'Singapore', group: 'Market' },
    nonRecurrent: { name: 'Non-Recurrent Events', group: 'Scenario' },
    recurrent: { name: 'Recurrent Disclosures', group: 'Scenario' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+2:\s*Performance analysis across non-recurrent/, /4\.3\s+Main Results/, 5000);

    const t2Map = new Map<string, { nonRecurrent: number; recurrent: number }>();
    const t3Map = new Map<string, number[]>();

    for (const line of sec.split(/\r?\n/)) {
      // Table 2 sits on the left half (~cols 0-72), Table 3 sits on the right half (~cols 70+)
      const left = line.slice(0, 74).trim();
      const right = line.slice(70).trim();

      const m2 = left.match(/^([A-Za-z][A-Za-z0-9. +()-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (m2) {
        t2Map.set(cleanCell(m2[1]), { nonRecurrent: Number(m2[4]), recurrent: Number(m2[7]) });
      }

      const m3 = right.match(
        /([A-Za-z][A-Za-z0-9. +()-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/,
      );
      if (m3) {
        t3Map.set(cleanCell(m3[1]), m3.slice(2).map(Number));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [alias, mkts] of t3Map) {
      const [us, cn, hk, jp, uk, de, fr, sg] = mkts;
      const score = round(mkts.reduce((s, v) => s + v, 0) / 8, 1);
      const metrics: Record<string, number> = { us, cn, hk, jp, uk, de, fr, sg };
      const sc = t2Map.get(alias);
      if (sc) {
        metrics.nonRecurrent = sc.nonRecurrent;
        metrics.recurrent = sc.recurrent;
      }
      const mapped = MODEL_MAP[alias];
      const row: LeaderboardRow = {
        model: mapped ? mapped.model : guardSnapshot(alias),
        score,
        metrics,
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 13) throw new Error(`FinDeepForecastBench Tables 2-3 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
