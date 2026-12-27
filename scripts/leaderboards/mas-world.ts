import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const url = 'https://masbench-project.netlify.app/';
// A missing system has no result. Kimi K3.1 has no version suffix on this board.
const roster = new Map<string, [string, string, string?]>([
  ['GPT-6.2 Astra', ['gpt', 'mas', 'gpt-6-2-astra']],
  ['GPT-6.2 Sol', ['gpt', 'both', 'gpt-6-2-sol']],
  ['Gemini 4 Carbon', ['gemini', 'mas', 'gemini-4-carbon']],
  ['Gemini 4 Neon', ['gemini', 'mas', 'gemini-4-neon']],
  ['Claude Opus 5.5', ['claude', 'mas', 'claude-opus-5-5']],
  ['Kimi K3.1', ['kimi', 'both']],
  ['DeepSeek-V4-Pro', ['deepseek', 'both', 'deepseek-v4-pro']],
  ['GLM-5.3', ['glm', 'both', 'glm-5-3']],
  ['Qwen4-Max', ['qwen', 'both', 'qwen4-max']],
  ['Grok 4.7', ['grok', 'both', 'grok-4-7']],
]);

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('MAS-World: ' + why);
}

export function masWorldRows(page: string): LeaderboardRow[] {
  const body = page.replace(/<!--[\s\S]*?-->|<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  const sections = [...body.matchAll(/<section id="leaderboard"[^>]*>([\s\S]*?)<\/section>/g)];
  check(sections.length === 1, 'leaderboard section');
  const section = sections[0][1];
  const tabs = [...section.matchAll(/<button data-view="(\w+)"[^>]*>(.*?)<\/button>/gs)];
  check(tabs.map(m => m[1] + '=' + text(m[2])).join('|') === 'mas=MAS|sas=SAS|compare=MAS vs. SAS', 'system tabs');
  const guide = text(section);
  check(guide.includes('Block Hit Rate BHR The percentage of target blocks placed correctly at their specified positions.') &&
    guide.includes('View Hit Rate VHR The average visual match across five views of the build. Each view counts equally.'), 'scoring rule');
  const scripts = [...body.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => s.includes('const results='));
  check(scripts.length === 1, 'results script');
  const script = scripts[0];
  // The export uses the two source numbers unchanged. The comparison tab computes differences between systems.
  check(script.includes("let view='mas',sort='bhr',dir=-1;") && script.includes("['Model','BHR (%)','VHR (%)']") &&
    script.includes('data.push([m.name,m[view].bhr,m[view].vhr])'), 'headline or export order');
  const literals = [...script.matchAll(/^const results=(\[[^;]*?\])\.map\(\(\[name,logo,mas,sas\]\)=>\{\s*const score=\(\[bhr,vhr\]\)=>\(\{bhr,vhr\}\);\s*return \{name,logo,mas:mas&&score\(mas\),sas:sas&&score\(sas\)\};\s*\}\);/gm)];
  check(literals.length === 1 && script.split('const results=').length === 2, 'system or metric order');
  // Only quoted names and logo keys are strings in this literal. Never run the page script.
  const literal = literals[0][1];
  check(!/["\\]/.test(literal), 'unexpected escaping');
  let data: unknown;
  try { data = JSON.parse(literal.replace(/'([A-Za-z0-9. -]+)'/g, '"$1"')); }
  catch { throw new Error('MAS-World: malformed results'); }
  check(Array.isArray(data) && data.length === roster.size, 'incomplete or new roster');
  const pending = new Map(roster);
  const rows: LeaderboardRow[] = [];
  for (const entry of data) {
    check(Array.isArray(entry), 'results row');
    const [model, logo, mas, sas] = entry;
    const expected = pending.get(model);
    check(expected && expected[0] === logo, 'unknown model, duplicate or changed provider');
    pending.delete(model);
    check(expected[1] === 'mas' ? entry.length === 3 : entry.length === 4, 'system count');
    check(expected[1] === 'sas' ? mas === null : Array.isArray(mas), 'MAS coverage');
    for (const [setting, pair] of [['MAS', mas], ['SAS', sas]] as const) {
      if (setting === 'MAS' && expected[1] === 'sas' || setting === 'SAS' && expected[1] === 'mas') continue;
      check(Array.isArray(pair) && pair.length === 2 &&
        pair.every(n => Number.isFinite(n) && n >= 0 && n <= 100), 'invalid BHR or VHR');
      rows.push({ model, setting, score: pair[0], metrics: { vhr: pair[1] }, preserveSourceNumbers: true });
    }
  }
  return rows;
}

export default {
  benchmark: 'mas-world', url: url + '#leaderboard', feed: url,
  terms: 'The project publishes a public leaderboard with a CSV export for each view.',
  aliasesOnly: true,
  aliases: Object.fromEntries([...roster].flatMap(([label, [, , id]]) => id ? [[label, id]] : [])),
  stats: { vhr: { name: 'View hit rate', unit: '%', better: 'higher', note: 'Each of the five views has equal weight.' } },
  async fetch() { return masWorldRows(await fetchText(url)); },
} satisfies Leaderboard;
