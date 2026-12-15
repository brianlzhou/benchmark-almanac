// The public IberBench Space exports the General ranking and its language tabs as CSV.
// General ranking shows task averages by language. The language tabs aggregate task categories,
// and their Mean can differ. app.py:get_summary_df uses columns 3:-1 when several categories
// are present. Preserve the authors' published values in both places, including the headline.
import type { Leaderboard, LeaderboardRow, BoardPart } from './types.ts';
import { chromium, type Locator, type Page } from 'playwright-core';
import { parseCsv } from '../lib/util.ts';
const feed = 'https://iberbench-leaderboard.hf.space/';
const common = ['Rank', 'model_name', 'model_type', 'num_parameters', 'Mean'];
const general = [
  'Basque',
  'Catalan',
  'Costa Rica',
  'Cuba',
  'English',
  'Galician',
  'Mexico',
  'Peru',
  'Portuguese',
  'Spain',
  'Spanish',
  'Spanish Mixed',
  'Uruguay',
];
const spanish = ['Spanish Mixed', 'Costa Rica', 'Mexico', 'Peru', 'Uruguay', 'Spain', 'Cuba'];
const other = ['Portuguese', 'Basque', 'Catalan', 'Galician', 'English'];
const tasks: Record<string, string> = {
  sentiment: 'Sentiment and Emotion Analysis',
  toxicity: 'Toxicity and Harmful Language Detection',
  prejudice: 'Prejudice and Discrimination Detection',
  generated: 'Machine Generated Text Detection and Attribution',
  irony: 'Irony and Sarcasm Detection',
  mentalHealth: 'Mental Health Detection',
  stance: 'Stance Detection',
  paraphrase: 'Paraphrase Detection',
  profiling: 'Author Profiling',
  fakeNews: 'Fake News Detection',
  humor: 'Humor Detection',
  qa: 'Question Answering',
  commonsense: 'Commonsense Reasoning',
  reading: 'Reading Comprehension',
  topic: 'Topic Classification',
  acceptability: 'Linguistic Acceptability',
  entailment: 'Textual Entailment',
  proficiency: 'Proficiency Evaluation',
  summary: 'Text Summarization',
  lexical: 'Lexical Analysis',
  language: 'Language Identification',
  intent: 'Intent Classification',
};
const iberTasks: Record<string, string[]> = {
  'Spanish Mixed': [
    'sentiment',
    'toxicity',
    'prejudice',
    'generated',
    'irony',
    'mentalHealth',
    'stance',
    'paraphrase',
    'profiling',
    'fakeNews',
    'humor',
    'qa',
    'commonsense',
    'reading',
    'topic',
    'acceptability',
    'entailment',
    'proficiency',
    'summary',
    'lexical',
    'language',
  ],
  'Costa Rica': ['sentiment'],
  Mexico: ['sentiment', 'toxicity', 'irony', 'paraphrase', 'profiling'],
  Peru: ['sentiment'],
  Uruguay: ['sentiment'],
  Spain: ['sentiment', 'irony'],
  Cuba: ['irony'],
  Portuguese: ['toxicity', 'generated', 'paraphrase', 'qa', 'reading', 'summary'],
  Basque: [
    'sentiment',
    'generated',
    'stance',
    'qa',
    'commonsense',
    'reading',
    'topic',
    'entailment',
    'intent',
    'proficiency',
  ],
  Catalan: [
    'generated',
    'stance',
    'paraphrase',
    'qa',
    'commonsense',
    'reading',
    'acceptability',
    'entailment',
    'summary',
  ],
  Galician: ['generated', 'paraphrase', 'qa', 'acceptability', 'entailment'],
  English: ['generated'],
};
const key = (name: string) => name.toLowerCase().replaceAll(' ', '_');
const parts: Record<string, BoardPart> = {};
for (const lang of general) parts[key(lang)] = { name: lang, group: 'General ranking' };
for (const [lang, columns] of Object.entries(iberTasks)) {
  const id = key(lang);
  parts[id + '_mean'] = {
    name: lang + ' mean',
    group: 'Language ranking',
    note: 'The board computes this mean from task categories.',
  };
  for (const col of columns) parts[id + '_' + col] = { name: tasks[col], group: lang };
}
function numeric(value: string, field: string) {
  const x = Number(value);
  if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(x) || x < 0 || x > 100)
    throw Error('IberBench invalid ' + field);
  return x;
}
function header(lang?: string) {
  return [...common, ...(lang ? iberTasks[lang].map((k) => tasks[k]) : general)].join(',');
}
function parse(text: string, lang?: string) {
  const clean = text.replace(/^\uFEFF/, '');
  if (clean.split(/\r?\n/, 1)[0] !== header(lang))
    throw Error('IberBench changed columns for ' + (lang ?? 'General ranking'));
  const rows = parseCsv(clean);
  const models = new Set<string>();
  let prev = Infinity,
    rank = 0;
  for (const row of rows) {
    const name = row.model_name;
    if (!name || name.trim() !== name || models.has(name)) throw Error('IberBench missing or duplicate model');
    models.add(name);
    const mean = numeric(row.Mean, 'Mean');
    if (mean < prev) rank++;
    if (mean > prev || !/^\d+(?: [🥇🥈🥉])?$/u.test(row.Rank) || Number.parseInt(row.Rank) !== rank)
      throw Error('IberBench rank does not match Mean');
    prev = mean;
  }
  if (rows.length < 24) throw Error('Incomplete IberBench export');
  return rows;
}
export function iberRows(main: string, details: Record<string, string>): LeaderboardRow[] {
  const base = parse(main);
  const out = new Map<string, LeaderboardRow>();
  for (const row of base) {
    const model = row.model_name;
    const count = Number(row.num_parameters);
    if (!Number.isSafeInteger(count) || count <= 0) throw Error('IberBench invalid parameter count');
    const setting = row.model_type.replace(/^[💬🟢] /u, '');
    if (!['Chat', 'Pretrained'].includes(setting)) throw Error('IberBench changed model type');
    const params = count / 1e9;
    const metrics: Record<string, number> = { parameters: params };
    for (const lang of general) metrics[key(lang)] = numeric(row[lang], lang);
    out.set(model, { model, score: Number(row.Mean), params, setting, metrics });
  }
  for (const [lang, columns] of Object.entries(iberTasks)) {
    if (!details[lang]) throw Error('IberBench missing language ' + lang);
    const rows = parse(details[lang], lang);
    if (rows.length !== base.length) throw Error('IberBench incomplete language ranking');
    const id = key(lang);
    for (const row of rows) {
      const r = out.get(row.model_name);
      if (
        !r?.metrics ||
        r.params !== Number(row.num_parameters) / 1e9 ||
        r.setting !== row.model_type.replace(/^[💬🟢] /u, '')
      )
        throw Error('IberBench inconsistent model across tables');
      r.metrics[id + '_mean'] = Number(row.Mean);
      for (const col of columns) r.metrics[id + '_' + col] = numeric(row[tasks[col]], tasks[col]);
    }
  }
  return Array.from(out.values());
}
async function downloadTable(page: Page, frame: Locator) {
  const button = frame.locator('button[aria-label="Download as CSV"]');
  await button.waitFor({ state: 'attached', timeout: 70000 });
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    button.evaluate((el) => (el as HTMLButtonElement).click()),
  ]);
  try {
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks)
      .toString('utf8')
      .replace(/^\uFEFF/, '');
  } finally {
    await download.delete();
  }
}
async function readSpace(page: Page) {
  // Use the same CSV export as the Space's Download as CSV button in a browser without a file picker.
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, 'showSaveFilePicker');
  });
  await page.goto(feed, { waitUntil: 'commit', timeout: 90000 });
  await page.getByRole('heading', { name: /^General ranking/ }).waitFor({ timeout: 100000 });
  const frames = page.locator('[data-testid="stDataFrame"]');
  const main = await downloadTable(page, frames.first());
  const details: Record<string, string> = {};
  for (const lang of spanish) {
    const tab = page.getByRole('tab', { name: lang, exact: true });
    const id = await tab.getAttribute('id');
    if (!id || !/^[\w-]+$/.test(id)) throw Error('IberBench missing Spanish tab ' + lang);
    details[lang] = await downloadTable(
      page,
      page.locator('[role="tabpanel"][aria-labelledby="' + id + '"] [data-testid="stDataFrame"]').first(),
    );
  }
  const select = page.getByRole('combobox');
  for (const lang of other) {
    await select.click();
    await page.getByRole('option', { name: lang, exact: true }).click();
    await frames.nth(2).waitFor({ state: 'detached' });
    // Streamlit keeps the preceding language's table visible until the new result arrives.
    // Each of the five choices has a distinct task list. Verify it before attaching any scores.
    for (let i = 0; i < 12; i++) {
      const text = await downloadTable(page, frames.nth(1));
      if (text.startsWith(header(lang) + '\n') || text.startsWith(header(lang) + '\r\n')) {
        details[lang] = text;
        break;
      }
      await page.waitForTimeout(500);
    }
    if (!details[lang]) throw Error('IberBench missing or changed ' + lang + ' task list');
  }
  return iberRows(main, details);
}
const board: Leaderboard = {
  benchmark: 'iberbench',
  url: 'https://huggingface.co/spaces/iberbench/leaderboard',
  feed,
  terms: 'IberBench publishes CSV downloads in its public Hugging Face Space and lists MIT for the Space code.',
  headline:
    'IberBench ranks models by its published Mean across language summaries. The language columns in General ranking average individual tasks and can differ.',
  parts,
  stats: { parameters: { name: 'Model parameters', unit: 'billions' } },
  chart: {
    title: 'Performance vs. size',
    x: { key: 'parameters', label: 'Parameters', unit: 'B' },
    y: { key: 'score', label: 'Mean', unit: '%', better: 'higher' },
  },
  async fetch() {
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
      const page = await browser.newPage();
      return await readSpace(page);
    } finally {
      await browser.close();
    }
  },
};
export default board;
