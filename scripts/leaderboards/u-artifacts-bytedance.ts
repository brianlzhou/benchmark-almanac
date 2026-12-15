import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/research/Seed-1.8-Modelcard.pdf';

export function readUArtifacts(report: string): LeaderboardRow[] {
  const pages = report.split('\f');
  const table = pages[6]?.replace(/\s+/g, ' ') ?? '';
  const appendix = pages[29]?.replace(/\s+/g, ' ') ?? '';
  if (!table.includes('Table 4 Evaluation of Seed1.8') || !table.includes('Unless otherwise noted, we report Pass@1') ||
      !table.includes('GPT-5 Claude- Gemini- Gemini- Capability Benchmark Seed1.8 High Sonnet-4.5 2.5-pro 3-pro') ||
      !appendix.includes('B.1.5 U-Artifacts') || !appendix.includes('199 cases across 13 topics')) {
    throw new Error('Review Seed1.8 Table 4 and Appendix B.1.5');
  }
  const matches = pages[6].split('\n').filter(line => /^\s*U-Artifacts\s+/.test(line));
  const row = matches[0]?.trim().split(/\s+/);
  // The text below the table also mentions U-Artifacts. Read only its labeled score row.
  if (matches.length !== 1 || row.join(' ') !== 'U-Artifacts 56.8 37.3 33.4 57.8 49.2')
    throw new Error('Review the five U-Artifacts results');
  return ['GPT-5', 'Claude-Sonnet-4.5', 'Gemini-2.5-pro (snapshot unspecified)', 'Gemini-3-pro', 'Seed1.8'].map((model, i) => ({
    model, score: Number(row[i + 1]), ...(i === 0 ? { setting: 'High' } : {}),
  }));
}
const board: Leaderboard = {
  benchmark: 'u-artifacts-bytedance', static: 'paper', url: feed + '#page=7', feed,
  terms: 'ByteDance Seed publishes the model card. The PDF host returned 404 for robots.txt. No separate score license was found.',
  headline: 'ByteDance reports U-Artifacts pass@1 for five models. A GUI agent evaluates the artifacts across four task families.',
  async fetch() { return readUArtifacts(await pdfText(feed)); },
};
export default board;
