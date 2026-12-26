// YecoAI welcomes crawlers and provides public Markdown at page.md.
// Only read its published scores. The item files have an evaluation-only license.
import { isDeepStrictEqual } from 'node:util';
import type { MeasureTable, MeasureColumn } from '../../../src/lib/measure-tables.ts';
import { markdownTables } from './github-markdown.ts';

const PAGE = 'https://yecoai.com/it/benchmarks/yecodante';
export const yecoFeed = PAGE + '.md';
const categories: [string, string, number][] = [
  ['agreement', 'Concordanze', 70], ['subjunctive', 'Congiuntivo e consecutio', 100],
  ['dialects', 'Dialetti', 150], ['morphology', 'Morfologia', 90], ['usage', 'Norma e uso', 30],
  ['spelling', 'Ortografia', 70], ['conditionals', 'Periodo ipotetico e modi indefiniti', 90],
  ['prepositions', 'Preposizioni, reggenze e ausiliari', 90], ['pronouns', 'Pronomi', 100],
  ['punctuation', 'Punteggiatura', 20], ['register', 'Registro e lessico', 90], ['syntax', 'Sintassi', 100],
];
const levels: [string, string, number][] = [
  ['level1', '1', 166], ['level2', '2', 456], ['level3', '3', 378],
];
// The dated card only includes five systems. The project table now includes four more.
// No version is given for the hosted DeepSeek chat. Mario and Minerva lack catalog IDs.
const settings = new Map([
  ['Gemini 4 Helium', 'Chat, two files in separate sessions'],
  ['DeepSeek V4 Flash', 'Chat, two files in separate sessions'],
  ['Qwen 3.7 Plus', 'Chat, reasoning off, two files in separate sessions'],
  ['GLM-5.4', 'API, reduced reasoning, tools off'],
  ['Grok 4.7', 'Chat, two files in separate sessions'],
  ['Qwen3.5-2B', 'Local, quantized'], ['Qwen3.5-0.8B', 'Local, quantized'],
  ['Mario-1', 'Local, quantized'], ['Minerva-7B-instruct', 'Local, quantized'],
]);
const aliases = new Map(Object.entries({
  'Gemini 4 Helium': 'gemini-helium', 'Qwen 3.7 Plus': 'qwen3-7-plus', 'GLM-5.4': 'glm-5-4',
  'Grok 4.7': 'grok-4-7', 'Qwen3.5-2B': 'qwen3-5-2b', 'Qwen3.5-0.8B': 'qwen3-5-0-8b',
}));
function expect(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error('YecoDante: ' + message);
}
function percent(token: string, plain = false) {
  expect((plain ? /^\d{1,3}(?:\.\d)?$/ : /^\d{1,3},\d%$/).test(token), 'invalid percentage');
  const value = Number(token.replace('%', '').replace(',', '.'));
  expect(value >= 0 && value <= 100, 'percentage outside 0 to 100');
  return value;
}
// Check rounding feasibility against the published group sizes. Never replace a source score.
function compatible(scores: number[], sizes: number[], published: number) {
  let min = 0, max = 0;
  for (const [i, n] of sizes.entries()) {
    const tenths = Math.round(10 * scores[i]);
    const low = Math.ceil((2 * tenths - 1) * n / 2000);
    const high = Math.floor((2 * tenths + 1) * n / 2000);
    expect(low <= high, 'impossible rounded rate');
    min += low;
    max += high;
  }
  const total = Math.round(published * 10);
  expect(min <= total && total <= max, 'group rates disagree with published overall');
}
function same(a: string[], b: string[]) {
  return a.length === b.length && new Set(a).size === a.length && b.every(x => a.includes(x));
}
const scoreColumn = (name: string, definition: string): MeasureColumn =>
  ({ name: name + '*', definition, unit: '%', better: 'higher', kind: 'score' });
const common = 'YecoAI tested 1,000 four-choice questions without examples or answer keys. The selected score uses the better available method for each model.';
// The publisher requires a star and a linked note on each set of scores. Keep
// these study tables separate from rankings that cannot display that credit.
export function yecoTables(markdown: string, retrieved: string, previous: MeasureTable[]) {
  for (const marker of ['# YecoDante', '1.000: domande', 'zero-shot', 'teniamo il migliore dei due punteggi',
    'GLM-5.4 è valutato via API con ragionamento ridotto', 'Qwen 3.7 Plus (senza ragionamento)',
    'una chat nuova per ciascuno', 'un asterisco', 'Vietato l\'uso per training']) {
    expect(markdown.includes(marker), 'review changed method or terms');
  }
  const relevant = markdownTables(markdown).filter(t => ['', 'Categoria', 'Modello'].includes(t[0]?.[0]));
  expect(relevant.length === 3, 'missing or duplicate tables');
  const [summary, byCategory, byLevel] = relevant;
  expect(JSON.stringify(summary[0]) === JSON.stringify(['', '%', 'A lettera', 'Verosimiglianza']), 'method header');
  expect(JSON.stringify(byLevel[0]) === JSON.stringify(['Modello', '1', '2', '3']), 'level header');
  expect(byCategory[0]?.[0] === 'Categoria', 'category header');
  const labels = summary.slice(1).map(r => r[0]), names = byCategory[0].slice(1);
  expect(new Set(labels).size === labels.length && labels.every(s => s && s.length <= 120 && !/[<>]/.test(s)), 'invalid label');
  expect([...settings.keys()].every(k => labels.includes(k)), 'lost a participant');
  expect(same(names, labels) && same(byLevel.slice(1).map(r => r[0]), labels), 'participant mismatch');
  expect(same(byCategory.slice(1).map(r => r[0]), categories.map(([, name]) => name)), 'category mismatch');
  expect(summary.every(r => r.length === 4) && byLevel.every(r => r.length === 4) &&
    byCategory.every(r => r.length === labels.length + 1), 'ragged rows');
  const tables: MeasureTable[] = [];
  function make(key: string, title: string, locator: string, note: string, columns: MeasureColumn[]) {
    const t: MeasureTable = { key, title: 'YecoDante* ' + title, source: PAGE, locator: '* YecoAI, ' + locator,
      retrieved, condition: common, displayDecimals: 1, note: note + ' * ' + PAGE, columns, rows: [] };
    tables.push(t);
    return t;
  }
  const methods = make('zero-shot', 'results by method', 'A lettera and Verosimiglianza',
    'Chat, API and local runs used different setups. A dash means the publisher supplied no result for that method.',
    [scoreColumn('Selected', 'Accuracy selected by the publisher.'),
      scoreColumn('Letter choice', 'Accuracy when the model returns an answer letter.'),
      scoreColumn('Log likelihood', 'Accuracy when the model ranks the four options by likelihood.')]);
  const detail = 'YecoAI gives one breakdown per model. The breakdown does not identify the method separately for each group.';
  const topics = make('categories', 'accuracy by category', 'Dettaglio per categoria', detail,
    categories.map(([, name, n]) => scoreColumn(name, 'Accuracy on ' + n + ' questions in this category.')));
  const difficulty = make('difficulty', 'accuracy by difficulty', 'Dettaglio per difficoltà', detail,
    levels.map(([, name, n]) => scoreColumn('Level ' + name, 'Accuracy on ' + n + ' questions at this level.')));
  for (const [label, overall, letters, likelihood] of summary.slice(1)) {
    const score = percent(overall, true), letter = percent(letters);
    const log = likelihood === '–' ? null : percent(likelihood);
    expect(score === Math.max(letter, log ?? -1), 'published choice differs from methods for ' + label);
    const column = names.indexOf(label) + 1;
    const cat = categories.map(([, name]) => percent(byCategory.slice(1).find(r => r[0] === name)![column]));
    const lvl = byLevel.slice(1).find(r => r[0] === label)!.slice(1).map(x => percent(x));
    compatible(cat, categories.map(r => r[2]), score);
    compatible(lvl, levels.map(r => r[2]), score);
    const setup = settings.get(label);
    const model = aliases.get(label);
    const who = { label, ...(model ? { model } : {}), ...(setup ? { setting: setup } : {}) };
    methods.rows.push({ ...who, values: [score, letter, log] });
    topics.rows.push({ ...who, values: cat });
    difficulty.rows.push({ ...who, values: lvl });
  }
  // A new participant may appear at any rank. Keep existing row links stable
  // and review revisions to earlier scores, settings or identities separately.
  for (const t of tables) {
    const old = previous?.find(p => p.key === t.key);
    expect(old, 'missing archived table ' + t.key);
    const remaining = new Map(t.rows.map(r => [r.label, r]));
    for (const r of old.rows) {
      expect(isDeepStrictEqual(r, remaining.get(r.label)), 'review changed observation for ' + r.label);
      remaining.delete(r.label);
    }
    t.rows = [...old.rows, ...remaining.values()];
  }
  return tables;
}
