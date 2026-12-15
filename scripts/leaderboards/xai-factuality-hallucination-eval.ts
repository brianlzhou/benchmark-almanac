// xAI's Grok 4.1 launch article publishes the Hallucination Rate bar chart.
// The score is the macro-average percentage of atomic claims with major or minor errors.
// Lower is better. Both models use non-reasoning mode and web search. FActScore is a separate benchmark.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const FEED = 'https://x.ai/news/grok-4-1';
const board: Leaderboard = {
  benchmark: 'xai-factuality-hallucination-eval',
  url: FEED,
  feed: FEED,
  static: 'paper',
  terms: 'Public maker-published results. Robots rules checked on 2026-11-08. Scores remain credited to the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    // Current layout: <figure> with Hallucination Rate figcaption and aria-label / .contents bar rows
    const fig = [...html.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi)]
      .map((m) => m[0])
      .find((f) => />Hallucination Rate</i.test(f));
    if (fig) {
      const rows: LeaderboardRow[] = [];
      for (const m of fig.matchAll(/<div class="contents">\s*<span[^>]*>([\s\S]*?)<\/span>[\s\S]*?<span[^>]*>(\d+(?:\.\d+)?)%<\/span>\s*<\/div>/g)) {
        rows.push({
          model: text(m[1]).replace(/ \(Non-Reasoning\)$/i, '').trim(),
          score: Number(m[2]),
          setting: 'Non-reasoning, web search',
        });
      }
      if (rows.length >= 2) return rows;
      const aria = fig.match(/aria-label="Hallucination Rate:\s*([^"]+)"/i)?.[1];
      if (aria) {
        const parsed = aria.split(',').map((part) => {
          const mm = part.trim().match(/^(.+?)\s+(\d+(?:\.\d+)?)%$/);
          if (!mm) throw new Error('Unparseable Hallucination Rate item: ' + part);
          return {
            model: mm[1].replace(/ \(Non-Reasoning\)$/i, '').trim(),
            score: Number(mm[2]),
            setting: 'Non-reasoning, web search',
          };
        });
        if (parsed.length >= 2) return parsed;
      }
    }
    // Legacy Next.js RSC embedded JSON fallback
    let source = html;
    for (const m of html.matchAll(/self\.__next_f\.push\(\[1,((?:"(?:\\.|[^"\\])*")).*?\]\)/g)) {
      try { source += '\n' + JSON.parse(m[1]); } catch {}
    }
    const hit = source.match(/"benchmark":"Hallucination Rate","domain":\[[^\]]+\],"unit":"%","data":(\[[^\]]+\])/);
    if (!hit) throw new Error('Hallucination Rate chart missing');
    return JSON.parse(hit[1]).map((r: { model: string; score: number }) => ({
      model: r.model.replace(/ \(Non-Reasoning\)$/, ''),
      score: r.score,
      setting: 'Non-reasoning, web search',
    }));
  },
};

// The shared resolver otherwise guesses the newest snapshot for an undated family name.
// Preserve these board labels as unlisted entries until the source identifies a snapshot.
const readRows = board.fetch;
board.fetch = async () => (await readRows()).map((r) => {
  const name = r.model.replace(/^[\w.-]+\//, '').replace(/[ _]/g, '-');
  const ambiguous = /^(?:gpt-4o|gpt-4|gpt-4-turbo|gpt-3[.-]5-turbo|claude-3[.-]5-sonnet|claude-sonnet-3[.-]5|deepseek-v3|deepseek-r1|gemini-(?:1[.-]5|2[.-]0|2[.-]5)-(?:pro|flash)(?:-preview|-exp|-thinking|-thinking-exp)?)$/i.test(name);
  return ambiguous ? { ...r, model: `${r.model} (snapshot unspecified)` } : r;
});

export default board;
