import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1197.pdf';

const board: Leaderboard = {
  benchmark: 'analystbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1197/',
  feed: FEED,
  terms: 'Table 3 from the AnalystBench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Rubric checklist score (0 to 100 scale) on the default full-input configuration (task, sources, and table of contents).',
  harnesses: 'system',
  reference: ['Vanilla'],
  stats: {
    visualQuality: { name: 'Visual Quality', unit: 'score', better: 'higher', note: 'Normalized 0 to 100 LLM judgment score across utility, groundedness, readability, and reproducibility.' },
    visualCoverage: { name: 'Visual Coverage', unit: '%', better: 'higher' },
    hallucination: { name: 'Hallucination Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Default setup:\s*vanilla generation vs\.\s*coding agents/,
      /Ablation:\s*varying input components/,
      4000,
    );

    const rows: LeaderboardRow[] = [];
    let currentModel = '';
    for (const line of sec.split(/\r?\n/)) {
      if (/Ablation:\s*scaling model size/i.test(line)) continue;
      const m = line.match(
        /^\s*(.*?)\s+(Vanilla|Agents)\s+T\s*\+\s*S\s*\+\s*ToC\s+(\d+)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?|N\/A)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const maybeModel = cleanCell(m[1].replace(/[\u0000-\u001F\u007F-\u009F]/g, ' '));
      if (maybeModel) currentModel = maybeModel;
      if (!currentModel || isRefRow(currentModel)) continue;
      const harness = m[2] === 'Agents' ? 'OpenHands' : 'Vanilla';
      const vq = m[5] === 'N/A' ? undefined : Number(m[5]);
      rows.push({
        model: guardSnapshot(currentModel),
        harness,
        score: Number(m[4]),
        tokens: Number(m[3]),
        metrics: {
          ...(vq !== undefined ? { visualQuality: vq } : {}),
          visualCoverage: Number(m[6]),
          hallucination: Number(m[7]),
        },
      });
    }
    return rows;
  },
};

export default board;
