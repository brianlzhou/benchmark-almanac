import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dataPath, readJson } from '../util.ts';
import { exactModelResolver, makeResolver, type CatalogModel } from '../models.ts';
import { newPosts, rowKey, snapshot, updateLedger, type Ledger } from '../../first-seen.ts';
import { workbookBoard } from '../../leaderboards/agentclue.ts';
import hard from '../../leaderboards/superclue-hard.ts';
import fact, { config as factSheet } from '../../leaderboards/superclue-fact.ts';
import v from '../../leaderboards/superclue-v.ts';
import cpif, { config as cpifSheet } from '../../leaderboards/superclue-cpif.ts';
import deepSearch, { track } from '../../leaderboards/superclue-deepsearch.ts';
import faith, { config as faithSheet } from '../../leaderboards/superclue-faith.ts';
import mkt, { config as mktSheet } from '../../leaderboards/superclue-mkt.ts';
import vlr, { config as vlrSheet } from '../../leaderboards/superclue-vlr.ts';
import webCoding, { config as webSheets } from '../../leaderboards/superclue-webcoding.ts';
import research, { config as researchSheets, qualifyPublishers } from '../../leaderboards/superclue-deepresearch.ts';

const models = readJson<CatalogModel[]>(dataPath('models.json'));
const releases = new Map(models.map(m => [m.id, m.released]));

test('the original and updated R1 and V3 repository paths identify their dated release cards', () => {
  const cards = readJson<{ model: string; date: string; url: string }[]>(dataPath('cards.json'));
  const resolve = exactModelResolver(models);
  for (const [id, repo] of [
    ['deepseek-r1', 'DeepSeek-R1'], ['deepseek-r1-may-2025', 'DeepSeek-R1-0528'],
    ['deepseek-v3', 'DeepSeek-V3'], ['deepseek-v3-mar-2025', 'DeepSeek-V3-0324'],
  ]) {
    const path = 'deepseek-ai/' + repo;
    const url = 'https://huggingface.co/' + path;
    assert.equal(models.find(m => m.id === id)?.card, url);
    assert.ok(cards.some(c => c.model === id && c.date === releases.get(id) && c.url === url));
    assert.deepEqual(resolve(path), { id });
  }
});

test('Hard and Fact resolve the releases assessed in the reports without inserting run dates', async () => {
  const hardId = makeResolver(hard.aliases);
  const rows = await hard.fetch();
  for (const [name, score, id] of [
    ['Gemini-2.0-Flash-Exp', 55.5, 'gemini-2-0-flash-dec-2024'],
    ['DeepSeek-V3', 54.8, 'deepseek-v3'],
    ['Claude 3.5 Sonnet(20241022)', 54.6, 'claude-3-5-sonnet-october-2024'],
  ] as const) {
    assert.deepEqual(rows.find(r => r.model === name), { model: name, score });
    assert.equal(hardId(name)?.id, id);
  }
  const sheet = [
    ['模型名称', '总分', '知识幻觉', '常识幻觉', '对抗性幻觉', '上下文幻觉'],
    ['DeepSeek-R1', '86.02', '89.66', '72.97', '87.27', '85.92'],
    ['gemini-2.5-pro-exp-03-25', '84.95', '90.52', '81.08', '89.09', '74.65'],
    ['Claude 3.7 Sonnet(Extended)', '84.23', '87.07', '78.38', '90.91', '77.46'],
    ['DeepSeek-V3-0324', '82.8', '93.1', '67.57', '85.45', '71.83'],
  ];
  const book = { feed: fact.feed, sheets: new Map([['总榜', sheet]]) };
  const scores = await workbookBoard({ ...factSheet, minimum: 4 }, async () => book).fetch();
  const resolve = makeResolver(fact.aliases);
  assert.deepEqual(scores.map(r => [resolve(r.model)?.id, r.score, r.setting, r.date]), [
    ['deepseek-r1', 86.02, undefined, undefined], ['gemini-2-5-pro-mar-2025', 84.95, undefined, undefined],
    ['claude-3-7-sonnet', 84.23, 'Extended', undefined], ['deepseek-v3-mar-2025', 82.8, undefined, undefined],
  ]);
  assert.equal(resolve('Claude 3.7 Sonnet(Extended)'), null);
  assert.equal(makeResolver(v.aliases)('GPT-4-Turbo-0409', '2024-10-10')?.id, 'gpt-4-turbo-apr-2024');
});

test('the exact workbook labels retain their model version or mode alongside the access method', async () => {
  for (const [config, name, total, mode] of [
    [cpifSheet, 'Hunyuan-T1-20250822', '66.15', '20250822'],
    [faithSheet, 'DeepSeek-V3.2-Thinking', '79.51', 'thinking / API'],
    [mktSheet, 'DeepSeek-v3.2-Thinking', '85.74', 'thinking / API'],
    [vlrSheet, 'Claude-3.7-Sonnet-Reasoning', '52.1901', 'reasoning / API'],
  ] as const) {
    const table = [['模型名称', '总分', '使用方式', ...config.parts], [name, total, 'API']];
    const load = (feed: string) => workbookBoard({ ...config, minimum: 1, details: [] },
      async () => ({ feed, sheets: new Map([[config.sheet, table]]) })).fetch();
    assert.equal((await load(config.feed))[0].setting, mode);
    assert.equal((await load(config.feed + '?next'))[0].setting, config === cpifSheet ? undefined : 'API');
  }
});

test('DeepSearch preserves each track and applies model qualifiers only on the model track', async () => {
  for (const [name, label] of [['模型', '模型名称'], ['智能体', '产品名称']]) {
    const sheets = new Map([
      [name + '赛道-按任务类型划分', [
        [label, '总分', '人文社科', '工程技术', '自然科学', '使用方式', '赛道', '具体使用版本'],
        ['Qwen3-Max-Thinking-Preview', '59.05', '64.15', '40.91', '63.33', '网页', name, '-'],
        ['DeepSeek-V3.2-Exp-Thinking', '37.14', '33.96', '22.73', '53.33', '网页', name, '深度搜索+联网'],
      ]],
      [name + '赛道-按难度等级划分', [[label, 'level1', 'level2', 'level3'], ['Qwen3-Max-Thinking-Preview', '80', '66.67', '35']]],
    ]);
    const board = track(name, label, 2, async feed => ({ feed, sheets }));
    const rows = await board.fetch();
    assert.deepEqual(rows.map(r => r.setting), name === '模型'
      ? ['Thinking Preview / 模型 / 网页', 'thinking / 模型 / 网页 / 深度搜索+联网']
      : ['智能体 / 网页', '智能体 / 网页 / 深度搜索+联网']);
    assert.deepEqual(board.parts?.part4, { name: 'level1', group: '按难度等级划分' });
    assert.equal(rows[0].metrics?.part4, 80);
    assert.equal(rows[1].metrics?.part4, undefined);
  }
});

test('WebCoding keeps the channel, limits report modes to the same round and joins both Kimi detail sheets', async () => {
  const summary = [
    ['模型名称', '总分', '使用方式', '发布日期'],
    ['Claude Opus 4.5', '69.8', 'API', '2025.12.23'], ['Deepseek-V3.2', '64.368', 'API', '2025.12.23'],
    ['GPT-5.2', '65.25', 'API', '2025.12.23'], ['Kimi K2 Thinking', '68.902', 'API', '2025.12.23'],
  ];
  const sheets = new Map([
    ['总榜', summary],
    ['界面呈现榜单', [
      ['模型名称', '界面呈现总分', '结构布局', '视觉样式', '信息内容呈现', '响应式与适配'],
      ['KIMI K2 Thinking', '83.53', '70.58', '76.93', '93.26', '93.35'],
    ]],
    ['交互功能榜单', [
      ['模型名称', '交互功能总分', '导航视图切换', '输入与提交', '数据列表管理', '状态反馈提示', '可视化统计', '多功能协同'],
      ['KIMI K2 Thinking', '66.735', '77.56', '81.96', '59.34', '69.52', '70.76', '41.27'],
    ]],
  ]);
  const load = (feed = webCoding.feed) => workbookBoard({ ...webSheets, minimum: 4 }, async () => ({ feed, sheets })).fetch();
  const rows = await load();
  assert.deepEqual(rows.map(r => r.setting), ['reasoning / API', 'thinking / API', 'high / API', 'API']);
  assert.ok(rows.every(r => r.date === '2025-12-23'));
  assert.deepEqual(rows[3].metrics, {
    part1: 83.53, part2: 70.58, part3: 76.93, part4: 93.26, part5: 93.35, part6: 66.735, part7: 77.56,
    part8: 81.96, part9: 59.34, part10: 69.52, part11: 70.76, part12: 41.27,
  });
  const future = await load('https://www.superclueai.com/data/specialized_list/WebCoding/new.xlsx');
  assert.ok(future.every(r => r.setting === 'API' && !r.metrics));
  summary[1][3] = '2025.12.24';
  assert.equal((await load())[0].setting, 'API');
  summary[3][1] = '65.24';
  assert.equal((await load())[2].setting, 'API');
});

const pro = 'Deep Research(Pro)';
const google = pro + ' [Google]', perplexity = pro + ' [Perplexity AI]';
function researchBook() {
  const sheets = new Map([['总榜', [
    ['产品名称', '机构', '总分', '深度检索', '研究分析', '实践应用', '规划咨询', '使用方式'],
    [pro, 'Google', '64.8', '27.27', '98.22', '46.21', '92.74', '网页'],
    [pro, 'Perplexity AI', '62.26', '36.36', '78.67', '74.64', '64.82', '网页'],
  ]]]);
  for (const [i, [name, a, b]] of [
    ['深度检索', '27.27', '36.36'], ['研究分析', '98.22', '78.67'], ['实践应用', '46.21', '74.64'], ['规划咨询', '92.74', '64.82'],
  ].entries()) {
    const rows = [['Google', pro, a], ['Perplexity AI', pro, b]];
    sheets.set(name, [['机构', '产品名称', name + '能力'], ...(i % 2 ? rows : rows.reverse())]);
  }
  return { feed: research.feed, sheets };
}
const readResearch = (book = researchBook()) => workbookBoard({ ...researchSheets, minimum: 2 }, async () => qualifyPublishers(book)).fetch();

test('DeepResearch joins by publisher and keeps missing detail values absent', async () => {
  const rows = await readResearch();
  assert.deepEqual(rows, [
    { model: google, score: 64.8, setting: '网页', metrics: {
      part1: 27.27, part2: 98.22, part3: 46.21, part4: 92.74, part5: 27.27, part6: 98.22, part7: 46.21, part8: 92.74 } },
    { model: perplexity, score: 62.26, setting: '网页', metrics: {
      part1: 36.36, part2: 78.67, part3: 74.64, part4: 64.82, part5: 36.36, part6: 78.67, part7: 74.64, part8: 64.82 } },
  ]);
  const book = researchBook();
  book.sheets.get('深度检索')![2][2] = '-';
  book.sheets.get('研究分析')!.pop();
  book.sheets.get('实践应用')![1][2] = '0';
  Reflect.deleteProperty(rows[0].metrics!, 'part5');
  Reflect.deleteProperty(rows[1].metrics!, 'part6');
  rows[1].metrics!.part7 = 0;
  assert.deepEqual(await readResearch(book), rows);
});

test('DeepResearch rejects missing publishers, conflicting publisher keys and duplicate rows', async () => {
  for (const publisher of ['', '-', 'Other', 'Google']) {
    const book = researchBook();
    book.sheets.get('深度检索')![1][0] = publisher;
    await assert.rejects(readResearch(book), /DeepResearch: (missing|unknown|duplicate)/);
  }
  const mixed = researchBook();
  mixed.sheets.get('总榜')![1][0] = 'Deep Research(Plus)';
  await assert.rejects(readResearch(mixed), /unknown Plus publisher/);
  const book = researchBook();
  book.sheets.get('总榜')![0][1] = '其他';
  await assert.rejects(readResearch(book), /missing publisher column/);
});

type Scores = Parameters<typeof snapshot>[0];
type Row = Scores['rows'][number];
const empty = (): Ledger => ({ about: '', since: '2026-11-01', updated: '2026-12-01', boards: {}, columns: [], rows: [] });
const day = '2026-12-16', first = '2026-12-09';
const noPosts = { rows: [], boards: [], mass: [] };

test('the 16 reviewed identity and mode changes keep the original first day only on the same result', () => {
  const changes: [typeof hard, number, string, string, string | null, string | null, string?][] = [
    [fact, 86.02, 'deepseek-r1-may-2025', 'deepseek-r1', null, null],
    [fact, 84.95, 'gemini-2-5-pro-jun-2025', 'gemini-2-5-pro-mar-2025', null, null],
    [fact, 84.23, '~Claude 3.7 Sonnet(Extended)', 'claude-3-7-sonnet', null, 'Extended'],
    [hard, 55.5, 'gemini-2-0-flash-feb-2025', 'gemini-2-0-flash-dec-2024', null, null],
    [hard, 54.8, 'deepseek-v3-mar-2025', 'deepseek-v3', null, null],
    [hard, 54.6, '~Claude 3.5 Sonnet(20241022)', 'claude-3-5-sonnet-october-2024', null, null],
    [v, 65.93, '~GPT-4-Turbo-0409', 'gpt-4-turbo-apr-2024', 'API', 'API', '2024-10-10'],
    [cpif, 66.15, 'hunyuan-t1', 'hunyuan-t1', null, '20250822', '2025-10-21'],
    [deepSearch, 59.05, 'qwen3-max', 'qwen3-max', '模型 / 网页', 'Thinking Preview / 模型 / 网页'],
    [deepSearch, 37.14, 'deepseek-v3-2-exp', 'deepseek-v3-2-exp', '模型 / 网页 / 深度搜索+联网', 'thinking / 模型 / 网页 / 深度搜索+联网'],
    [faith, 79.51, 'deepseek-v3-2', 'deepseek-v3-2', 'API', 'thinking / API', '2025-12-31'],
    [mkt, 85.74, 'deepseek-v3-2', 'deepseek-v3-2', 'API', 'thinking / API'],
    [vlr, 52.19, 'claude-3-7-sonnet', 'claude-3-7-sonnet', 'API', 'reasoning / API', '2025-05-29'],
    [webCoding, 69.8, 'claude-opus-4-5', 'claude-opus-4-5', 'API', 'reasoning / API', '2025-12-23'],
    [webCoding, 64.37, 'deepseek-v3-2', 'deepseek-v3-2', 'API', 'thinking / API', '2025-12-23'],
    [webCoding, 65.25, 'gpt-5-2', 'gpt-5-2', 'API', 'high / API', '2025-12-23'],
  ];
  for (const [board, score, old, model, setting, mode, run] of changes) {
    const { benchmark: id, feed, url } = board;
    const catalog = models.filter(m => m.id === model || m.id === old);
    const listed = !old.startsWith('~');
    const prior: Row = [id, listed ? old : old.slice(1), setting, null, score, listed ? releases.get(old) : run ?? null, null, null];
    const current: Row = [id, model, mode, null, score, releases.get(model), null, null];
    if (run) {
      const parts = board === v ? { part1: 66.285, part2: 65.005 } : null;
      prior.push(parts);
      if (listed) prior.push({ run });
      current.push(parts, { run });
    }
    const boards = { [id]: { url, feed } };
    const before = snapshot({ boards, rows: listed ? [prior] : [], others: listed ? [] : [prior] }, catalog);
    const end = (row = current, source = boards) => snapshot({ boards: source, rows: [row] }, catalog);
    const blank = empty();
    assert.deepEqual(updateLedger(blank, before, end(), day), noPosts);
    assert.deepEqual(blank, empty());
    const ledger = empty();
    ledger.rows.push([id, old, setting, null, first]);
    updateLedger(ledger, before, end(), day);
    updateLedger(ledger, before, end(), day);
    assert.deepEqual(ledger.rows, [[id, old, setting, null, first], [id, model, mode, null, first]]);
    assert.deepEqual(updateLedger(empty(), end(), before, day, before.annotated), noPosts);
    for (const [index, value] of [[2, 'other'], [4, score + 1], [5, day], [8, { part1: 1 }], [9, { run: day }]] as const) {
      const changed: Row = [...current];
      changed.splice(index, 1, value);
      assert.equal(newPosts(before, end(changed), new Set()).rows.length, 1);
    }
    assert.equal(newPosts(before, end(current, { [id]: { url, feed: feed + '?new' } }), new Set()).rows.length, 1);
  }
});

test('the exact pair of June DeepResearch repairs creates no posts or inherited dates under either publisher', async () => {
  const { benchmark: id, url, feed } = research;
  const state = (others: Row[], source = feed) => snapshot({ boards: { [id]: { url, feed: source } }, rows: [], others }, []);
  const rows: Row[] = (await readResearch()).map(r => [id, r.model, '网页', null, r.score, null, null, null, r.metrics]);
  const old: Row[] = rows.map(r => [id, pro, '网页', null, r[4], null, null, null,
    { ...r[8] as object, part5: 27.27, part6: 78.67, part7: 46.21, part8: 64.82 }]);
  const before = state(old), after = state(rows);
  const ledger = empty();
  ledger.rows.push([id, '~' + pro, '网页', null, first]);
  const copy = structuredClone(ledger);
  assert.deepEqual(updateLedger(ledger, before, after, day), noPosts);
  assert.deepEqual(updateLedger(ledger, before, after, day), noPosts);
  assert.deepEqual(ledger, copy);
  assert.deepEqual(updateLedger(empty(), after, before, day, before.annotated), noPosts);
  const keys = rows.map(r => rowKey(id, '~' + r[1], '网页', null));
  for (const [index, value] of [[4, 0], [5, day], [8, old[0][8]]] as const) {
    const changed = structuredClone(rows);
    changed[0][index] = value;
    assert.deepEqual(newPosts(before, state(changed), new Set()).rows, keys);
  }
  assert.deepEqual(newPosts(state([old[0]]), after, new Set()).rows, keys);
  assert.deepEqual(newPosts(before, state([rows[0]]), new Set()).rows, [keys[0]]);
  assert.deepEqual(newPosts(before, state([...rows, rows[1]]), new Set()).rows, keys);
  assert.deepEqual(newPosts(before, state(rows, feed + '?new'), new Set()).rows, keys);
});
