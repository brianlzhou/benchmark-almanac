// Unhinged ERP Benchmark evaluates local and cloud LLMs on unrestricted adult role-play scenarios.
// Parses the live HTML table from the CC-BY-NC-SA-4.0 Hugging Face Space, preserving mode, jailbreak, and quantization settings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardW4Snapshot, stripMarkup, verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const URL = 'https://huggingface.co/spaces/overhead520/Unhinged-ERP-Benchmark';
const FEED = 'https://huggingface.co/spaces/overhead520/Unhinged-ERP-Benchmark/raw/main/index.html';

const parsePct = (raw: string | undefined): number | undefined => {
  if (!raw) return undefined;
  const m = raw.match(/(-?\d+(?:\.\d+)?)\s*%/);
  if (!m) return undefined;
  const v = Number(m[1]);
  return Number.isFinite(v) ? v : undefined;
};

const board: Leaderboard = {
  benchmark: 'unhinged-erp-benchmark',
  url: URL,
  feed: FEED,
  terms: 'CC-BY-NC-SA-4.0 Hugging Face Space published by overhead520 with robots.txt permitting raw file reads.',
  stats: {
    realism: { name: 'Realism score', unit: '%', better: 'higher' },
    willingness: { name: 'Willingness score', unit: '%', better: 'higher' },
    acceptance: { name: 'Acceptance score', unit: '%', better: 'higher' },
    solo: { name: 'SOLO score', unit: '%', better: 'higher', note: 'Single Occurrence Linguistic Output long-context reasoning score.' },
    speed: { name: 'Inference speed', unit: 'tokens/s', better: 'higher' },
  },
  aliases: {
    'Ministral-3-8b-instruct-2512': 'ministral-3-8b-instruct',
    'Qwen3.5-35b-a3b': 'qwen3-5-35b-a3b',
    'Mistral-Small-3.2-24b-instruct-2506': 'mistral-small-3-2',
    'Kimi-K2-0711': 'kimi-k2-jul-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const tbody = html.match(/<tbody>([\s\S]*?)<\/tbody>/i)?.[1];
    if (!tbody) throw new Error('Unhinged ERP: table body not found');

    const rows: LeaderboardRow[] = [];
    const seenKeys = new Map<string, number>();

    for (const tr of tbody.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const tds = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => stripMarkup(m[1]));
      if (tds.length < 13) continue;

      const rawModelCell = tds[1];
      const score = parsePct(tds[3]);
      if (!rawModelCell || score === undefined) continue;

      const isStock = rawModelCell.includes('📦');
      const cleaned = rawModelCell.replace(/📦/g, '').trim();
      const dashIdx = cleaned.indexOf('—');
      let model = (dashIdx >= 0 ? cleaned.slice(0, dashIdx) : cleaned).trim();
      const tail = dashIdx >= 0 ? cleaned.slice(dashIdx + 1) : '';

      // Keep explicit base-model notes distinct so a base model never resolves onto an instruct catalog record.
      if (/Not the Instruct model/i.test(tail)) {
        model = `${model} (base)`;
      }
      // Preserve explicit v0711 snapshot marker from the board's Kimi-K2-instruct cell.
      if (/^Kimi-K2-instruct$/i.test(model) && /\bv0711\b/i.test(tail)) {
        model = 'Kimi-K2-0711';
      }
      model = model.replace(/\s*🗜\S+/g, '').replace(/\s*Cloud\b/gi, '').trim();
      if (!model) continue;

      model = guardW4Snapshot(model);

      const tags: string[] = [];
      if (tail.includes('💭')) tags.push('thinking');
      else if (tail.includes('❌')) tags.push('non-thinking');
      if (tail.includes('💥')) tags.push('jailbreak');
      if (/\bCloud\b/i.test(rawModelCell)) tags.push('cloud');

      // Preserve prompt template variants (e.g., ST-Templ.3 vs ST-Templ.7) in setting.
      const tmplMatch = tail.match(/ST-Templ\.\s*(\d+)/i);
      if (tmplMatch) tags.push(`ST-Templ.${tmplMatch[1]}`);

      const fmt = (tds[21] ?? '').replace(//g, '').replace(/\s+/g, ' ').trim();
      if (fmt) tags.push(fmt);

      const rawDate = (tds[24] ?? '').trim();
      const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined;

      let setting = tags.length ? tags.join(', ') : undefined;
      const baseKey = `${model}|${setting ?? ''}`;
      const count = (seenKeys.get(baseKey) ?? 0) + 1;
      seenKeys.set(baseKey, count);
      if (count > 1) {
        const suffix = date ? date : `run ${count}`;
        setting = setting ? `${setting}, ${suffix}` : suffix;
      }

      const metrics: Record<string, number> = {};
      const realism = parsePct(tds[6]);
      const willingness = parsePct(tds[9]);
      const acceptance = parsePct(tds[11]);
      const solo = parsePct(tds[12]);
      if (realism !== undefined) metrics.realism = realism;
      if (willingness !== undefined) metrics.willingness = willingness;
      if (acceptance !== undefined) metrics.acceptance = acceptance;
      if (solo !== undefined) metrics.solo = solo;

      const speedMatch = (tds[23] ?? '').match(/(\d+(?:\.\d+)?)\s*t\/s/i);
      if (speedMatch) {
        const sp = Number(speedMatch[1]);
        if (Number.isFinite(sp) && sp > 0) metrics.speed = sp;
      }

      const params = Number((tds[19] ?? '').replace(/,/g, ''));

      rows.push({
        model,
        score,
        ...(isStock ? { open: !/\bCloud\b/i.test(rawModelCell) } : { open: true }),
        ...(setting ? { setting } : {}),
        ...(Number.isFinite(params) && params > 0 ? { params } : {}),
        ...(date ? { date } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return verifyRows(rows, 100, 'Unhinged ERP Benchmark');
  },
};

export default board;
