// Workflow-CAD-Bench (Tsinghua University and Tencent Hunyuan): 200 agentic CAD modeling tasks across 3 tracks.
// Reads the backbone comparison table (Table 1) on the makers' project page.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text as htmlText } from '../lib/html.ts';

const URL = 'https://workflowcad.github.io/';

function parseTokens(s: string): number | undefined {
  const m = s.match(/([\d.]+)\s*([kKmM])?/);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return undefined;
  const mul = m[2]?.toLowerCase() === 'k' ? 1000 : m[2]?.toLowerCase() === 'm' ? 1_000_000 : 1;
  return Math.round(n * mul);
}

const board: Leaderboard = {
  benchmark: 'workflow-cad-bench',
  url: 'https://workflowcad.github.io/#results',
  feed: URL,
  terms: 'Published on the public workflowcad.github.io project page.',
  static: 'paper',
  aliases: {
    'GPT-6-Astra': 'gpt-6-astra',
    'GPT-5.6-Sol': 'gpt-5-6-sol',
    'Claude-Opus-5': 'claude-opus-5',
    'Gemini-3.1-Pro': 'gemini-3-1-pro',
    'DeepSeek-v4-Pro': 'deepseek-v4-pro',
    'GLM-5.3': 'glm-5-3',
    'Kimi-K3': 'kimi-k3',
  },
  parts: {
    textToPart: { name: 'Text-to-part', group: 'Track', unit: '%', better: 'higher', note: 'First-attempt pass rate across 100 text-to-part tasks.' },
    threeViewToPart: { name: 'Three-view-to-part', group: 'Track', unit: '%', better: 'higher', note: 'First-attempt pass rate across 50 engineering-drawing tasks.' },
    assembly: { name: 'Assembly', group: 'Track', unit: '%', better: 'higher', note: 'First-attempt pass rate across 50 multi-part assembly tasks.' },
  },
  stats: {
    overallScore: { name: 'Overall quality score', unit: 'score', better: 'higher', note: 'Mean 0 to 100 quality score across all 200 tasks.' },
    textToPartScore: { name: 'Text-to-part quality score', unit: 'score', better: 'higher' },
    threeViewScore: { name: 'Three-view quality score', unit: 'score', better: 'higher' },
    assemblyScore: { name: 'Assembly quality score', unit: 'score', better: 'higher' },
    tokens: { name: 'Average tokens per task', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tables = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const tbl = tables.find((t) => /Backbone/i.test(t) && /GPT-6-Astra/i.test(t));
    if (!tbl) throw new Error('Workflow-CAD-Bench: missing backbone comparison table');

    const rows: LeaderboardRow[] = [];
    for (const trMatch of tbl.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...trMatch[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => htmlText(m[1]));
      if (cells.length !== 16) continue;
      const model = cells[0].trim();
      if (!model || /human baseline|backbone/i.test(model)) continue;
      const overallPass = Number(cells[13]);
      if (!Number.isFinite(overallPass)) continue;
      const metrics: Record<string, number> = {};
      const t2p = Number(cells[1]);
      const t2pScore = Number(cells[2]);
      const v3 = Number(cells[5]);
      const v3Score = Number(cells[6]);
      const asm = Number(cells[9]);
      const asmScore = Number(cells[10]);
      const ovScore = Number(cells[14]);
      if (Number.isFinite(t2p)) metrics.textToPart = Math.round(t2p * 1000) / 10;
      if (Number.isFinite(v3)) metrics.threeViewToPart = Math.round(v3 * 1000) / 10;
      if (Number.isFinite(asm)) metrics.assembly = Math.round(asm * 1000) / 10;
      if (Number.isFinite(ovScore)) metrics.overallScore = ovScore;
      if (Number.isFinite(t2pScore)) metrics.textToPartScore = t2pScore;
      if (Number.isFinite(v3Score)) metrics.threeViewScore = v3Score;
      if (Number.isFinite(asmScore)) metrics.assemblyScore = asmScore;
      const tokens = parseTokens(cells[15]);

      rows.push({
        model,
        score: Math.round(overallPass * 1000) / 10,
        ...(tokens !== undefined ? { tokens } : {}),
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`Workflow-CAD-Bench: expected at least 8 backbone rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
