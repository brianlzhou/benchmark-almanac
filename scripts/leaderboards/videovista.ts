// The official project table includes submissions beyond Table 3 in arXiv 2406.11303.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

function percent(s: string) {
  if (!/^\d+(?:\.\d+)?$/.test(s) || Number(s) > 100) throw new Error('Invalid VideoVista percentage ' + s);
  return Number(s);
}

function label(model: string, backbone: string) {
  // Include the language backbone when the model label alone cannot identify the size.
  if (/^(?:VideoLLaMA2|LongVA|Chat-UniVi-v1\.5|InternLM-XComposer-2\.5|Qwen2-VL|LLaVA-OneVision)$/.test(model)) {
    if (!backbone || backbone === '-') throw new Error('VideoVista missing backbone for ' + model);
    return model + ' (' + backbone + ')';
  }
  // The board repeats these model names for different language backbones.
  if (/^(?:PLLaVA|VILA-1\.5|Video-CCAM-v\d+(?:\.\d+)?|MiniGPT4-Video)$/.test(model)) {
    if (!backbone || backbone === '-') throw new Error('VideoVista missing variant for ' + model);
    return model + ' (' + backbone + ')';
  }
  return model;
}

const board: Leaderboard = {
  benchmark: 'videovista',
  url: 'https://videovista.github.io/#leaderboard',
  feed: 'https://videovista.github.io/',
  terms: 'Public accuracy results from the VideoVista authors and contributing teams.',
  aliases: {
    'VideoLLaMA2 (Mistral-7B)': 'video-llama-2',
    'VILA-1.5 (Vicuna-13B-v1.5)': 'vila1-5-13b',
    'VILA-1.5 (Llama3-8B)': 'llama-3-vila1-5-8b',
    'LongVA (Qwen2-7B)': 'longva-7b',
    'Chat-UniVi-v1.5 (Vicuna-7B-v1.5)': 'chat-univi-7b-v1-5',
    'InternLM-XComposer-2.5 (InternLM2-7B)': 'internlm-xcomposer2-5-7b',
    'Qwen2-VL (Qwen2-7B)': 'qwen2-vl-7b-instruct',
    'LLaVA-OneVision (Qwen2-7B)': 'llava-onevision-7b',
  },
  parts: {
    understanding: { name: 'Understanding', group: 'Ability' },
    reasoning: { name: 'Reasoning', group: 'Ability' },
  },
  async fetch() {
    const html = (await fetchText(board.feed)).replace(/<!--[\s\S]*?-->/g, '');
    const results = [...html.matchAll(/<table\b[^>]*\bid=["']results["'][^>]*>([\s\S]*?)<\/table>/gi)];
    if (results.length !== 1 || !html.includes('2406.11303')) throw new Error('Missing VideoVista results table');
    // The project omits the closing cell tag on every model name.
    const grid = [...results[0][1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
      .map(r => r[1].split(/<t[dh]\b[^>]*>/i).slice(1).map(text));
    if (grid.shift()?.join('|') !== '#|Model|Language Model|Frames|Date|Overall|Unders.|Reason.') {
      throw new Error('VideoVista columns changed');
    }
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const cells of grid) {
      const [rank, name, backbone, frames, date, score, understanding, reasoning] = cells;
      if (cells.length !== 8 || !name || !backbone || !/^\d+$/.test(rank) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new Error('Malformed VideoVista row');
      }
      if (name === 'Human Performance') continue;
      const m = frames.match(/^([1-9]\d*)\s*(fps)?$/i);
      if (!m) throw new Error('Unknown VideoVista frame setting ' + frames);
      const setting = m[1] + (m[2] ? ' fps' : ' frames');
      const model = label(name, backbone);
      const key = JSON.stringify([model, setting, date]);
      if (seen.has(key)) throw new Error('Duplicate VideoVista entry ' + model);
      seen.add(key);
      rows.push({ model, setting, date, score: percent(score),
        metrics: { understanding: percent(understanding), reasoning: percent(reasoning) } });
    }
    if (rows.length < 39) throw new Error('VideoVista results incomplete');
    return rows;
  },
};
export default board;
