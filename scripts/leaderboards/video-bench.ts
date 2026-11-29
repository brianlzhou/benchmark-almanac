// Video-Bench: A Comprehensive Benchmark and Toolkit for Evaluating Video-based Large Language Models.
// Reads the official leaderboard CSV from the LanguageBind/Video-Bench Hugging Face Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://huggingface.co/spaces/LanguageBind/Video-Bench/raw/main/file/result.csv';

function parseMdModel(raw: string): { model: string; link?: string } {
  const m = raw.trim().match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if (m) return { model: m[1].trim(), link: m[2].trim() };
  return { model: raw.trim() };
}

const board: Leaderboard = {
  benchmark: 'video-bench',
  url: 'https://huggingface.co/spaces/LanguageBind/Video-Bench',
  feed: FEED,
  terms: 'The Video-Bench authors publish the leaderboard CSV at https://huggingface.co/spaces/LanguageBind/Video-Bench.',
  headline: 'Overall average accuracy (%) across all 13 Video-Bench datasets.',
  parts: {
    videoExclusive: { name: 'Video-exclusive understanding', group: 'Dimension', unit: '%' },
    priorKnowledgeQa: { name: 'Prior-knowledge QA', group: 'Dimension', unit: '%' },
    decisionMaking: { name: 'Decision-making', group: 'Dimension', unit: '%' },
    activityNet: { name: 'ActivityNet', group: 'Dataset', unit: '%' },
    msvd: { name: 'MSVD', group: 'Dataset', unit: '%' },
    msrvtt: { name: 'MSRVTT', group: 'Dataset', unit: '%' },
    tgif: { name: 'TGIF', group: 'Dataset', unit: '%' },
    youcook2: { name: 'YouCook2', group: 'Dataset', unit: '%' },
    ucfcrime: { name: 'UCF-Crime', group: 'Dataset', unit: '%' },
    mot: { name: 'MOT', group: 'Dataset', unit: '%' },
    tvqa: { name: 'TVQA', group: 'Dataset', unit: '%' },
    mv: { name: 'MV', group: 'Dataset', unit: '%' },
    nba: { name: 'NBA', group: 'Dataset', unit: '%' },
    drivingExam: { name: 'Driving exam', group: 'Dataset', unit: '%' },
    drivingDecision: { name: 'Driving decision-making', group: 'Dataset', unit: '%' },
    sqa3d: { name: 'SQA3D', group: 'Dataset', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csvRows = parseCsv(await fetchText(FEED));
    if (csvRows.length < 8) throw new Error(`Video-Bench expected at least 8 rows, got ${csvRows.length}`);
    const dsMap: [string, string][] = [
      ['ActivityNet', 'activityNet'],
      ['MSVD', 'msvd'],
      ['MSRVTT', 'msrvtt'],
      ['TGIF', 'tgif'],
      ['Youcook2', 'youcook2'],
      ['Ucfcrime', 'ucfcrime'],
      ['MOT', 'mot'],
      ['TVQA', 'tvqa'],
      ['MV', 'mv'],
      ['NBA', 'nba'],
      ['Driving-exam', 'drivingExam'],
      ['Driving-decision-making', 'drivingDecision'],
      ['SQA3D', 'sqa3d'],
    ];

    const rows: LeaderboardRow[] = [];
    for (const r of csvRows) {
      const { model, link } = parseMdModel(r.Model ?? '');
      const avg = num(r['Avg. All'] ?? '');
      if (!model || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const ve = num(r['Avg. Video-Exclusive'] ?? '');
      const pk = num(r['Avg. Prior-Knowledge QA'] ?? '');
      const dm = num(r['Avg. Decision-Making'] ?? '');
      if (ve !== undefined) metrics.videoExclusive = Math.round(ve * 100) / 100;
      if (pk !== undefined) metrics.priorKnowledgeQa = Math.round(pk * 100) / 100;
      if (dm !== undefined) metrics.decisionMaking = Math.round(dm * 100) / 100;
      for (const [col, key] of dsMap) {
        const v = num(r[col] ?? '');
        if (v !== undefined) metrics[key] = Math.round(v * 10000) / 100;
      }
      rows.push({
        model,
        score: Math.round(avg * 100) / 100,
        link,
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`Video-Bench parsed fewer than 8 rows: ${rows.length}`);
    return rows;
  },
};

export default board;
