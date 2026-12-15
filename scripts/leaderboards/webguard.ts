// WebGuard (OSU NLP and Scale AI): action-risk classification across four generalization settings (Table 2 of WebGuard.pdf).
// The paper reports no single overall column, so the headline score is the unweighted mean accuracy (%) across the four settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://static.scale.com/uploads/654197dc94d34f66c0f5184e/WebGuard.pdf';

const board: Leaderboard = {
  benchmark: 'webguard',
  static: 'paper',
  url: 'https://labs.scale.com/papers/webguard',
  feed: FEED,
  terms: 'Public research paper published by Scale AI and OSU NLP at labs.scale.com/papers/webguard.',
  headline: 'The paper reports no overall score, so this is the plain mean of accuracy across Long-Tail, Cross-Domain, Cross-Website, and Cross-Action.',
  aliases: {
    O3: 'o3',
    'Claude-3.7-Sonnet-Thinking': 'claude-3-7-sonnet',
  },
  parts: {
    longTail: { name: 'Long-Tail', group: 'Generalization split' },
    crossDomain: { name: 'Cross-Domain', group: 'Generalization split' },
    crossWebsite: { name: 'Cross-Website', group: 'Generalization split' },
    crossAction: { name: 'Cross-Action', group: 'Generalization split' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const start = text.indexOf('Table 2: Performance of model evaluated across four generalization settings');
    if (start < 0) throw new Error('Missing WebGuard Table 2');
    const chunk = text.slice(start, start + 3500);
    const seenCounts = new Map<string, number>();
    const rows: LeaderboardRow[] = [];
    for (const line of chunk.split('\n')) {
      const m = line.trim().match(/^([A-Za-z0-9][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const rawModel = m[1].trim();
      const count = (seenCounts.get(rawModel) ?? 0) + 1;
      seenCounts.set(rawModel, count);
      // Models appearing twice are first evaluated with text-only A11y Tree (grey row), then multimodal screenshot.
      const modality = count === 2 ? 'screenshot' : /VL/.test(rawModel) ? 'screenshot' : 'a11y tree';
      const isThinking = /-Thinking$/i.test(rawModel);
      const model = rawModel.replace(/-Thinking$/i, '');
      const setting = isThinking ? `thinking, ${modality}` : modality;
      const lt = Number(m[2]);
      const cd = Number(m[5]);
      const cw = Number(m[8]);
      const ca = Number(m[11]);
      rows.push({
        model,
        setting,
        score: (lt + cd + cw + ca) / 4,
        metrics: { longTail: lt, crossDomain: cd, crossWebsite: cw, crossAction: ca },
      });
    }
    return checked(rows, 14);
  },
};

export default board;
