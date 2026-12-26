import test from 'node:test';
import assert from 'node:assert/strict';
import board, { evolvingResearchRows } from '../../leaderboards/evolvingresearch.ts';

const models = [
  'Ling-3.3-flash', 'Kimi K3.1 Pro', 'DeepSeek-V4.1-Flash-1214', 'MiniMax M4', 'Qwen4-Max', 'Kimi K3',
  'GLM-5.3', 'DeepSeek-V4-Flash-0731', 'GLM-5.4', 'DeepSeek-V4-Pro-0813', 'Claude Sonnet 5',
];
const main = models.map((model, i) =>
  ['|', ['🥇', '🥈', '🥉'][i] ?? i + 1, '|', model, '|', 94 - i, '| **' + (93.993 - i) + '** |', 94 - i, '|', 94.01 - i, '|'].join(' '));
const scenarios = models.map((model, i) => ['|', model, '|', 93.9 - i, '|', 94.1 - i, '| **' + (93.999 - i) + '** |', 94.001 - i, '|'].join(' '));
const readme = [
  '## Leaderboard', '',
  '| Rank | Model | Overall ↑ | Q ↑ | U ↑ | P ↑ |',
  '| :---: | --- | ---: | ---: | ---: | ---: |', ...main, '',
  '**Q** — Continuing requirement satisfaction · **U** — Newly applicable requirement satisfaction · **P** — Scope compliance<br>',
  '*0–100 scale · Shared ReAct harness · DeepSeek-V4-Pro-0813 as judge · Guide*', '',
  '<details open>', '<summary>Scores by scenario</summary>', '',
  '| Model | Deepening | Withdrawal | Switching | Mixed |', '| --- | ---: | ---: | ---: | ---: |',
  ...scenarios.toReversed(), '', '</details>', '',
  '## Dataset', '150 multi-turn research tasks spanning 543 turns',
  '## Evaluation', 'Overall is the equally weighted average of the four scenario scores.',
  '## Quick start', '### 3. Run the judge',
  'We used **DeepSeek-V4-Pro-0813** as the judge for all results reported on the leaderboard.',
].join('\n');
const guide = [
  '## Judging and scoring',
  'A scenario score is the equally weighted mean of its episode scores.',
  'Overall is the equally weighted mean of the four scenario scores.',
  '\\mathrm{Overall}=\\frac{10Q+7U+7P}{24}.',
  '## Leaderboard Evaluation Settings',
  '| Setting | Configuration |', '| --- | --- |',
  '| Evaluation scope | All 150 research tasks across four scenarios (543 turns) |',
  '| Agent framework | A shared ReAct harness with identical system prompts and execution limits |',
  '| Tools | Web search (Serper), web fetching (Jina Reader), and Python execution. |',
  '| **Multi-turn interaction** | Each subsequent user query is appended to the agent’s complete execution history, including reports. |',
  '| Model configuration | Each model’s highest supported reasoning setting and a context limit of 1M tokens |',
  '| Judge | DeepSeek-V4-Pro-0813 with temperature set to 0 and thinking disabled |',
  '| Judgment aggregation | Five independent judgments per content or scope evaluation, with item-level majority voting before scoring |',
].join('\n');

test('EvolvingResearch joins both tables by name and preserves source scores and settings', () => {
  const rows = evolvingResearchRows(readme, guide);
  assert.deepEqual(rows.map(r => r.model), models);
  for (const [i, model] of models.entries()) {
    assert.deepEqual(rows[i], {
      model, score: 94 - i, harness: 'ReAct', setting: 'Highest supported reasoning, 1M context',
      metrics: { q: 93.993 - i, u: 94 - i, p: 94.01 - i, deepening: 93.9 - i, withdrawal: 94.1 - i, switching: 93.999 - i, mixed: 94.001 - i },
      preserveSourceNumbers: true,
    });
  }
  assert.deepEqual(board.reference, ['ReAct']);
  assert.equal(board.aliasesOnly, true);
  assert.equal(board.aliases['Ling-3.3-flash'], 'ling-3-3-flash');
  assert.equal(board.aliases['DeepSeek-V4.1-Flash-1214'], 'deepseek-v4-1-flash-1214');
  assert.equal(board.aliases['DeepSeek-V4-Flash-0731'], 'deepseek-v4-flash-0731');
  assert.equal(board.aliases['DeepSeek-V4-Pro-0813'], 'deepseek-v4-pro-0813');
  assert.deepEqual(Object.keys(board.stats), ['q', 'u', 'p']);
  assert.deepEqual(Object.keys(board.parts), ['deepening', 'withdrawal', 'switching', 'mixed']);
});

test('EvolvingResearch follows a published change without substituting an average', () => {
  const update = readme.replace('94 |', '**94.004** |').replaceAll('\n', '\r\n');
  const rows = evolvingResearchRows('<!--\n' + readme + '\n-->\n' + update, guide);
  assert.equal(rows[0].score, 94.004);
});

for (const [what, before, after] of [
  ['an inconsistent overall', '94 |', '94.2 |'],
  ['a mismatched scenario', '94.001', '95.001'],
  ['a mismatched component', '93.993', '93.90'],
  ['a missing model', main[5] + '\n', ''],
  ['a missing scenario row', scenarios[5] + '\n', ''],
  ['a commented row', scenarios[2], '<!--' + scenarios[2] + '-->'],
  ['a duplicate model', 'Kimi K3.1 Pro', 'Kimi K3'],
  ['a changed snapshot', 'Flash-0731', 'Flash-0811'],
  ['a duplicate scenario row', scenarios[6], scenarios[2]],
  ['a new scenario participant', scenarios[0], scenarios[0].replace('3.3', '3.4')],
  ['a new participant in only one table', main[10], main[10] + '\n| 12 | New | 2 | 3 | 4 | 5 |'],
  ['a duplicate heading', '## Leaderboard', '## Leaderboard\n## Leaderboard'],
  ['a reordered metric', 'Q ↑ | U ↑', 'U ↑ | Q ↑'],
  ['a reordered scenario', 'Switching | Mixed', 'Mixed | Switching'],
  ['a missing metric', ' | 94 | 94.01', ' | 94.01'],
  ['a null scenario', '94.001', '—'],
  ['a negative score', '93.993', '-1'],
  ['an oversized score', '93.993', '100.01'],
  ['an expression', '93.993', '4+5'],
  ['a broken bold mark', '**93.999**', '**93.999'],
  ['a wrongly sorted table', '94 |', '88 |'],
  ['a malformed rank', '🥉', '🥈'],
  ['an incomplete section', '</details>', ''],
  ['a changed definition', 'Continuing', 'Current'],
  ['a changed unit', '0–100', '0–1'],
  ['a changed task count', '150 multi-turn', '120 multi-turn'],
  ['a changed judge', '0813 as judge', '0801 as judge'],
  ['a mismatched setup', 'We used **DeepSeek-V4-Pro-0813**', 'We used **DeepSeek-V4-Pro-0814**'],
  ['a changed denominator', 'equally weighted average', 'weighted sum'],
]) test('EvolvingResearch rejects ' + what, () => {
  assert.ok(readme.includes(before));
  assert.throws(() => evolvingResearchRows(readme.replace(before, after), guide), /EvolvingResearch/);
});

for (const [what, before, after] of [
  ['scope', '543 turns', '544 turns'],
  ['harness', 'shared ReAct', 'custom ReAct'],
  ['tools', 'Jina Reader', 'Other'],
  ['history', 'complete execution history', 'last report'],
  ['reasoning', 'highest supported', 'default'],
  ['context', '1M tokens', '500K tokens'],
  ['judge', '0813', '0814'],
  ['temperature', 'set to 0', 'set to 1'],
  ['thinking', 'thinking disabled', 'thinking enabled'],
  ['voting', 'item-level majority', 'report-level majority'],
  ['repetitions', 'Five independent', 'Three independent'],
  ['weights', '10Q+7U+7P', '8Q+8U+8P'],
  ['episode aggregation', 'mean of its episode scores', 'median of its episode scores'],
  ['settings table', '## Leaderboard Evaluation Settings', '## Other'],
]) test('EvolvingResearch rejects changes to the guide’s ' + what, () => {
  assert.ok(guide.includes(before));
  assert.throws(() => evolvingResearchRows(readme, guide.replace(before, after)), /EvolvingResearch/);
});

test('EvolvingResearch imports complete new models as unlisted and preserves a published zero', () => {
  const page = readme.replace(main[10], main[10] + '\n| 12 | New 1.2 | 0 | 0 | 0 | 0 |')
    .replace(scenarios[0], scenarios[0] + '\n| New 1.2 | 0 | 0 | 0 | 0 |');
  const latest = evolvingResearchRows(page, guide).at(-1)!;
  assert.equal(latest.model, 'New 1.2');
  assert.equal(latest.score, 0);
  assert.equal(board.retainParticipants, true);
  assert.equal(Object.hasOwn(board.aliases, latest.model), false);
  assert.throws(() => evolvingResearchRows(page.replace('New 1.2', 'New 1.3'), guide), /different model lists/);
  for (const changed of ['Mean', 'Random', 'Total', 'A  B', '[link](url)', '']) {
    assert.throws(() => evolvingResearchRows(page.replaceAll('New 1.2', changed), guide), /EvolvingResearch/);
  }
});
