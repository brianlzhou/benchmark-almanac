// Workflow-CAD-Bench: 100 text, 50 drawing and 50 assembly tasks. Tables 3 and 4
// report pass@1 as fractions. The site gives token totals including input,
// reasoning and output. Store them in metrics, outside the output-only field.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables } from '../lib/boards/np-r2-tables.ts';

const page = 'https://workflowcad.github.io/';
const qwen = 'Qwen3.8-Flash-Next';
const tracks = ['Text-to-part category', 'Three-view category', 'Assembly category', 'Text-to-part difficulty'];
const auxiliary = ['core-form rate', 'image score', 'motion score', 'core-form rate'];
// https://workflowcad.github.io/static/pdf/Workflow-CAD_paper.pdf, Tables 20 and
// 21. Track, category, count, pass@1, quality, auxiliary measure, tokens per task.
const categories: [string, number, string, number, number, number, number, number][] = [
  ['textDaily', 0, 'Daily objects', 9, 0.89, 98.9, 1.0, 122100],
  ['textStructural', 0, 'Structural / mounting / linkage', 36, 0.92, 97.3, 0.97, 157600],
  ['textRotating', 0, 'Axisymmetric / rotating / transmission', 35, 0.86, 95.1, 0.97, 191400],
  ['textHousings', 0, 'Housings / fluid / thermal', 20, 0.85, 96.3, 1.0, 177000],
  ['viewDaily', 1, 'Daily objects', 6, 1.0, 100.0, 100.0, 209500],
  ['viewStructural', 1, 'Structural / mounting / linkage', 27, 0.78, 94.4, 96.6, 104900],
  ['viewRotating', 1, 'Axisymmetric / rotating / transmission', 10, 1.0, 100.0, 100.0, 140700],
  ['viewHousings', 1, 'Housings / fluid / thermal', 7, 0.71, 95.9, 95.8, 191200],
  ['assemblyRotary', 2, 'Rotary transmissions / geared mechanisms / couplings', 14, 0.43, 94.4, 73.6, 2271700],
  ['assemblyReciprocating', 2, 'Reciprocating / motion-conversion machines', 11, 0.55, 93.0, 86.4, 2926200],
  ['assemblyClosedLoop', 2, 'Closed-loop linkages / path generators', 10, 0.3, 83.4, 43.3, 3393000],
  ['assemblyArticulated', 2, 'Articulated robots / manipulators', 6, 0.83, 97.6, 83.3, 2263700],
  ['assemblyDeployable', 2, 'Deployable / steering / lifting / gripping', 9, 0.56, 88.1, 55.6, 2560800],
  ['difficultyEasy', 3, 'Easy', 50, 0.96, 98.6, 0.98, 85300],
  ['difficultyMedium', 3, 'Medium', 30, 0.9, 95.8, 0.97, 233900],
  ['difficultyHard', 3, 'Hard', 20, 0.65, 92.5, 1.0, 286500],
];
const omissions = [
  ['canonical', 'canonical (u, v) frames'],
  ['semantic', 'semantic face references'],
  ['profile', 'profile pre-checks'],
  ['rollback', 'post-check & rollback'],
  ['inspection', 'native visual inspection'],
];
// Table 23: same protocol as the data-mined workflow with expert workflows instead.
const expert = ['0.64', '76.2', '0.88', '218.3k', '0.68', '84.5', '87.8', '166.5k', '0.42', '76.5', '53.2', '3454.9k', '0.6', '78.4', '1014.5k'];
const parts: Record<string, BoardPart> = {
  textToPart: { name: 'Text-to-part', group: 'Track', unit: '%', better: 'higher', note: 'First-attempt pass rate across 100 text-to-part tasks.' },
  threeViewToPart: { name: 'Three-view-to-part', group: 'Track', unit: '%', better: 'higher', note: 'First-attempt pass rate across 50 engineering drawings.' },
  assembly: { name: 'Assembly', group: 'Track', unit: '%', better: 'higher', note: 'First-attempt pass rate across 50 multi-part assembly tasks.' },
};
const tokenStat = (name: string): BoardStat => ({
  name, unit: 'tokens', better: 'lower', note: 'Mean per task, including input, reasoning and output tokens.',
});
const quality = (name: string): BoardStat => ({ name, unit: 'score', better: 'higher' });
const stats: Record<string, BoardStat> = {
  overallScore: quality('Overall quality score'),
  textToPartScore: quality('Text-to-part quality score'),
  threeViewScore: quality('Three-view quality score'),
  assemblyScore: quality('Assembly quality score'),
  coreForm: { ...quality('Text-to-part core-form rate'), note: 'Fraction on a 0 to 1 scale.' },
  image: quality('Three-view image score'), motion: quality('Assembly motion score'),
  totalTokens: tokenStat('Total tokens per task'), textTokens: tokenStat('Text-to-part tokens'),
  viewTokens: tokenStat('Three-view tokens'), assemblyTokens: tokenStat('Assembly tokens'),
};
for (const [key, track, name, n] of categories) {
  const group = tracks[track];
  parts[key] = { name, group, unit: '%', better: 'higher', note: 'Pass@1 across ' + n + ' tasks.' };
  const label = group + ' · ' + name;
  stats[key + 'Quality'] = quality(label + ' quality');
  stats[key + 'Aux'] = quality(label + ' ' + auxiliary[track]);
  stats[key + 'Tokens'] = tokenStat(label + ' tokens');
}
const omitKey = (s: string) => 'without' + s[0].toUpperCase() + s.slice(1);
for (const [key, name] of omissions) {
  const id = omitKey(key), label = 'Three-view without ' + name;
  stats[id + 'Pass'] = { name: label + ' pass@1', unit: '%', better: 'higher' };
  stats[id + 'Change'] = { ...quality(label + ' pass@1 change'), note: 'Percentage points relative to the full workflow.' };
  stats[id + 'Quality'] = quality(label + ' quality');
  stats[id + 'Image'] = quality(label + ' image score');
  stats[id + 'Tokens'] = tokenStat(label + ' tokens');
}

function value(s: string, limit = 100): number {
  if (!/^\d+(?:\.\d+)?$/.test(s) || Number(s) > limit) throw new Error('Workflow-CAD: invalid value ' + s);
  return Number(s);
}
function tokens(s: string) {
  if (!s.endsWith('k')) throw new Error('Workflow-CAD: changed token unit');
  return Math.round(value(s.slice(0, -1), 1e6) * 1000);
}
const percent = (s: string) => Math.round(value(s, 1) * 1000) / 10;
function result(model: string, v: string[]) {
  if (v.length !== 15) throw new Error('Workflow-CAD: incomplete result');
  const metrics: Record<string, number> = {
    textToPart: percent(v[0]), textToPartScore: value(v[1]), coreForm: value(v[2], 1), textTokens: tokens(v[3]),
    threeViewToPart: percent(v[4]), threeViewScore: value(v[5]), image: value(v[6]), viewTokens: tokens(v[7]),
    assembly: percent(v[8]), assemblyScore: value(v[9]), motion: value(v[10]), assemblyTokens: tokens(v[11]),
    overallScore: value(v[13]), totalTokens: tokens(v[14]),
  };
  const score = percent(v[12]);
  const weighted = (2 * metrics.textToPart + metrics.threeViewToPart + metrics.assembly) / 4;
  if (Math.abs(weighted - score) > 0.50001) throw new Error('Workflow-CAD: inconsistent overall pass rate');
  return { model, score, metrics };
}

const board: Leaderboard = {
  benchmark: 'workflow-cad-bench', static: 'paper', url: page + '#results', feed: page,
  terms: 'The authors publish the results and PDF on the Workflow-CAD project page.',
  headline: 'Overall pass@1 across 200 tasks. Named backbones use Workflow-CAD. Other systems have separate entries with their backbone in parentheses.',
  aliases: {
    'GPT-6-Astra': 'gpt-6-astra', 'GPT-5.6-Sol': 'gpt-5-6-sol', 'Claude-Opus-5': 'claude-opus-5',
    'Gemini-3.1-Pro': 'gemini-3-1-pro', 'DeepSeek-v4-Pro': 'deepseek-v4-pro', 'GLM-5.3': 'glm-5-3', 'Kimi-K3': 'kimi-k3',
  },
  stats, parts,
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = parseHtmlTables(await fetchText(page));
    const read = (prefix: string) => {
      const t = tables.filter(g => g[0][0].startsWith(prefix + ' ') && (prefix === 'Variant' || g[0][1].startsWith('Text-to-part ')));
      if (t.length !== 1) throw new Error('Workflow-CAD: changed ' + prefix + ' table');
      return t[0];
    };
    const header = 'Pass@1|Score 得分|Form|Tokens|Pass@1|Score 得分|Image|Tokens|Pass@1|Score 得分|Motion|Tokens|Pass@1|Score 得分|Tokens';
    const main = read('Backbone'), systems = read('System'), ablations = read('Variant');
    if (main[1].join('|') !== header || systems[1].join('|') !== header || ablations.length !== 7 ||
        ablations[0].slice(1).join('|') !== 'Pass@1|Score 得分|Image|Tokens') throw new Error('Workflow-CAD: unexpected columns');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const [name, ...v] of main.slice(2)) {
      if (name.startsWith('Human baseline')) continue;
      if (!name || seen.has(name)) throw new Error('Workflow-CAD: duplicate backbone');
      seen.add(name);
      rows.push(result(name, v));
    }
    if (rows.length < 8 || seen.has(qwen)) throw new Error('Workflow-CAD: backbone list changed');
    const system = (label: string) => {
      const matches = systems.slice(2).filter(r => r[0].replace(/ \[\d+\]$/, '') === label);
      if (matches.length !== 1) throw new Error('Workflow-CAD: missing system ' + label);
      return matches[0].slice(1);
    };
    const full = system('Workflow-CAD ours'), original = result(qwen, full);
    if (original.score !== 78 || full.slice(0, 12).join('|') !== '0.88|96.5|0.98|170.1k|0.84|96.4|97.6|136.7k|0.50|91.1|68.3|2691.0k' ||
        ablations[1].slice(1).join('|') !== full.slice(4, 8).join('|')) throw new Error('Workflow-CAD: paper baseline changed');
    for (const [key, , , , pass, q, aux, total] of categories) {
      original.metrics[key] = Math.round(pass * 100);
      original.metrics[key + 'Quality'] = q;
      original.metrics[key + 'Aux'] = aux;
      original.metrics[key + 'Tokens'] = total;
    }
    omissions.forEach(([key, name], i) => {
      const [label, pass, q, img, total] = ablations[i + 2];
      const match = /^(\d+\.\d+) −(\d+\.\d+)$/.exec(pass);
      if (!label.startsWith('− ' + name + ' ') || !match ||
          percent(match[1]) + percent(match[2]) !== original.metrics.threeViewToPart) throw new Error('Workflow-CAD: ablation mismatch');
      const id = omitKey(key);
      original.metrics[id + 'Pass'] = percent(match[1]);
      original.metrics[id + 'Change'] = -percent(match[2]);
      original.metrics[id + 'Quality'] = value(q);
      original.metrics[id + 'Image'] = value(img);
      original.metrics[id + 'Tokens'] = tokens(total);
    });
    rows.push(original);
    // Other systems completed all tracks. Keep them separate from Qwen's
    // Workflow-CAD result. The remaining systems lack full-benchmark scores.
    for (const label of ['Atomic API', 'CADDesigner']) rows.push(result(label + ' (' + qwen + ')', system(label)));
    rows.push(result('Expert-designed Workflow (' + qwen + ')', expert));
    return rows;
  },
};
export default board;
