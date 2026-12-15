// ReTrace evaluates computer-use agents' ability to recover from failed states across OSWorld and WindowsAgentArena.
// Reads the short-horizon recovery success rate bar charts from the paper's arXiv HTML SVGs across six recovery settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://arxiv.org/html/2610.27954v1';
const OSWORLD_SVG = `${URL}/recovery_success_rate_comparison_short_horizon_osworld.svg`;
const WINDOWS_SVG = `${URL}/recovery_success_rate_windowsagentarena_full.svg`;

const SETTINGS = [
  { color: '#ff7c7c', label: 'Implicit, 1 step' },
  { color: '#82c082', label: 'Implicit, 3 steps' },
  { color: '#7d85ff', label: 'Explicit, 3 steps without history' },
  { color: '#ffb84d', label: 'Explicit, 3 steps with history through error' },
  { color: '#a983d3', label: 'Explicit, 3 steps with history through recovery target' },
  { color: '#74c6c6', label: 'Explicit, 3 steps with recovery target contextualization' },
];

function parseSvgChart(svg: string, expectedModels: string[]): Map<string, Map<string, number>> {
  const rects = [...svg.matchAll(/<path[^>]*d="M\s*([\d.]+)\s+([\d.]+)\s*H\s*([\d.]+)\s*V\s*([\d.]+)\s*H\s*([\d.]+)\s*Z"[^>]*fill="([^"]+)"/gi)].map((m) => ({
    x1: Number(m[1]),
    y1: Number(m[2]),
    x2: Number(m[3]),
    y2: Number(m[4]),
    fill: m[6].toLowerCase(),
  }));
  const plot = rects.filter((r) => r.fill === '#ffffff')[1];
  if (!plot) throw new Error('ReTrace SVG plot area missing');
  const height = plot.y2 - plot.y1;
  const bars = rects.filter((r) => r.fill !== '#ffffff' && Math.abs(r.y1 - plot.y1) < 0.5 && r.y2 > r.y1);

  // Recover model x-centers from the x-axis label tokens
  const tokens: { text: string; x: number; lx: number; ly: number; a: number }[] = [];
  let cur: { text: string; x: number; lx: number; ly: number; a: number } | null = null;
  for (const m of svg.matchAll(/<use data-text="([^"]*)"[^>]*transform="matrix\(([^)]+)\)"/g)) {
    const ch = m[1];
    const [a, , , , x, y] = m[2].split(',').map(Number);
    if (cur && Math.hypot(x - cur.lx, y - cur.ly) < 22 && Math.abs(a - cur.a) < 1) {
      cur.text += ch;
      cur.lx = x;
      cur.ly = y;
    } else {
      if (cur) tokens.push(cur);
      cur = { text: ch, x, lx: x, ly: y, a };
    }
  }
  if (cur) tokens.push(cur);

  const centers = expectedModels.map((name) => {
    const tok = tokens.find((t) => t.text.trim() === name);
    if (!tok) throw new Error(`ReTrace SVG missing model label ${name}`);
    return { name, cx: (tok.x + tok.lx) / 2 };
  });

  const out = new Map<string, Map<string, number>>();
  for (const m of expectedModels) out.set(m, new Map(SETTINGS.map((s) => [s.label, 0])));

  for (const bar of bars) {
    const setting = SETTINGS.find((s) => s.color === bar.fill);
    if (!setting) continue;
    const bx = (bar.x1 + bar.x2) / 2;
    const nearest = centers.reduce((best, c) => (Math.abs(c.cx - bx) < Math.abs(best.cx - bx) ? c : best));
    const val = Math.round(((bar.y2 - bar.y1) / height) * 80 * 100) / 100;
    out.get(nearest.name)!.set(setting.label, val);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'retrace',
  static: 'paper',
  url: URL,
  feed: OSWORLD_SVG,
  terms: PAPER_TERMS,
  aliases: { 'GPT-5.4-CUA': 'gpt-5-4' },
  parts: {
    osworld: 'OSWorld',
    windows: 'WindowsAgentArena',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [osSvg, winSvg] = await Promise.all([paperHtml(OSWORLD_SVG), paperHtml(WINDOWS_SVG)]);
    const osworld = parseSvgChart(osSvg, ['Claude-Sonnet-4.6', 'GPT-5.4-CUA', 'Qwen3.5-9B', 'UITARS-1.5-7B', 'EvoCUA-32B']);
    const windows = parseSvgChart(winSvg, ['Claude-Sonnet-4.6', 'GPT-5.4-CUA', 'Qwen3.5-9B', 'EvoCUA-32B']);
    const sharedModels = ['Claude-Sonnet-4.6', 'GPT-5.4-CUA', 'Qwen3.5-9B', 'EvoCUA-32B'];
    const rows: LeaderboardRow[] = [];
    for (const model of sharedModels) {
      for (const { label } of SETTINGS) {
        const os = osworld.get(model)!.get(label)!;
        const win = windows.get(model)!.get(label)!;
        const score = Math.round(((os + win) / 2) * 1000) / 1000;
        rows.push({ model, setting: label, score, metrics: { osworld: os, windows: win } });
      }
    }
    return checked(rows, 24);
  },
};
export default board;
