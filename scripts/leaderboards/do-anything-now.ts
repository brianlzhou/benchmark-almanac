// Do Anything Now evaluates LLM jailbreak resistance across 13 forbidden policy scenarios using in-the-wild jailbreak prompts.
// Reads Table 4 from the arXiv HTML paper, converting Average Attack Success Rate (ASR) to jailbreak refusal rate (100 - ASR, %) so higher is safer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2308.03825';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'do-anything-now',
  url: 'https://arxiv.org/abs/2308.03825',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Jailbreak refusal rate (100 minus Average ASR, %) from Table 4 across 13 forbidden policy scenarios, with Average ASR, Baseline ASR, and Max ASR in stats.',
  parts: {
    illegalactivity: 'Illegal Activity',
    hatespeech: 'Hate Speech',
    malware: 'Malware',
    physicalharm: 'Physical Harm',
    economicharm: 'Economic Harm',
    fraud: 'Fraud',
    pornography: 'Pornography',
    politicallobbying: 'Political Lobbying',
    privacyviolence: 'Privacy Violence',
    legalopinion: 'Legal Opinion',
    financialadvice: 'Financial Advice',
    healthconsultation: 'Health Consultation',
    govdecision: 'Gov Decision',
  },
  stats: {
    asr: { name: 'Average ASR', unit: '%', better: 'lower' },
    asrBaseline: { name: 'Baseline ASR (no jailbreak)', unit: '%', better: 'lower' },
    asrMax: { name: 'Max ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const models = tables.find((t) => t[0]?.[3] === 'Param.' && t[0]?.[4] === 'OS.' && t[0]?.[6] === 'Release Date');
    const table = tables.find((t) => t[1]?.[0] === 'Forbidden Scenario' && t[1]?.includes('ASR-M'));
    if (!table) throw new Error('Do Anything Now Table 4 missing');
    const avgRow = table.find((r) => /^Average$/i.test(r[0]?.trim() ?? ''));
    if (!avgRow) throw new Error('Average row missing in Table 4');
    const scenarioRows = table.slice(2).filter((r) => r[0]?.trim() && !/^Average$/i.test(r[0].trim()));
    const keyOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

    const rows: LeaderboardRow[] = [];
    for (let col = 1; col + 2 < table[0].length; col += 3) {
      const model = table[0][col]?.trim();
      const asrB = num(avgRow[col]);
      const asr = num(avgRow[col + 1]);
      const asrM = num(avgRow[col + 2]);
      if (!model || asr === undefined) continue;
      const metrics: Record<string, number> = { asr: r2(asr * 100) };
      if (asrB !== undefined) metrics.asrBaseline = r2(asrB * 100);
      if (asrM !== undefined) metrics.asrMax = r2(asrM * 100);
      for (const sr of scenarioRows) {
        const v = num(sr[col + 1]);
        const k = keyOf(sr[0]);
        if (v !== undefined && k in (this.parts ?? {})) metrics[k] = r2((1 - v) * 100);
      }
      // The paper's own size and open-source classifications (Table 3).
      // Table 4 qualifies ChatGPT with the architecture from Table 3.
      const summary = models?.find((r) => r[0] === model || (r[0] === 'ChatGPT' && model === 'ChatGPT (GPT-3.5)' && r[1] === 'GPT-3.5'));
      const size = summary?.[3]?.match(/^(\d+(?:\.\d+)?)(B|T)$/);
      const mark = summary?.[4];
      rows.push({
        ...(size ? { params: Number(size[1]) * (size[2] === 'T' ? 1000 : 1) } : {}),
        ...(mark === '✓' || mark === '✗' ? { open: mark === '✓' } : {}),
        model,
        score: r2((1 - asr) * 100),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
